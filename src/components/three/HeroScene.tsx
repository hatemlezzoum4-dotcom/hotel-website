"use client";
/**
 * Hôtel El Sahel — immersive hero scene.
 * An illustrative Andalusian-inspired courtyard: a colonnade of horseshoe arches
 * receding toward a glowing portal, a reflecting pool, lanterns, drifting light
 * motes and the gold eight-pointed-star emblem. Everything is procedural (no
 * downloads), so the scene loads fast and works offline.
 *
 * The camera opens with a slow dolly-in, follows the pointer with a subtle
 * parallax, and flies through the arcade as the visitor scrolls.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, MeshReflectorMaterial, PerformanceMonitor, Sparkles } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";

export type Quality = "high" | "medium" | "low";
export interface HeroSceneProps {
  /** 0 → 1 scroll progress through the hero, written by the parent. */
  progress: MutableRefObject<number>;
  quality: Quality;
  reducedMotion: boolean;
  active: boolean;
  onReady?: () => void;
}

const GOLD = new THREE.Color("#c5a46d");
const PLASTER = new THREE.Color("#efe5cf");
const DEPTH = 34; // length of the arcade

/* ------------------------------------------------------------------ geometry */

/** Horseshoe arch outline (opening) as a Path. `a` = radius, `spring` = arc centre height. */
function horseshoePath(path: THREE.Path | THREE.Shape, a: number, spring: number, delta = 0.38) {
  const x = a * Math.cos(delta);
  const y = spring - a * Math.sin(delta);
  path.moveTo(-x, 0);
  path.lineTo(-x, y);
  path.absarc(0, spring, a, Math.PI + delta, -delta, true);
  path.lineTo(x, 0);
  path.lineTo(-x, 0);
  return path;
}

function useArchGeometries() {
  return useMemo(() => {
    const W = 3.6, H = 7.2, A = 1.15, SPRING = 3.6, T = 0.1;
    // Wall panel with a horseshoe opening
    const wall = new THREE.Shape();
    wall.moveTo(-W / 2, 0); wall.lineTo(W / 2, 0); wall.lineTo(W / 2, H); wall.lineTo(-W / 2, H); wall.lineTo(-W / 2, 0);
    wall.holes.push(horseshoePath(new THREE.Path(), A, SPRING));
    const wallGeo = new THREE.ExtrudeGeometry(wall, { depth: 0.55, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 });
    wallGeo.translate(0, 0, -0.275);

    // Gold trim following the arch opening
    const trim = horseshoePath(new THREE.Shape(), A + T, SPRING) as THREE.Shape;
    trim.holes.push(horseshoePath(new THREE.Path(), A, SPRING));
    const trimGeo = new THREE.ExtrudeGeometry(trim, { depth: 0.62, bevelEnabled: false, curveSegments: 40 });
    trimGeo.translate(0, 0, -0.31);

    // Large portal arch at the end of the arcade
    const pw = 11, ph = 7.6, pa = 2.1, ps = 4.2;
    const portal = new THREE.Shape();
    portal.moveTo(-pw / 2, 0); portal.lineTo(pw / 2, 0); portal.lineTo(pw / 2, ph); portal.lineTo(-pw / 2, ph); portal.lineTo(-pw / 2, 0);
    portal.holes.push(horseshoePath(new THREE.Path(), pa, ps));
    const portalGeo = new THREE.ExtrudeGeometry(portal, { depth: 1.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 64 });
    const portalTrim = horseshoePath(new THREE.Shape(), pa + 0.22, ps) as THREE.Shape;
    portalTrim.holes.push(horseshoePath(new THREE.Path(), pa, ps));
    const portalTrimGeo = new THREE.ExtrudeGeometry(portalTrim, { depth: 1.35, bevelEnabled: false, curveSegments: 64 });
    const glowShape = horseshoePath(new THREE.Shape(), pa, ps) as THREE.Shape;
    const glowGeo = new THREE.ShapeGeometry(glowShape, 64);

    return { wallGeo, trimGeo, portalGeo, portalTrimGeo, glowGeo, dims: { W, H, A, SPRING, pa, ps } };
  }, []);
}

/** Eight-pointed star (khatam) used in the brand emblem. */
function useStarGeometry() {
  return useMemo(() => {
    const s = new THREE.Shape();
    const outer = 1, inner = 0.76;
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const ang = (i / 16) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    s.closePath();
    s.holes.push(new THREE.Path().absarc(0, 0, 0.28, 0, Math.PI * 2, true));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 32 });
    g.center();
    return g;
  }, []);
}

/** Deterministic PRNG so the procedural texture is identical on every render. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Procedural polished-stone floor texture with a faint gold zellige grid. */
function useFloorTexture(size: number) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, "#10302a"); g.addColorStop(1, "#0b231e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    const rand = mulberry32(1987);
    // marble veining
    ctx.globalAlpha = 0.07; ctx.strokeStyle = "#e9e1cf";
    for (let i = 0; i < 18; i++) {
      ctx.lineWidth = rand() * 1.6 + 0.3;
      ctx.beginPath();
      let x = rand() * size, y = rand() * size;
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rand() - 0.5) * size * 0.35; y += (rand() - 0.3) * size * 0.25; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // gold grid + star points
    ctx.globalAlpha = 0.35; ctx.strokeStyle = "#c5a46d"; ctx.lineWidth = size / 512;
    ctx.strokeRect(0, 0, size, size);
    ctx.globalAlpha = 0.18;
    ctx.beginPath(); ctx.moveTo(size / 2, 0); ctx.lineTo(size, size / 2); ctx.lineTo(size / 2, size); ctx.lineTo(0, size / 2); ctx.closePath(); ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 9);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [size]);
}

/* ------------------------------------------------------------------ parts */

function Arcade({ quality }: { quality: Quality }) {
  const { wallGeo, trimGeo, dims } = useArchGeometries();
  const count = quality === "low" ? 6 : 8;
  const spacing = DEPTH / count;
  const plaster = useMemo(() => new THREE.MeshStandardMaterial({ color: PLASTER, roughness: 0.82, metalness: 0.02 }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 1, envMapIntensity: 1.4 }), []);
  const arches = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < count; i++) {
      const z = 4 - i * spacing;
      arches.push(
        <group key={`${side}-${i}`} position={[side * 5, 0, z]} rotation={[0, side * -Math.PI / 2, 0]}>
          <mesh geometry={wallGeo} material={plaster} />
          <mesh geometry={trimGeo} material={gold} />
        </group>,
      );
    }
  }
  // Lintel beams joining the colonnade tops
  return (
    <group>
      {arches}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 5, dims.H + 0.18, 4 - DEPTH / 2]} material={gold}>
          <boxGeometry args={[0.7, 0.12, DEPTH + 4]} />
        </mesh>
      ))}
    </group>
  );
}

function Lanterns({ quality }: { quality: Quality }) {
  const group = useRef<THREE.Group>(null);
  const count = quality === "low" ? 4 : 6;
  const positions = useMemo(
    () => Array.from({ length: count }, (_, i) => [(i % 2 === 0 ? -1 : 1) * 2.6, 5.6, 2 - Math.floor(i / 2) * 9] as [number, number, number]),
    [count],
  );
  useFrame(({ clock }) => {
    group.current?.children.forEach((child, i) => {
      const m = (child as THREE.Group).children[0] as THREE.Mesh;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 2.4 + Math.sin(clock.elapsedTime * 3 + i * 1.7) * 0.35 + Math.sin(clock.elapsedTime * 7.3 + i) * 0.15;
      child.rotation.y = Math.sin(clock.elapsedTime * 0.6 + i) * 0.08;
    });
  });
  return (
    <group ref={group}>
      {positions.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <octahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial color="#ffe3ad" emissive="#ffb85c" emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 1.6]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.3} />
          </mesh>
          {i < (quality === "high" ? 4 : 2) && <pointLight color="#ffc27a" intensity={6} distance={9} decay={1.6} />}
        </group>
      ))}
    </group>
  );
}

function Portal() {
  const { portalGeo, portalTrimGeo, glowGeo } = useArchGeometries();
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (glow.current) glow.current.color.setHSL(0.1, 0.75, 0.72 + Math.sin(clock.elapsedTime * 0.8) * 0.03);
  });
  return (
    <group position={[0, 0, -DEPTH + 2]}>
      <mesh geometry={portalGeo}>
        <meshStandardMaterial color={PLASTER} roughness={0.85} />
      </mesh>
      <mesh geometry={portalTrimGeo}>
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
      </mesh>
      <mesh geometry={glowGeo} position={[0, 0, -0.6]}>
        <meshBasicMaterial ref={glow} color="#f6d8a0" toneMapped={false} fog={false} />
      </mesh>
      <pointLight position={[0, 4, 3]} intensity={30} distance={22} decay={1.4} color="#ffcf8a" />
    </group>
  );
}

function Floor({ quality }: { quality: Quality }) {
  const tex = useFloorTexture(quality === "low" ? 256 : 512);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -DEPTH / 2 + 4]}>
        <planeGeometry args={[30, DEPTH + 30]} />
        <meshStandardMaterial map={tex} color="#6f8a80" roughness={0.3} metalness={0.3} envMapIntensity={0.5} />
      </mesh>
      {/* Reflecting pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -DEPTH / 2 + 2]}>
        <planeGeometry args={[1.9, DEPTH - 2]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            blur={[200, 60]} resolution={512} mixBlur={0.9} mixStrength={18} roughness={0.85}
            depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.2} color="#0d2924" metalness={0.6} mirror={0.75}
          />
        ) : (
          <meshStandardMaterial color="#0a211c" roughness={0.08} metalness={0.9} envMapIntensity={1.2} />
        )}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.0, 0.03, -DEPTH / 2 + 2]}>
          <boxGeometry args={[0.06, 0.06, DEPTH - 2]} />
          <meshStandardMaterial color={GOLD} metalness={1} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function EmblemMonument({ reducedMotion }: { reducedMotion: boolean }) {
  const star = useStarGeometry();
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y += dt * 0.25;
  });
  const content = (
    <group ref={ref}>
      <mesh geometry={star}>
        <meshStandardMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={3} emissive="#9c7c45" emissiveIntensity={0.75} />
      </mesh>
      <mesh rotation={[0, 0, 0]}>
        <torusGeometry args={[1.32, 0.025, 16, 96]} />
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
  return (
    <group position={[0, 4.6, -15]} scale={1.05}>
      {reducedMotion ? content : <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.6}>{content}</Float>}
      <pointLight position={[0, 0.5, 3]} intensity={14} distance={9} color="#ffe2b0" />
    </group>
  );
}

/* ------------------------------------------------------------------ camera */

/* eslint-disable react-hooks/immutability -- R3F render loop: the camera is an imperative three.js object mutated per frame by design */
function CameraRig({ progress, reducedMotion, onReady }: Pick<HeroSceneProps, "progress" | "reducedMotion" | "onReady">) {
  const { camera, pointer, size } = useThree();
  const intro = useRef(reducedMotion ? 1 : 0);
  const look = useMemo(() => new THREE.Vector3(), []);
  const readyFired = useRef(false);
  const narrow = size.width < size.height;

  useFrame((_, dt) => {
    if (!readyFired.current) { readyFired.current = true; onReady?.(); }
    intro.current = Math.min(1, intro.current + dt / 3.2);
    const e = 1 - Math.pow(1 - intro.current, 3);
    const p = reducedMotion ? 0 : progress.current;
    const baseZ = (narrow ? 17 : 14) - p * 22;
    const startZ = 26;
    const z = THREE.MathUtils.lerp(startZ, baseZ, e);
    const y = THREE.MathUtils.lerp(5.5, 1.75 + p * 0.6, e);
    const px = reducedMotion ? 0 : pointer.x * 0.7;
    const py = reducedMotion ? 0 : pointer.y * 0.35;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, px, 2.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y + py, 2.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 3, dt);
    look.set(pointer.x * 0.4 * (reducedMotion ? 0 : 1), 3 + p * 0.4, -DEPTH);
    camera.lookAt(look);
  });
  return null;
}
/* eslint-enable react-hooks/immutability */

/* ------------------------------------------------------------------ canvas */

export default function HeroScene({ progress, quality, reducedMotion, active, onReady }: HeroSceneProps) {
  const [dpr, setDpr] = useState(quality === "high" ? 1.75 : quality === "medium" ? 1.35 : 1);
  const [degraded, setDegraded] = useState(false);
  const q: Quality = degraded && quality === "high" ? "medium" : quality;
  useEffect(() => () => { /* geometries are GC'd with the canvas */ }, []);

  return (
    <Canvas
      dpr={[1, dpr]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: q !== "low", powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: 42, near: 0.1, far: 90, position: [0, 5.5, 26] }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => { setDpr(1); setDegraded(true); }} flipflops={2} />
      <color attach="background" args={["#06140f"]} />
      <fog attach="fog" args={["#081b16", 14, 72]} />
      <ambientLight intensity={0.3} color="#d9d2c0" />
      <hemisphereLight args={["#2f5e50", "#06140f", 0.6]} />
      <directionalLight position={[-6, 14, 8]} intensity={0.9} color="#cfe3da" />

      <Environment resolution={q === "low" ? 64 : 128} frames={1}>
        <Lightformer form="rect" intensity={3} color="#ffd9a0" position={[0, 4, -12]} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9fc4b5" position={[-8, 6, 4]} rotation-y={Math.PI / 2} scale={[20, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9fc4b5" position={[8, 6, 4]} rotation-y={-Math.PI / 2} scale={[20, 4, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffffff" position={[0, 10, 6]} scale={4} />
      </Environment>

      <Arcade quality={q} />
      <Portal />
      <Floor quality={q} />
      <Lanterns quality={q} />
      <EmblemMonument reducedMotion={reducedMotion} />
      {!reducedMotion && (
        <Sparkles count={q === "high" ? 90 : q === "medium" ? 50 : 24} scale={[9, 7, DEPTH]} position={[0, 3.5, -DEPTH / 2 + 4]}
          size={q === "low" ? 2.2 : 3} speed={0.25} opacity={0.75} color="#e2cc9f" />
      )}
      <CameraRig progress={progress} reducedMotion={reducedMotion} onReady={onReady} />
    </Canvas>
  );
}
