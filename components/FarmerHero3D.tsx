"use client";

import {
  Component,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import * as THREE from "three";

interface FarmerHero3DProps {
  /** Framer Motion scroll progress (0..1) used to gently lower the sun. */
  scrollProgress?: MotionValue<number>;
  ariaLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

const subscribeNoop = () => () => {};
const getServerSnapshot = () => false;

interface SaplingSeed {
  x: number;
  y: number;
  z: number;
  scale: number;
  phase: number;
}

function SwayingRiceSaplings() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const saplings = useMemo<SaplingSeed[]>(() => {
    const items: SaplingSeed[] = [];
    const terraces = [
      { y: 0.08, zMin: -1.8, zMax: -0.75, rows: 3, cols: 14 },
      { y: -0.22, zMin: -0.45, zMax: 0.65, rows: 4, cols: 15 },
      { y: -0.52, zMin: 0.95, zMax: 2.0, rows: 4, cols: 16 },
    ];

    terraces.forEach((t, tIdx) => {
      for (let r = 0; r < t.rows; r += 1) {
        const zBase =
          t.zMin + ((r + 0.5) / t.rows) * (t.zMax - t.zMin);
        for (let c = 0; c < t.cols; c += 1) {
          const xBase = -3.1 + ((c + 0.5) / t.cols) * 6.2;
          // Leave clear space around the planting farmer on the middle terrace
          if (
            tIdx === 1 &&
            Math.abs(xBase - 0.35) < 0.55 &&
            Math.abs(zBase - 0.1) < 0.55
          ) {
            continue;
          }
          const jitterX = Math.sin(r * 13.7 + c * 7.3) * 0.09;
          const jitterZ = Math.cos(r * 5.1 + c * 11.9) * 0.07;
          items.push({
            x: xBase + jitterX,
            y: t.y,
            z: zBase + jitterZ,
            scale: 0.85 + ((r * 3 + c) % 5) * 0.08,
            phase: xBase * 0.85 + zBase * 0.6,
          });
        }
      }
    });

    return items;
  }, []);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();

    for (let i = 0; i < saplings.length; i += 1) {
      const s = saplings[i];
      const swayZ = Math.sin(t * 1.9 + s.phase) * 0.12;
      const swayX = Math.cos(t * 1.3 + s.phase * 0.7) * 0.06;
      dummy.position.set(s.x, s.y + 0.11 * s.scale, s.z);
      dummy.rotation.set(swayX, s.phase * 0.3, swayZ);
      dummy.scale.set(s.scale, s.scale, s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, saplings.length]}
      castShadow={false}
      receiveShadow={false}
    >
      <coneGeometry args={[0.045, 0.28, 5]} />
      <meshStandardMaterial color="#4CAF50" roughness={0.75} flatShading />
    </instancedMesh>
  );
}

function PlantingFarmer() {
  const torsoRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const plantCycle = Math.sin(t * 1.8);
    if (torsoRef.current) {
      torsoRef.current.rotation.x = 0.42 + plantCycle * 0.14;
    }
    if (armRef.current) {
      armRef.current.rotation.x = -0.35 + plantCycle * 0.25;
    }
  });

  return (
    <group position={[0.35, -0.22, 0.1]} rotation={[0, -0.45, 0]}>
      {/* Legs standing in flooded paddy */}
      <mesh position={[-0.09, 0.16, 0]}>
        <cylinderGeometry args={[0.045, 0.04, 0.34, 6]} />
        <meshStandardMaterial color="#9A6B4C" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0.09, 0.16, 0]}>
        <cylinderGeometry args={[0.045, 0.04, 0.34, 6]} />
        <meshStandardMaterial color="#9A6B4C" roughness={0.85} flatShading />
      </mesh>

      {/* Cream Dhoti Wrap */}
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.13, 0.15, 0.22, 7]} />
        <meshStandardMaterial color="#FAF7F0" roughness={0.8} flatShading />
      </mesh>

      {/* Bending Upper Body */}
      <group ref={torsoRef} position={[0, 0.43, 0]}>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[0.26, 0.32, 0.16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.75} flatShading />
        </mesh>

        {/* Golden-Amber Shoulder Towel */}
        <mesh position={[0.08, 0.21, 0.04]} rotation={[0.1, 0, -0.18]}>
          <boxGeometry args={[0.1, 0.28, 0.18]} />
          <meshStandardMaterial color="#E68A00" roughness={0.75} flatShading />
        </mesh>

        {/* Head & Turban */}
        <mesh position={[0, 0.44, 0.03]}>
          <dodecahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial color="#A1623B" roughness={0.8} flatShading />
        </mesh>
        <mesh position={[0, 0.51, 0.02]} rotation={[0.12, 0, 0]}>
          <cylinderGeometry args={[0.125, 0.115, 0.09, 8]} />
          <meshStandardMaterial color="#FAF7F0" roughness={0.75} flatShading />
        </mesh>

        {/* Planting Arm + Rice Sapling Bundle */}
        <group ref={armRef} position={[0.14, 0.26, 0.06]}>
          <mesh position={[0, -0.14, 0.07]} rotation={[0.3, 0, 0]}>
            <cylinderGeometry args={[0.036, 0.032, 0.3, 6]} />
            <meshStandardMaterial color="#A1623B" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, -0.28, 0.13]} rotation={[0.2, 0, 0.15]}>
            <coneGeometry args={[0.055, 0.2, 5]} />
            <meshStandardMaterial color="#2E7D32" roughness={0.7} flatShading />
          </mesh>
        </group>

        <mesh position={[-0.15, 0.12, 0.06]} rotation={[0.5, 0, 0.12]}>
          <cylinderGeometry args={[0.036, 0.032, 0.28, 6]} />
          <meshStandardMaterial color="#A1623B" roughness={0.8} flatShading />
        </mesh>
      </group>
    </group>
  );
}

function CoconutPalm({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.65, 0]} rotation={[0.05, 0, -0.06]}>
        <cylinderGeometry args={[0.045, 0.08, 1.35, 6]} />
        <meshStandardMaterial color="#6D4C41" roughness={0.9} flatShading />
      </mesh>
      {[0, 1.1, 2.2, 3.3, 4.4, 5.4].map((angle, idx) => (
        <mesh
          key={idx}
          position={[
            Math.cos(angle) * 0.24 - 0.04,
            1.3,
            Math.sin(angle) * 0.24,
          ]}
          rotation={[0.65, angle, 0]}
        >
          <coneGeometry args={[0.12, 0.62, 4]} />
          <meshStandardMaterial color="#1B5E20" roughness={0.8} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function PaddyFieldScene({
  pointerRef,
  scrollProgress,
}: {
  pointerRef: React.RefObject<{ x: number; y: number; active: boolean }>;
  scrollProgress?: MotionValue<number>;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const sunRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const autoYaw = Math.sin(t * 0.4) * 0.075;
    const autoPitch = Math.cos(t * 0.3) * 0.025;

    const pointer = pointerRef.current;
    const targetYaw = pointer.active
      ? pointer.x * 0.15 + autoYaw * 0.35
      : autoYaw;
    const targetPitch = pointer.active
      ? pointer.y * 0.06 + autoPitch * 0.35
      : autoPitch;

    if (rigRef.current) {
      rigRef.current.rotation.y = THREE.MathUtils.lerp(
        rigRef.current.rotation.y,
        targetYaw,
        0.06
      );
      rigRef.current.rotation.x = THREE.MathUtils.lerp(
        rigRef.current.rotation.x,
        targetPitch,
        0.06
      );
    }

    if (sunRef.current) {
      const progress = scrollProgress ? scrollProgress.get() : 0;
      const targetSunY = 1.95 - progress * 1.55;
      sunRef.current.position.y = THREE.MathUtils.lerp(
        sunRef.current.position.y,
        targetSunY,
        0.1
      );
      const pulse = 1 + Math.sin(t * 1.6) * 0.035;
      sunRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} color="#FFF8E7" />
      <directionalLight
        position={[3.5, 4.5, 3]}
        intensity={1.35}
        color="#FFE4B5"
      />
      <hemisphereLight args={["#FEF3C7", "#1B5E20", 0.55]} />

      {/* Glowing Sun */}
      <group ref={sunRef} position={[1.9, 1.95, -3.9]}>
        <mesh>
          <sphereGeometry args={[0.42, 16, 16]} />
          <meshBasicMaterial color="#FDE68A" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.64, 16, 16]} />
          <meshBasicMaterial color="#E68A00" transparent opacity={0.3} />
        </mesh>
      </group>

      <group ref={rigRef} position={[0, -0.1, 0]}>
        {/* Distant Mandya Hills */}
        <mesh position={[-2.2, 0.35, -3.5]} scale={[2.4, 1.0, 1.0]}>
          <coneGeometry args={[1.5, 1.4, 7]} />
          <meshStandardMaterial color="#14532D" roughness={0.95} flatShading />
        </mesh>
        <mesh position={[1.1, 0.45, -3.7]} scale={[2.8, 1.1, 1.0]}>
          <coneGeometry args={[1.6, 1.5, 7]} />
          <meshStandardMaterial color="#1B5E20" roughness={0.95} flatShading />
        </mesh>

        {/* Top Paddy Terrace */}
        <mesh position={[0, -0.05, -1.25]}>
          <boxGeometry args={[6.8, 0.26, 1.35]} />
          <meshStandardMaterial color="#2E7D32" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0, 0.085, -1.25]}>
          <boxGeometry args={[6.5, 0.02, 1.1]} />
          <meshStandardMaterial
            color="#A7F3D0"
            roughness={0.2}
            transparent
            opacity={0.42}
          />
        </mesh>
        <mesh position={[0, 0.05, -0.58]}>
          <boxGeometry args={[6.8, 0.14, 0.14]} />
          <meshStandardMaterial color="#6D4C41" roughness={0.95} flatShading />
        </mesh>

        {/* Middle Paddy Terrace */}
        <mesh position={[0, -0.35, 0.1]}>
          <boxGeometry args={[7.1, 0.26, 1.45]} />
          <meshStandardMaterial color="#1B5E20" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0, -0.215, 0.1]}>
          <boxGeometry args={[6.8, 0.02, 1.2]} />
          <meshStandardMaterial
            color="#6EE7B7"
            roughness={0.2}
            transparent
            opacity={0.38}
          />
        </mesh>
        <mesh position={[0, -0.25, 0.82]}>
          <boxGeometry args={[7.1, 0.14, 0.14]} />
          <meshStandardMaterial color="#5D4037" roughness={0.95} flatShading />
        </mesh>

        {/* Lower Foreground Paddy Terrace */}
        <mesh position={[0, -0.65, 1.5]}>
          <boxGeometry args={[7.4, 0.26, 1.5]} />
          <meshStandardMaterial color="#388E3C" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0, -0.515, 1.5]}>
          <boxGeometry args={[7.1, 0.02, 1.25]} />
          <meshStandardMaterial
            color="#A7F3D0"
            roughness={0.2}
            transparent
            opacity={0.36}
          />
        </mesh>

        <SwayingRiceSaplings />
        <PlantingFarmer />

        {/* Coconut Palms */}
        <CoconutPalm position={[-2.55, 0.05, -1.7]} scale={0.95} />
        <CoconutPalm position={[-1.95, 0.05, -1.85]} scale={0.78} />
        <CoconutPalm position={[2.65, 0.05, -1.65]} scale={0.9} />
      </group>
    </>
  );
}

function SvgHillFallback({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="relative h-full w-full overflow-hidden"
    >
      <svg
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id="fallbackSunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="1" />
            <stop offset="55%" stopColor="#E68A00" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FB923C" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="610" cy="118" r="92" fill="url(#fallbackSunGlow)" />
        <circle cx="610" cy="118" r="40" fill="#FDE68A" />
        <path
          d="M0 310 Q 170 220 380 285 T 800 250 L 800 500 L 0 500 Z"
          fill="#14532D"
          opacity="0.85"
        />
        <path
          d="M0 340 Q 240 270 480 330 T 800 305 L 800 500 L 0 500 Z"
          fill="#1B5E20"
        />
        <path
          d="M0 385 Q 320 355 800 375 L 800 500 L 0 500 Z"
          fill="#2E7D32"
        />
        <path
          d="M0 430 Q 420 410 800 428 L 800 500 L 0 500 Z"
          fill="#388E3C"
        />
        <path
          d="M0 385 Q 320 355 800 375"
          stroke="#6D4C41"
          strokeWidth="6"
          fill="none"
        />
        <path
          d="M0 430 Q 420 410 800 428"
          stroke="#5D4037"
          strokeWidth="7"
          fill="none"
        />
        <g transform="translate(430, 342)">
          <rect x="6" y="34" width="7" height="22" rx="3" fill="#7C4A2D" />
          <rect x="20" y="34" width="7" height="22" rx="3" fill="#7C4A2D" />
          <path d="M2 20 Q 18 10 32 24 L 28 38 L 4 38 Z" fill="#FAF7F0" />
          <circle cx="29" cy="11" r="8" fill="#FAF7F0" />
          <path
            d="M30 22 L 42 40"
            stroke="#7C4A2D"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M40 38 L 46 28 M42 38 L 48 31"
            stroke="#A7F3D0"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

export function FarmerHero3D({
  scrollProgress,
  ariaLabel = "Interactive 3D Mandya paddy field with farmer planting rice",
}: FarmerHero3DProps) {
  const webglSupported = useSyncExternalStore(
    subscribeNoop,
    detectWebGLSupport,
    getServerSnapshot
  );
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  const fallbackView = <SvgHillFallback label={ariaLabel} />;

  return (
    <div
      className="relative h-full w-full select-none"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        pointerRef.current = { x: nx, y: ny, active: true };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
    >
      {webglSupported ? (
        <WebGLErrorBoundary fallback={fallbackView}>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 1.35, 4.35], fov: 38, near: 0.1, far: 40 }}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: "high-performance",
            }}
            aria-label={ariaLabel}
          >
            <PaddyFieldScene
              pointerRef={pointerRef}
              scrollProgress={scrollProgress}
            />
          </Canvas>
        </WebGLErrorBoundary>
      ) : (
        fallbackView
      )}
    </div>
  );
}
