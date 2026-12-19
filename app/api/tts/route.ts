import { NextRequest, NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { getAllAudioBase64 } from "google-tts-api";

const MAX_TEXT_LENGTH = 1500;

async function synthesizeWithEdgeTts(
  text: string,
  lang: "kn" | "en"
): Promise<Buffer> {
  const voiceName =
    lang === "en" ? "en-IN-NeerjaNeural" : "kn-IN-SapnaNeural";
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 7000,
    synthesisTimeoutMs: 12000,
  });

  try {
    await tts.setMetadata(
      voiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );
    const { audioStream } = tts.toStream(text, { rate: "-8%" });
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
    timeout: 8000,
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

  try {
    let audioBuffer: Buffer;
    try {
      audioBuffer = await synthesizeWithEdgeTts(text, lang);
    } catch (edgeError) {
      console.warn(
        "msedge-tts synthesis failed, falling back to google-tts-api:",
        edgeError instanceof Error ? edgeError.message : edgeError
      );
      audioBuffer = await synthesizeWithGoogleTts(text, lang);
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    console.error(
      "Both TTS providers failed:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Failed to synthesize speech audio" },
      { status: 500 }
    );
  }
}
