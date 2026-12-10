"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  Activity,
  ArrowDown,
  MapPin,
  Radio,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { formatINR } from "@/lib/i18n";
import type { RankedMandiResult } from "@/lib/mandi-data";

type CachedFrame = ImageBitmap | HTMLImageElement;

interface PinnedScrollHeroProps {
  bestMandi: RankedMandiResult | null;
  rankedMandis: RankedMandiResult[];
  onJumpToCalculator: (marketName?: string) => void;
}

const TARGET_FRAME_COUNT = 72;
const SCRUB_START = 0.05;
const SCRUB_END = 0.72;

function RevealWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = 0.22 + (index / Math.max(1, total)) * 0.18;
  const end = Math.min(0.46, start + 0.06);
  const opacity = useTransform(progress, [start, end], [0.18, 1]);
  const y = useTransform(progress, [start, end], [14, 0]);

  return (
    <motion.span
      style={{ opacity, y }}
      className="inline-block will-change-transform"
    >
      {word}
    </motion.span>
  );
}

function drawCoverFrame(
  canvas: HTMLCanvasElement,
  frame: CachedFrame | undefined
) {
  if (!frame) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const cw = canvas.width;
  const ch = canvas.height;
  if (cw === 0 || ch === 0) return;

  const iw =
    frame instanceof ImageBitmap
      ? frame.width
      : frame.naturalWidth || frame.width;
  const ih =
    frame instanceof ImageBitmap
      ? frame.height
      : frame.naturalHeight || frame.height;
  if (iw === 0 || ih === 0) return;

  const scale = Math.max(cw / iw, ch / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) * 0.5;
  const dy = (ch - dh) * 0.5;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(frame, dx, dy, dw, dh);
}

function waitForSeekFrame(
  video: HTMLVideoElement,
  targetTime: number
): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", onSeeked);
      window.clearTimeout(timer);
      resolve();
    };

    const onSeeked = () => {
      const rvfc = (
        video as HTMLVideoElement & {
          requestVideoFrameCallback?: (cb: () => void) => number;
        }
      ).requestVideoFrameCallback;

      if (typeof rvfc === "function") {
        let rvfcDone = false;
        rvfc.call(video, () => {
          if (!rvfcDone) {
            rvfcDone = true;
            finish();
          }
        });
        window.setTimeout(() => {
          if (!rvfcDone) {
            rvfcDone = true;
            finish();
          }
        }, 40);
      } else {
        finish();
      }
    };

    const timer = window.setTimeout(finish, 350);
    video.addEventListener("seeked", onSeeked, { once: true });
    video.currentTime = targetTime;
  });
}

export function PinnedScrollHero({
  bestMandi,
  rankedMandis,
  onJumpToCalculator,
}: PinnedScrollHeroProps) {
  const { t } = useLanguage();

  const storyRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const framesRef = useRef<CachedFrame[]>([]);
  const blobUrlsRef = useRef<string[]>([]);

  const [framesReady, setFramesReady] = useState(false);
  const [stillSrc, setStillSrc] = useState<string>(
    "/hero/mandya-farmer-hero.png"
  );
  const [activeHotspot, setActiveHotspot] = useState<string>("Mandya APMC");
  const [scrollBtnVisible, setScrollBtnVisible] = useState<boolean>(true);

  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start start", "end end"],
  });

  // Desktop subtle pointer parallax inside -4% overscan frame
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const parallaxX = useSpring(rawPointerX, { stiffness: 120, damping: 24 });
  const parallaxY = useSpring(rawPointerY, { stiffness: 120, damping: 24 });

  // Smooth camera zoom across full story scroll (1 -> 1.16)
  const cameraScale = useTransform(scrollYProgress, [0, 1], [1, 1.16]);

  // Frame-0 still plate smoothly crossfades out once video canvas begins scrubbing
  const stillPlateFade = useTransform(scrollYProgress, [0.04, 0.11], [1, 0]);

  // Full-bleed atmospheric lighting shift: cool morning mist -> golden hour -> Mandya sunset orange-amber
  const atmosphereColor = useTransform(
    scrollYProgress,
    [0, 0.48, 1],
    [
      "rgba(231, 235, 232, 0.05)",
      "rgba(253, 224, 71, 0.30)",
      "rgba(234, 88, 12, 0.36)",
    ]
  );

  // Morning mist drifts and thins out during sunset transition
  const mistOpacity = useTransform(
    scrollYProgress,
    [0, 0.38, 0.72],
    [0.55, 0.35, 0.1]
  );

  // Beat 1 (0% - 22%): Upper open-sky headline & telemetry HUD
  const beat1Opacity = useTransform(scrollYProgress, [0, 0.16, 0.23], [1, 1, 0]);
  const beat1Y = useTransform(scrollYProgress, [0, 0.23], [0, -28]);

  // Big floating Scroll Down button fades out past 15% scroll
  const scrollCtaOpacity = useTransform(
    scrollYProgress,
    [0, 0.11, 0.15],
    [1, 1, 0]
  );
  const scrollCtaY = useTransform(scrollYProgress, [0, 0.15], [0, 18]);

  // Beat 2 (22% - 55%): Glide past coconut palms + word-by-word vision reveal
  const beat2Opacity = useTransform(
    scrollYProgress,
    [0.2, 0.27, 0.49, 0.56],
    [0, 1, 1, 0]
  );
  const beat2Y = useTransform(scrollYProgress, [0.2, 0.28, 0.56], [20, 0, -20]);

  // Beat 3 (55% - 100%): Eye-level farmer + interactive lime hotspots + Agmarknet snapshot
  const beat3Opacity = useTransform(scrollYProgress, [0.53, 0.62, 1], [0, 1, 1]);
  const beat3Y = useTransform(scrollYProgress, [0.53, 0.62], [24, 0]);
  const sparklineProgress = useTransform(scrollYProgress, [0.56, 0.78], [0, 1]);

  const paintActiveFrame = useCallback((progress: number) => {
    const canvas = canvasRef.current;
    const frames = framesRef.current;
    if (!canvas || frames.length === 0) return;

    const normalized = Math.min(
      1,
      Math.max(0, (progress - SCRUB_START) / (SCRUB_END - SCRUB_START))
    );
    const idx = Math.min(
      frames.length - 1,
      Math.max(0, Math.round(normalized * (frames.length - 1)))
    );

    let frame = frames[idx];
    if (!frame) {
      for (let offset = 1; offset < frames.length; offset += 1) {
        if (frames[idx - offset]) {
          frame = frames[idx - offset];
          break;
        }
        if (frames[idx + offset]) {
          frame = frames[idx + offset];
          break;
        }
      }
    }

    if (frame) {
      drawCoverFrame(canvas, frame);
    }
  }, []);

  // Size canvas cleanly to match container with ResizeObserver
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * 1.08 * dpr));
      const targetH = Math.max(1, Math.round(rect.height * 1.08 * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        paintActiveFrame(scrollYProgress.get());
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [paintActiveFrame, scrollYProgress]);

  // Extract frames from hidden /hero/mandya-flyin.mp4 into in-memory cache
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;

    const cleanupFrames = () => {
      for (const f of framesRef.current) {
        if (typeof ImageBitmap !== "undefined" && f instanceof ImageBitmap) {
          f.close();
        }
      }
      framesRef.current = [];
      for (const url of blobUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      blobUrlsRef.current = [];
    };

    const extractFrames = async () => {
      try {
        if (video.readyState < 1) {
          await new Promise<void>((resolve) => {
            video.addEventListener("loadedmetadata", () => resolve(), {
              once: true,
            });
            video.addEventListener("error", () => resolve(), { once: true });
          });
        }
        if (cancelled || !video.duration || !video.videoWidth) return;

        if (video.readyState < 2) {
          await new Promise<void>((resolve) => {
            video.addEventListener("loadeddata", () => resolve(), {
              once: true,
            });
            window.setTimeout(resolve, 1500);
          });
        }
        if (cancelled) return;

        const maxExtractWidth = window.innerWidth < 768 ? 720 : 1280;
        const aspect = video.videoHeight / video.videoWidth;
        const extractW = Math.min(video.videoWidth, maxExtractWidth);
        const extractH = Math.max(1, Math.round(extractW * aspect));

        const offscreen = document.createElement("canvas");
        offscreen.width = extractW;
        offscreen.height = extractH;
        const offCtx = offscreen.getContext("2d");
        if (!offCtx) return;

        const count = TARGET_FRAME_COUNT;
        const safeDuration = Math.max(0.1, video.duration - 0.05);

        for (let i = 0; i < count; i += 1) {
          if (cancelled) return;
          const time = (i / (count - 1)) * safeDuration;
          await waitForSeekFrame(video, time);
          if (cancelled) return;

          offCtx.drawImage(video, 0, 0, extractW, extractH);

          let cached: CachedFrame | null = null;
          if (typeof createImageBitmap === "function") {
            cached = await createImageBitmap(offscreen);
          } else {
            const blob = await new Promise<Blob | null>((resolve) =>
              offscreen.toBlob((b) => resolve(b), "image/jpeg", 0.85)
            );
            if (blob) {
              const url = URL.createObjectURL(blob);
              blobUrlsRef.current.push(url);
              cached = await new Promise<HTMLImageElement>((resolve) => {
                const img = document.createElement("img");
                img.onload = () => resolve(img);
                img.onerror = () => resolve(img);
                img.src = url;
              });
            }
          }

          if (cancelled) {
            if (
              cached &&
              typeof ImageBitmap !== "undefined" &&
              cached instanceof ImageBitmap
            ) {
              cached.close();
            }
            return;
          }

          if (cached) {
            framesRef.current[i] = cached;
            if (i === 0) {
              paintActiveFrame(scrollYProgress.get());
            }
            if (i === 4) {
              setFramesReady(true);
            }
          }
        }

        if (!cancelled && framesRef.current.length > 0) {
          setFramesReady(true);
          paintActiveFrame(scrollYProgress.get());
        }
      } catch {
        // Keep still fallback active gracefully if video fails to decode
      }
    };

    extractFrames();

    return () => {
      cancelled = true;
      cleanupFrames();
    };
  }, [paintActiveFrame, scrollYProgress]);

  // Scrub canvas smoothly on scroll & toggle Scroll Down CTA interactivity past 15%
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const nextVisible = latest < 0.15;
    if (nextVisible !== scrollBtnVisible) {
      setScrollBtnVisible(nextVisible);
    }
    window.requestAnimationFrame(() => {
      paintActiveFrame(latest);
    });
  });

  const visionWords = useMemo(
    () => t.hero.story.beat2Vision.split(" "),
    [t.hero.story.beat2Vision]
  );

  const hotspots = useMemo(
    () => [
      {
        market: "Mandya APMC",
        label: t.hero.story.hotspotMandya,
        posClass: "left-[8%] bottom-[44%] sm:left-[22%] sm:bottom-[37%]",
      },
      {
        market: "Hassan APMC",
        label: t.hero.story.hotspotHassan,
        posClass: "left-[6%] top-[24%] sm:left-[15%] sm:top-[40%]",
      },
      {
        market: "Tumakuru APMC",
        label: t.hero.story.hotspotTumakuru,
        posClass: "right-[6%] top-[34%] sm:right-[18%] sm:top-[34%]",
      },
    ],
    [
      t.hero.story.hotspotHassan,
      t.hero.story.hotspotMandya,
      t.hero.story.hotspotTumakuru,
    ]
  );

  const marketByName = useMemo(() => {
    const map = new Map<string, RankedMandiResult>();
    for (const item of rankedMandis) {
      map.set(item.market, item);
    }
    return map;
  }, [rankedMandis]);

  return (
    <section
      id="story"
      ref={storyRef}
      className="relative h-[360vh] w-full bg-[#10291A]"
    >
      {/* Hidden video decoder source */}
      <video
        ref={videoRef}
        src="/hero/mandya-flyin.mp4"
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px opacity-0"
      />

      {/* Sticky 100vh Viewport Stage */}
      <div
        ref={stageRef}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * -26;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * -18;
          rawPointerX.set(nx);
          rawPointerY.set(ny);
        }}
        onPointerLeave={() => {
          rawPointerX.set(0);
          rawPointerY.set(0);
        }}
        className="sticky top-0 h-[100dvh] w-full overflow-hidden"
      >
        {/* Overscanned (-4%) Visual Layer with Desktop Parallax + Scroll Zoom (1 -> 1.16) */}
        <motion.div
          style={{ x: parallaxX, y: parallaxY, scale: cameraScale }}
          className="absolute -inset-[4%] will-change-transform"
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="h-full w-full object-cover"
          />

          {/* Instant Frame-0 Still Plate (.png with .jpg fallback) */}
          <motion.div
            style={{
              opacity: framesReady ? stillPlateFade : 1,
            }}
            className="pointer-events-none absolute inset-0"
          >
            <Image
              src={stillSrc}
              alt={t.hero.imageAlt}
              fill
              priority
              unoptimized
              sizes="100vw"
              onError={() => {
                if (stillSrc.endsWith(".png")) {
                  setStillSrc("/hero/mandya-farmer-hero.jpg");
                }
              }}
              className="object-cover"
            />
          </motion.div>
        </motion.div>

        {/* Drifting Morning Mist Overlay */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: mistOpacity }}
          className="animate-mist-drift pointer-events-none absolute inset-x-[-10%] top-[24%] h-[42%] bg-[radial-gradient(ellipse_at_55%_45%,rgba(250,247,240,0.58)_0%,rgba(250,247,240,0.22)_42%,transparent_72%)] blur-xl"
        />

        {/* Full-Bleed Sunset Scroll Atmospheric Overlay (cool mist -> golden hour -> warm sunset) */}
        <motion.div
          aria-hidden="true"
          style={{ backgroundColor: atmosphereColor }}
          className="pointer-events-none absolute inset-0 mix-blend-multiply"
        />
        <motion.div
          aria-hidden="true"
          style={{ backgroundColor: atmosphereColor }}
          className="pointer-events-none absolute inset-0 opacity-75"
        />

        {/* Soft Top Open-Sky Backdrop for Crystal-Clear Readability (Zero Overlap) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[56%] bg-gradient-to-b from-[#E7EBE8]/85 via-[#E7EBE8]/35 to-transparent"
        />

        {/* BEAT 1 (0% - 22%): Strictly in Upper Open Sky Area */}
        <motion.div
          style={{ opacity: beat1Opacity, y: beat1Y }}
          className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto max-w-7xl px-6 pt-24 md:px-12 md:pt-28"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="max-w-3xl">
              <span className="mb-4 inline-block rounded-full border border-[#10291A]/15 bg-[#C6F35C] px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#10291A] shadow-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t.hero.story.chip}</span>
                </span>
              </span>

              <h1 className="text-2xl font-extrabold leading-[1.16] tracking-tight text-[#10291A] sm:text-4xl lg:text-[3rem]">
                {t.hero.story.beat1Headline}
              </h1>

              <p className="mt-3 max-w-2xl text-sm font-semibold leading-relaxed text-[#1F2937]/90 sm:text-base lg:text-lg">
                {t.hero.story.beat1Sub}
              </p>
            </div>

            {/* Right Glass Telemetry HUD (Desktop/Tablet) */}
            <div className="hidden w-fit shrink-0 rounded-2xl border border-[#10291A]/15 bg-[#10291A]/80 px-4 py-3 text-white shadow-lg backdrop-blur-md lg:block">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-[#C6F35C] uppercase">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                <span>{t.hero.story.hudStatus}</span>
              </div>
              <p className="mt-1 font-mono text-xs font-semibold tracking-tight text-[#FAF7F0] tabular-nums">
                {t.hero.story.hudCoords}
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-[#FDE68A]">
                {t.hero.story.hudMandi}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Big, Unmissable Floating Scroll Down Pill Button (fades past 15% scroll) */}
        <motion.div
          style={{ opacity: scrollCtaOpacity, y: scrollCtaY }}
          className={`absolute bottom-8 left-1/2 z-30 -translate-x-1/2 ${
            scrollBtnVisible ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <GlassShatterButton
            type="button"
            onClick={() => onJumpToCalculator()}
            className="flex cursor-pointer items-center gap-3.5 rounded-full border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-6 py-3.5 font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 sm:px-8 sm:py-4"
          >
            <span className="whitespace-nowrap text-sm font-extrabold tracking-wide sm:text-base md:text-lg">
              {t.hero.story.scrollDownCta}
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-amber-700 shadow-sm sm:h-9 sm:w-9">
              <ArrowDown
                className="h-4 w-4 animate-bounce sm:h-5 sm:w-5"
                strokeWidth={2.75}
              />
            </span>
          </GlassShatterButton>
        </motion.div>

        {/* BEAT 2 (22% - 55%): Glide Past Coconut Palms + Word-by-Word Vision Statement */}
        <motion.div
          style={{ opacity: beat2Opacity, y: beat2Y }}
          className="pointer-events-none absolute inset-x-0 top-[20%] z-20 flex justify-center px-5 text-center sm:top-[22%] sm:px-8"
        >
          <div className="max-w-3xl rounded-3xl border border-white/25 bg-[#10291A]/65 px-6 py-6 shadow-2xl backdrop-blur-md sm:px-10 sm:py-8">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#C6F35C]/20 px-3 py-1 text-[11px] font-bold tracking-wide text-[#C6F35C] sm:text-xs">
              <span>{t.hero.story.beat2Caption}</span>
            </span>

            <p className="flex flex-wrap justify-center gap-x-2 gap-y-1 text-xl font-extrabold leading-snug tracking-tight text-white drop-shadow-sm sm:gap-x-3 sm:text-3xl lg:text-4xl">
              {visionWords.map((word, idx) => (
                <RevealWord
                  key={`${word}-${idx}`}
                  word={word}
                  index={idx}
                  total={visionWords.length}
                  progress={scrollYProgress}
                />
              ))}
            </p>
          </div>
        </motion.div>

        {/* BEAT 3 (55% - 100%): Eye-Level Farmer + Interactive Lime Hotspots + Agmarknet Snapshot */}
        <motion.div
          style={{ opacity: beat3Opacity, y: beat3Y }}
          className="pointer-events-none absolute inset-0 z-30"
        >
          {/* Three Interactive Lime Hotspots */}
          {hotspots.map((spot) => {
            const isSelected = activeHotspot === spot.market;
            const marketStats = marketByName.get(spot.market);

            return (
              <div
                key={spot.market}
                className={`pointer-events-auto absolute ${spot.posClass}`}
              >
                <GlassShatterButton
                  type="button"
                  onClick={() => {
                    setActiveHotspot(spot.market);
                    onJumpToCalculator(spot.market);
                  }}
                  className="group flex cursor-pointer items-center gap-2 rounded-full border-2 border-white/85 bg-white/90 px-3 py-1.5 text-left text-slate-900 shadow-lg backdrop-blur-md transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-80" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-bold tracking-tight sm:text-xs">
                    {spot.label}
                  </span>
                  {marketStats && (
                    <span
                      className={`hidden rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums sm:inline-block ${
                        isSelected
                          ? "bg-amber-500 text-white"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {formatINR(marketStats.netPerQtl)}
                    </span>
                  )}
                </GlassShatterButton>
              </div>
            );
          })}

          {/* Frosted-Glass Agmarknet Live Snapshot Card */}
          <div className="pointer-events-auto absolute bottom-[21vh] left-4 right-4 mx-auto flex max-w-7xl flex-col justify-between gap-4 sm:bottom-[22vh] sm:left-6 sm:right-6 md:flex-row md:items-end lg:px-2">
            <div className="hidden max-w-md space-y-1.5 rounded-2xl border border-white/15 bg-[#10291A]/75 px-4 py-3 text-white backdrop-blur-md md:block">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#C6F35C] uppercase">
                <MapPin className="h-3.5 w-3.5" />
                <span>{t.hero.story.beat3Tag}</span>
              </span>
              <p className="text-base font-bold leading-snug text-[#FAF7F0]">
                {t.hero.story.beat3Title}
              </p>
            </div>

            <div className="w-full max-w-sm self-end rounded-2xl border border-[#C6F35C]/30 bg-[#10291A]/82 p-4 text-white shadow-2xl backdrop-blur-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#C6F35C]" />
                  <span className="text-xs font-extrabold tracking-tight sm:text-sm">
                    {t.hero.story.snapshotTitle}
                  </span>
                </div>
                <span className="rounded-full bg-[#C6F35C] px-2.5 py-0.5 text-[10px] font-extrabold text-[#10291A]">
                  {t.hero.story.snapshotBadge}
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-white/75">
                    {bestMandi
                      ? t.markets[bestMandi.market] ?? bestMandi.market
                      : t.hero.story.hudMandi}
                  </p>
                  <p className="text-xl font-black text-[#FDE68A] tabular-nums sm:text-2xl">
                    {bestMandi ? `${formatINR(bestMandi.netPerQtl)}` : "₹3,182"}
                    <span className="ml-1 text-xs font-semibold text-white/80">
                      {t.results.perQtlUnit}
                    </span>
                  </p>
                </div>

                {/* Animated SVG Sparkline */}
                <div className="flex flex-col items-end">
                  <svg
                    viewBox="0 0 120 38"
                    className="h-10 w-28 overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="sparkFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#C6F35C" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#C6F35C" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M4 30 L 24 25 L 44 27 L 64 17 L 84 19 L 104 9 L 116 6 L 116 36 L 4 36 Z"
                      fill="url(#sparkFill)"
                    />
                    <motion.path
                      d="M4 30 L 24 25 L 44 27 L 64 17 L 84 19 L 104 9 L 116 6"
                      fill="none"
                      stroke="#C6F35C"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ pathLength: sparklineProgress }}
                    />
                  </svg>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#C6F35C]">
                    <TrendingUp className="h-3 w-3" />
                    <span>{t.hero.story.snapshotTrendLabel}</span>
                  </span>
                </div>
              </div>

              <GlassShatterButton
                type="button"
                onClick={() => onJumpToCalculator()}
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:text-sm"
              >
                <span>{t.hero.story.snapshotCta}</span>
                <ArrowDown className="h-3.5 w-3.5 text-slate-950" />
              </GlassShatterButton>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
