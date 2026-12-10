"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";

interface GlassShard {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  width: number;
  height: number;
  initRot: number;
  targetRot: number;
  tiltX: number;
  tiltY: number;
  clipPath: string;
}

interface ShatterBurst {
  id: number;
  originX: number;
  originY: number;
  shards: GlassShard[];
}

const SHARD_POLYGONS = [
  "polygon(50% 0%, 100% 82%, 8% 100%)",
  "polygon(12% 0%, 100% 28%, 62% 100%, 0% 72%)",
  "polygon(0% 16%, 94% 0%, 72% 100%)",
  "polygon(32% 0%, 100% 48%, 18% 100%, 0% 42%)",
  "polygon(0% 0%, 100% 24%, 46% 100%)",
  "polygon(58% 0%, 100% 100%, 0% 66%)",
  "polygon(22% 0%, 100% 14%, 82% 100%, 4% 84%)",
  "polygon(0% 34%, 88% 0%, 100% 86%, 26% 100%)",
  "polygon(44% 0%, 100% 66%, 0% 94%)",
  "polygon(8% 12%, 100% 0%, 76% 96%, 0% 62%)",
];

const SHARD_COUNT = 28;
const CLEANUP_DELAY_MS = 820;

const emptySubscribe = () => () => {};

function createBurstPayload(
  id: number,
  originX: number,
  originY: number
): ShatterBurst {
  const shards: GlassShard[] = [];

  for (let i = 0; i < SHARD_COUNT; i += 1) {
    const baseAngle = (i / SHARD_COUNT) * Math.PI * 2;
    const jitterAngle = (Math.random() - 0.5) * 0.36;
    const angle = baseAngle + jitterAngle;
    const distance = 180 + Math.random() * 300;
    const gravityPull = 65 + Math.random() * 95;
    const initRot = Math.round((Math.random() - 0.5) * 120);
    const spin =
      (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360);

    shards.push({
      id: i,
      x: originX,
      y: originY,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance + gravityPull,
      width: 14 + Math.round(Math.random() * 20),
      height: 14 + Math.round(Math.random() * 20),
      initRot,
      targetRot: initRot + Math.round(spin),
      tiltX: Math.round((Math.random() - 0.5) * 240),
      tiltY: Math.round((Math.random() - 0.5) * 240),
      clipPath: SHARD_POLYGONS[i % SHARD_POLYGONS.length],
    });
  }

  return { id, originX, originY, shards };
}

function ShatterOverlayStage({ bursts }: { bursts: ShatterBurst[] }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient || bursts.length === 0) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9999] overflow-hidden pointer-events-none"
      style={{ perspective: "900px" }}
    >
      {bursts.map((burst) => (
        <div key={burst.id}>
          {/* Shockwave Ring 1 */}
          <motion.span
            initial={{ scale: 0.12, opacity: 0.92 }}
            animate={{ scale: 3.6, opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            style={{
              position: "fixed",
              left: burst.originX - 48,
              top: burst.originY - 48,
              width: 96,
              height: 96,
            }}
            className="pointer-events-none rounded-full border-2 border-white/95 shadow-[0_0_24px_rgba(254,243,199,0.9)]"
          />

          {/* Shockwave Ring 2 */}
          <motion.span
            initial={{ scale: 0.1, opacity: 0.78 }}
            animate={{ scale: 5.4, opacity: 0 }}
            transition={{ duration: 0.72, delay: 0.04, ease: "easeOut" }}
            style={{
              position: "fixed",
              left: burst.originX - 56,
              top: burst.originY - 56,
              width: 112,
              height: 112,
            }}
            className="pointer-events-none rounded-full border border-amber-200/90"
          />

          {/* 28 Tempered Glass Shards */}
          {burst.shards.map((shard) => (
            <motion.span
              key={`${burst.id}-${shard.id}`}
              initial={{
                x: 0,
                y: 0,
                rotate: shard.initRot,
                rotateX: 0,
                rotateY: 0,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: [0, shard.dx * 0.65, shard.dx],
                y: [0, shard.dy * 0.52, shard.dy],
                rotate: shard.targetRot,
                rotateX: shard.tiltX,
                rotateY: shard.tiltY,
                scale: [1, 0.88, 0.22],
                opacity: [1, 0.92, 0],
              }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: "fixed",
                left: shard.x - shard.width / 2,
                top: shard.y - shard.height / 2,
                width: shard.width,
                height: shard.height,
                clipPath: shard.clipPath,
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(254,243,199,0.55) 50%, rgba(255,255,255,0.2) 100%)",
                border: "1.5px solid rgba(255,255,255,0.95)",
                backdropFilter: "blur(6px)",
                WebkitBackdropFilter: "blur(6px)",
                filter: "drop-shadow(0 6px 14px rgba(245,158,11,0.25))",
              }}
              className="pointer-events-none will-change-transform"
            />
          ))}
        </div>
      ))}
    </div>,
    document.body
  );
}

type TriggerShatterFn = (originX: number, originY: number) => void;

const GlassShatterContext = createContext<TriggerShatterFn | null>(null);

export function GlassShatterProvider({ children }: { children: ReactNode }) {
  const [bursts, setBursts] = useState<ShatterBurst[]>([]);
  const seqRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const timerId of timersRef.current) {
        window.clearTimeout(timerId);
      }
      timersRef.current = [];
    };
  }, []);

  const triggerShatter = useCallback<TriggerShatterFn>((originX, originY) => {
    const id = (seqRef.current += 1);
    const payload = createBurstPayload(id, originX, originY);

    setBursts((prev) => [...prev.slice(-3), payload]);

    const timerId = window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
      timersRef.current = timersRef.current.filter((t) => t !== timerId);
    }, CLEANUP_DELAY_MS);

    timersRef.current.push(timerId);
  }, []);

  return (
    <GlassShatterContext.Provider value={triggerShatter}>
      {children}
      <ShatterOverlayStage bursts={bursts} />
    </GlassShatterContext.Provider>
  );
}

export interface GlassShatterButtonProps {
  children: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  "aria-label"?: string;
  "aria-pressed"?: boolean;
}

export function GlassShatterButton({
  children,
  className = "",
  onClick,
  type = "button",
  disabled = false,
  ...ariaProps
}: GlassShatterButtonProps) {
  const ctxTrigger = useContext(GlassShatterContext);
  const [localBursts, setLocalBursts] = useState<ShatterBurst[]>([]);
  const localSeqRef = useRef<number>(0);
  const localTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const timerId of localTimersRef.current) {
        window.clearTimeout(timerId);
      }
      localTimersRef.current = [];
    };
  }, []);

  const handleTrigger = (event: MouseEvent<HTMLButtonElement>) => {
    const hasPointer = event.clientX !== 0 || event.clientY !== 0;
    const rect = event.currentTarget.getBoundingClientRect();
    const originX = hasPointer ? event.clientX : rect.left + rect.width * 0.5;
    const originY = hasPointer ? event.clientY : rect.top + rect.height * 0.5;

    if (ctxTrigger) {
      ctxTrigger(originX, originY);
      return;
    }

    // Fallback if used without GlassShatterProvider
    const id = (localSeqRef.current += 1);
    const payload = createBurstPayload(id, originX, originY);
    setLocalBursts((prev) => [...prev.slice(-2), payload]);
    const timerId = window.setTimeout(() => {
      setLocalBursts((prev) => prev.filter((b) => b.id !== id));
      localTimersRef.current = localTimersRef.current.filter(
        (t) => t !== timerId
      );
    }, CLEANUP_DELAY_MS);
    localTimersRef.current.push(timerId);
  };

  return (
    <>
      <motion.button
        type={type}
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        onClick={(event) => {
          if (!disabled) {
            handleTrigger(event);
          }
          onClick?.(event);
        }}
        className={className}
        {...ariaProps}
      >
        {children}
      </motion.button>
      {!ctxTrigger && <ShatterOverlayStage bursts={localBursts} />}
    </>
  );
}
