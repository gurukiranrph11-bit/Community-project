import { NextRequest, NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { getAllAudioBase64 } from "google-tts-api";

const MAX_TEXT_LENGTH = 1500;
const MAX_CACHE_ENTRIES = 120;

// Module-level in-memory MP3 cache keyed by `${lang}:${text}` for instant replay
const ttsAudioCache = new Map<string, Uint8Array>();

function getCachedAudio(key: string): Uint8Array | null {
  const hit = ttsAudioCache.get(key);
  if (!hit) return null;
  // Refresh LRU recency
  ttsAudioCache.delete(key);
  ttsAudioCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, bytes: Uint8Array): void {
  if (ttsAudioCache.has(key)) {
    ttsAudioCache.delete(key);
  } else if (ttsAudioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsAudioCache.delete(oldestKey);
    }
  }
  ttsAudioCache.set(key, bytes);
}

async function synthesizeWithEdgeTts(
  text: string,
  lang: "kn" | "en"
): Promise<Buffer> {
  const voiceName =
    lang === "en" ? "en-IN-NeerjaNeural" : "kn-IN-SapnaNeural";
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 4000,
    synthesisTimeoutMs: 5000,
  });

  try {
    await tts.setMetadata(
      voiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );
    const { audioStream } = tts.toStream(text, { rate: "-6%" });
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const audioBuffer = Buffer.concat(chunks);
    if (audioBuffer.length === 0) {
      throw new Error("msedge-tts returned an empty audio buffer");
    }
    return audioBuffer;
  } finally {
    tts.close();
  }
}

async function synthesizeWithGoogleTts(
  text: string,
  lang: "kn" | "en"
): Promise<Buffer> {
  const parts = await getAllAudioBase64(text, {
    lang,
    slow: false,
    splitPunct: "।,.;!?",
    timeout: 4000,
  });
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error("google-tts-api returned no audio parts");
  }
  const buffers = parts.map((part) => Buffer.from(part.base64, "base64"));
  const combined = Buffer.concat(buffers);
  if (combined.length === 0) {
    throw new Error("google-tts-api returned an empty audio buffer");
  }
  return combined;
}

export async function GET(request: NextRequest) {
  const rawText = request.nextUrl.searchParams.get("text")?.trim() ?? "";
  const langParam = request.nextUrl.searchParams.get("lang")?.toLowerCase();
  const lang: "kn" | "en" = langParam === "en" ? "en" : "kn";

  if (!rawText) {
    return NextResponse.json(
      { error: "Missing 'text' query parameter" },
      { status: 400 }
    );
  }

  const text = rawText.slice(0, MAX_TEXT_LENGTH);
  const cacheKey = `${lang}:${text}`;
  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return new NextResponse(new Uint8Array(cached), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
        "X-TTS-Cache": "HIT",
      },
    });
  }

  try {
    let audioBuffer: Buffer;
    try {
      audioBuffer = await synthesizeWithEdgeTts(text, lang);
    } catch (edgeError) {
      console.warn(
        "msedge-tts synthesis failed, falling back to google-tts-api:",
        edgeError instanceof Error ? edgeError.message : errMsg(edgeError)
      );
      audioBuffer = await synthesizeWithGoogleTts(text, lang);
    }

    const bytes = new Uint8Array(audioBuffer);
    setCachedAudio(cacheKey, bytes);

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
        "X-TTS-Cache": "MISS",
      },
    });
  } catch (err) {
    console.error("Both TTS providers failed:", errMsg(err));
    return NextResponse.json(
      { error: "Failed to synthesize speech audio" },
      { status: 500 }
    );
  }
}

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
