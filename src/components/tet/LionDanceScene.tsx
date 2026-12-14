"use client";

/**
 * LionDanceScene — procedural 3D múa lân for the hero (tet template).
 *
 * Built entirely in code (no model / HDR downloads), stylised rather than
 * realistic:
 * - Head: scaled sphere with a canvas-drawn gold scale pattern, one horn,
 *   forehead mirror (reflects a local Lightformer rig), pom-poms, big eyes with
 *   blinking lids, gold snout, teeth, and a hinged lower jaw with a white beard
 * - Fur: InstancedMesh cones (mane, brows, beard, tail) that sway with motion
 * - Body: a cloth tube rebuilt each frame around a travelling-wave spline
 *   (fixed vertex count, positions updated in place — no allocations per frame)
 * - Dancer legs in furry trousers stepping to the drum beat
 *
 * Behaviour:
 * - Idle: hops on the beat, chatters its jaw, blinks, ears flap, periodic head shakes
 * - Head + eyes follow the cursor anywhere over the page (window pointer)
 * - Click / tap: pounce (leap, jaw snaps, shake) → onPounce() for page effects
 * - Drag to rotate (PresentationControls)
 * - mood: dance / hype / chill changes tempo, energy and how sleepy the eyes are
 *
 * Perf: seeded geometry built once, frameloop pauses off-screen,
 * PerformanceMonitor drops DPR + Bloom on weak GPUs, lighter mobile build,
 * reduced motion → static pose.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { PresentationControls, ContactShadows, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";

import type { LionMood } from "./lion-moods";

// ─── Palette ──────────────────────────────────────────────────────────────────
const RED = "#D3172F";
const RED_DEEP = "#9E0F22";
const GOLD = "#F2B632";
const GOLD_BRIGHT = "#FFD66B";
const FUR_WHITE = "#FFF6E6";
const INK = "#16100f";
const POM_COLORS = ["#FF3B5C", "#FFD23F", "#2EC4B6", "#3A86FF", "#FF7AC6"];

const GROUND_Y = -0.95;
const HEAD_POS = new THREE.Vector3(0, 0.35, 0.35);

const MOODS: Record<LionMood, { bpm: number; energy: number; lid: number; shakeEvery: number }> = {
  dance: { bpm: 112, energy: 1, lid: -0.55, shakeEvery: 4.2 },
  hype: { bpm: 150, energy: 1.65, lid: -0.85, shakeEvery: 2 },
  chill: { bpm: 70, energy: 0.45, lid: 0.35, shakeEvery: 9 },
};

// Seeded RNG → identical lion on every load, and no Math.random during render.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Textures ─────────────────────────────────────────────────────────────────
/** Red cloth with gold fish-scale arcs; optional white fringe band (body underside). */
function makeScaleTexture(repeat: [number, number], fringe = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, 256, 256);
  const cell = 32;
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 9; col++) {
      const x = col * cell + (row % 2 ? cell / 2 : 0);
      const y = row * cell * 0.75;
      ctx.beginPath();
      ctx.arc(x, y, cell / 2, 0, Math.PI);
      ctx.fillStyle = (row + col) % 3 === 0 ? RED_DEEP : RED;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = GOLD;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, cell / 2 - 6, 0.3, Math.PI - 0.3);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255,214,107,0.55)";
      ctx.stroke();
    }
  }
  if (fringe) {
    // v ≈ 0.75 is the underside of the body tube (texture is flipped: canvas y = (1 - v) * 256)
    const top = 0.15 * 256;
    const bottom = 0.35 * 256;
    ctx.fillStyle = FUR_WHITE;
    ctx.fillRect(0, top, 256, bottom - top);
    ctx.strokeStyle = "rgba(200,170,120,0.45)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 256; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + 2, bottom);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, top - 5, 256, 5);
    ctx.fillRect(0, bottom, 256, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ─── Fur ──────────────────────────────────────────────────────────────────────
interface Strand {
  p: [number, number, number];
  d: [number, number, number];
  s: number;
  c: string;
}

/** Instanced cone strands; `swayRef` (rad) is driven by the lion's motion. */
function Fur({
  strands,
  swayRef,
  animate,
  length = 0.28,
  radius = 0.035,
}: {
  strands: Strand[];
  swayRef: MutableRefObject<number>;
  animate: boolean;
  length?: number;
  radius?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(radius, length, 5, 1);
    g.translate(0, length / 2, 0); // root at origin, tip along +y
    return g;
  }, [radius, length]);

  const data = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const xAxis = new THREE.Vector3(1, 0, 0);
    return strands.map((s, i) => {
      const d = new THREE.Vector3(...s.d).normalize();
      return {
        p: new THREE.Vector3(...s.p),
        q: new THREE.Quaternion().setFromUnitVectors(up, d),
        axis: new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? up : xAxis).normalize(),
        s: s.s,
        phase: i * 1.73,
        f: 4 + (i % 5) * 0.9,
      };
    });
  }, [strands]);

  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), w: new THREE.Quaternion(), v: new THREE.Vector3() }),
    []
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const color = new THREE.Color();
    data.forEach((d, i) => {
      tmp.m.compose(d.p, d.q, tmp.v.setScalar(d.s));
      mesh.setMatrixAt(i, tmp.m);
      mesh.setColorAt(i, color.set(strands[i].c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [data, strands, tmp]);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh || !animate) return;
    const amp = swayRef.current;
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      tmp.w.setFromAxisAngle(d.axis, Math.sin(t * d.f + d.phase) * amp);
      tmp.q.multiplyQuaternions(tmp.w, d.q);
      tmp.m.compose(d.p, tmp.q, tmp.v.setScalar(d.s));
      mesh.setMatrixAt(i, tmp.m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, strands.length]}>
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}

// ─── Strand layouts (seeded) ──────────────────────────────────────────────────
function maneStrands(lite: boolean): Strand[] {
  const rand = mulberry32(11);
  const out: Strand[] = [];
  const perRow = lite ? 34 : 58;
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < perRow; k++) {
      // arc over the top and down both sides; the beard covers the bottom
      const a = -0.38 * Math.PI + (k / (perRow - 1)) * 1.76 * Math.PI + (rand() - 0.5) * 0.05;
      const rx = 0.92 + row * 0.07;
      const ry = 0.82 + row * 0.07;
      const roll = rand();
      out.push({
        p: [Math.cos(a) * rx, 0.12 + Math.sin(a) * ry, 0.18 - row * 0.14],
        d: [Math.cos(a), Math.sin(a), -0.15 + rand() * 0.35],
        s: 0.8 + rand() * 0.55 + row * 0.18,
        c: roll < 0.55 ? FUR_WHITE : roll < 0.85 ? GOLD_BRIGHT : "#FF6B6B",
      });
    }
  }
  return out;
}

function browStrands(): Strand[] {
  const rand = mulberry32(23);
  const out: Strand[] = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 16; k++) {
      const f = k / 15 - 0.5;
      out.push({
        p: [side * (0.34 + f * 0.34), 0.5 + rand() * 0.04 - Math.abs(f) * 0.08, 0.62 - Math.abs(f) * 0.1],
        d: [side * (0.25 + f * 0.6), 1, 0.55],
        s: 0.6 + rand() * 0.35,
        c: rand() < 0.5 ? FUR_WHITE : GOLD_BRIGHT,
      });
    }
  }
  return out;
}

function beardStrands(lite: boolean): Strand[] {
  const rand = mulberry32(37);
  const n = lite ? 26 : 44;
  const out: Strand[] = [];
  for (let k = 0; k < n; k++) {
    const x = (k / (n - 1) - 0.5) * 1.05;
    out.push({
      p: [x, -0.14, 0.5 - Math.abs(x) * 0.45 + rand() * 0.05],
      d: [x * 0.35, -1, 0.3],
      s: 1.25 + rand() * 0.7,
      c: rand() < 0.85 ? FUR_WHITE : GOLD_BRIGHT,
    });
  }
  return out;
}

function tailStrands(lite: boolean): Strand[] {
  const rand = mulberry32(53);
  const n = lite ? 24 : 40;
  const out: Strand[] = [];
  for (let k = 0; k < n; k++) {
    const roll = rand();
    out.push({
      p: [(rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2, 0],
      d: [(rand() - 0.5) * 1.3, (rand() - 0.5) * 1.1 + 0.25, 1],
      s: 1.2 + rand() * 0.8,
      c: roll < 0.45 ? FUR_WHITE : roll < 0.8 ? GOLD_BRIGHT : "#FF6B6B",
    });
  }
  return out;
}

// ─── Head parts ───────────────────────────────────────────────────────────────
/** Skull ellipsoid: lets parts sit on the surface. */
const SKULL = { cy: 0.1, rx: 0.9, ry: 0.74, rz: 0.76 };
function surfaceZ(x: number, y: number) {
  const k = 1 - (x / SKULL.rx) ** 2 - ((y - SKULL.cy) / SKULL.ry) ** 2;
  return SKULL.rz * Math.sqrt(Math.max(k, 0));
}

function Eye({
  side,
  lidRef,
  irisRef,
}: {
  side: number;
  lidRef: (g: THREE.Group | null) => void;
  irisRef: (g: THREE.Group | null) => void;
}) {
  const x = side * 0.34;
  const y = 0.26;
  return (
    <group position={[x, y, surfaceZ(x, y) - 0.08]}>
      <mesh>
        <sphereGeometry args={[0.2, 24, 16]} />
        <meshStandardMaterial color="#fffaf0" roughness={0.25} />
      </mesh>
      <group ref={irisRef}>
        <mesh position={[0, 0, 0.14]} scale={[1, 1, 0.45]}>
          <sphereGeometry args={[0.12, 20, 14]} />
          <meshStandardMaterial color="#2a1408" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.19]} scale={[1, 1, 0.3]}>
          <sphereGeometry args={[0.07, 16, 10]} />
          <meshStandardMaterial color={INK} roughness={0.2} />
        </mesh>
        <mesh position={[0.045, 0.05, 0.2]}>
          <sphereGeometry args={[0.026, 10, 8]} />
          <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      </group>
      {/* Upper lid: a top cap that rotates forward over the eye to blink */}
      <group ref={lidRef}>
        <mesh>
          <sphereGeometry args={[0.215, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={GOLD} roughness={0.4} metalness={0.3} side={THREE.DoubleSide} />
        </mesh>
        {/* lash line */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.215, 0.018, 8, 32]} />
          <meshStandardMaterial color={INK} roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function Ear({ side, earRef }: { side: number; earRef: (g: THREE.Group | null) => void }) {
  return (
    <group position={[side * 0.74, 0.52, -0.02]} rotation={[0, 0, side * -0.75]}>
      <group ref={earRef}>
        <mesh position={[0, 0.17, 0]} scale={[1, 1, 0.45]}>
          <coneGeometry args={[0.17, 0.38, 16]} />
          <meshStandardMaterial color={RED} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.15, 0.06]} scale={[0.6, 0.75, 0.2]}>
          <coneGeometry args={[0.17, 0.38, 16]} />
          <meshStandardMaterial color={GOLD} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <sphereGeometry args={[0.075, 14, 10]} />
          <meshStandardMaterial color={POM_COLORS[side > 0 ? 2 : 3]} roughness={0.9} emissive={POM_COLORS[side > 0 ? 2 : 3]} emissiveIntensity={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function Teeth({ y, z0, dir }: { y: number; z0: number; dir: 1 | -1 }) {
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => {
        const x = (i / 6 - 0.5) * 0.72;
        return (
          <mesh key={i} position={[x, y, z0 - Math.abs(x) * 0.42]} rotation={[dir > 0 ? 0 : Math.PI, 0, 0]}>
            <coneGeometry args={[0.035, 0.1, 6]} />
            <meshStandardMaterial color="#fffdf5" roughness={0.3} />
          </mesh>
        );
      })}
    </>
  );
}

// ─── Lion ─────────────────────────────────────────────────────────────────────
const BODY_DIR = new THREE.Vector3(-0.88, 0, -0.48).normalize();
const BODY_SIDE = new THREE.Vector3(-BODY_DIR.z, 0, BODY_DIR.x); // horizontal perpendicular
const BODY_START = new THREE.Vector3(0, 0.32, -0.05);
const BODY_LEN = 2.5;
const UP = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Centre-line of the cloth body at u ∈ [0, 1] (head → tail). */
function bodyPoint(u: number, wave: number, energy: number, out: THREE.Vector3) {
  out.copy(BODY_START).addScaledVector(BODY_DIR, BODY_LEN * u);
  out.y += Math.sin(u * Math.PI) * 0.14 - u * 0.2; // dancer's hunched back, tail droops
  out.addScaledVector(BODY_SIDE, Math.sin(u * 4.5 - wave) * 0.22 * u * energy);
  out.y += Math.sin(u * 3.5 - wave * 1.2 + 1) * 0.09 * u * energy;
  return out;
}

function Lion({
  mood,
  animate,
  lite,
  pounceRef,
}: {
  mood: LionMood;
  animate: boolean;
  lite: boolean;
  pounceRef: MutableRefObject<number>;
}) {
  const RINGS = lite ? 28 : 44;
  const RADIAL = lite ? 14 : 20;

  const root = useRef<THREE.Group>(null);
  const bodyMesh = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const irises = useRef<(THREE.Group | null)[]>([]);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const frontLegs = useRef<(THREE.Group | null)[]>([]);
  const hindLegs = useRef<(THREE.Group | null)[]>([]);
  const hindPants = useRef<(THREE.Mesh | null)[]>([]);
  const hindShoes = useRef<(THREE.Mesh | null)[]>([]);
  const sway = useRef(0.08);
  const pointer = useRef({ x: 0, y: 0 });
  const { gl } = useThree();

  // Smoothed animation state (mutable, never triggers renders)
  const s = useRef({
    beat: 0,
    wave: 0,
    energy: MOODS[mood].energy,
    lid: MOODS[mood].lid,
    yaw: 0,
    pitch: 0,
    nextShake: 2,
    shakeStart: -10,
    nextBlink: 1.5,
    blinkStart: -10,
  });

  // Cursor anywhere on the page, normalised to the canvas centre
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      pointer.current.x = THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -2, 2);
      pointer.current.y = THREE.MathUtils.clamp(-(e.clientY - (r.top + r.height / 2)) / (r.height / 2), -2, 2);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl]);

  const headTex = useMemo(() => makeScaleTexture([6, 3]), []);
  // Unit-height trousers with the top at y = 0, so scale.y = leg length hangs them from the hip
  const hindPantsGeo = useMemo(() => new THREE.CylinderGeometry(0.1, 0.085, 1, 14).translate(0, -0.5, 0), []);
  const bodyTex = useMemo(() => makeScaleTexture([5, 1], true), []);

  const strands = useMemo(
    () => ({ mane: maneStrands(lite), brows: browStrands(), beard: beardStrands(lite), tail: tailStrands(lite) }),
    [lite]
  );

  // Body tube: fixed topology, positions rewritten every frame
  const bodyGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const count = RINGS * (RADIAL + 1);
    const pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const uv = new Float32Array(count * 2);
    const index: number[] = [];
    for (let i = 0; i < RINGS; i++) {
      for (let j = 0; j <= RADIAL; j++) {
        const k = i * (RADIAL + 1) + j;
        uv[k * 2] = i / (RINGS - 1);
        uv[k * 2 + 1] = j / RADIAL;
        if (i < RINGS - 1 && j < RADIAL) {
          const a = k;
          const b = k + RADIAL + 1;
          index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    g.setAttribute("position", pos);
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-1, 0, -0.6), 2.4);
    return g;
  }, [RINGS, RADIAL]);

  const tmp = useMemo(
    () => ({
      c: new THREE.Vector3(),
      c2: new THREE.Vector3(),
      t: new THREE.Vector3(),
      side: new THREE.Vector3(),
      up: new THREE.Vector3(),
    }),
    []
  );

  // Mutated through the mesh ref (not the memo) so React treats render output as immutable
  const writeBody = (wave: number, energy: number) => {
    const geo = bodyMesh.current?.geometry;
    if (!geo) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const { c, c2, t, side, up } = tmp;
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1);
      bodyPoint(u, wave, energy, c);
      bodyPoint(Math.min(u + 0.01, 1.01), wave, energy, c2);
      t.subVectors(c2, c).normalize();
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t);
      const breathe = 1 + Math.sin(u * 6 - wave) * 0.035 * energy;
      const rx = THREE.MathUtils.lerp(0.64, 0.3, u ** 1.15) * breathe;
      const ry = rx * 0.98;
      for (let j = 0; j <= RADIAL; j++) {
        const th = (j / RADIAL) * Math.PI * 2;
        const k = (i * (RADIAL + 1) + j) * 3;
        const cx = Math.cos(th) * rx;
        const cy = Math.sin(th) * ry;
        arr[k] = c.x + side.x * cx + up.x * cy;
        arr[k + 1] = c.y + side.y * cx + up.y * cy;
        arr[k + 2] = c.z + side.z * cx + up.z * cy;
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // Tail sits on the last ring, facing along the tangent
    if (tail.current) {
      bodyPoint(1, wave, energy, c);
      bodyPoint(0.98, wave, energy, c2);
      tail.current.position.copy(c);
      // local +z → outward tangent (root is transformed, so no world-space lookAt)
      tail.current.quaternion.setFromUnitVectors(Z_AXIS, c2.sub(c).negate().normalize());
    }

    // Hind legs hang from the body at u = 0.74
    bodyPoint(0.74, wave, energy, c);
    const hipY = c.y - 0.25;
    const len = Math.max(hipY - GROUND_Y - 0.06, 0.2);
    for (let k = 0; k < 2; k++) {
      const leg = hindLegs.current[k];
      if (!leg) continue;
      const sd = k === 0 ? -1 : 1;
      leg.position.set(c.x + BODY_SIDE.x * 0.22 * sd, hipY, c.z + BODY_SIDE.z * 0.22 * sd);
      hindPants.current[k]?.scale.set(1, len, 1);
      hindShoes.current[k]?.position.set(0, -len, 0.04);
    }
  };

  // Static pose for reduced motion / first frame
  useLayoutEffect(() => {
    writeBody(0.6, 0.6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodyGeo]);

  useFrame((state, delta) => {
    if (!animate) return;
    const st = s.current;
    const m = MOODS[mood];
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    st.energy += (m.energy - st.energy) * Math.min(dt * 2, 1);
    st.lid += (m.lid - st.lid) * Math.min(dt * 3, 1);
    st.beat += (dt * m.bpm) / 60;
    st.wave += dt * (2.2 + st.energy * 1.4);
    const e = st.energy;
    const beatPhase = st.beat * Math.PI;

    // Pounce (0 → 1 over 1.2 s)
    const pt = (t - pounceRef.current) / 1.2;
    const pouncing = pt >= 0 && pt < 1;
    const leap = pouncing ? Math.sin(Math.PI * pt) : 0;
    if (pouncing && pt > 0.55 && st.shakeStart < pounceRef.current) {
      st.shakeStart = t; // the snap ends in a victory shake
    }

    // Periodic head shake
    if (t > st.nextShake) {
      st.shakeStart = t;
      st.nextShake = t + m.shakeEvery * (0.7 + ((Math.sin(t * 12.9898) + 1) / 2) * 0.6);
    }
    const sp = (t - st.shakeStart) / 0.9;
    const shake = sp >= 0 && sp < 1 ? Math.sin(Math.PI * sp) : 0;

    // Blink
    if (t > st.nextBlink) {
      st.blinkStart = t;
      st.nextBlink = t + 2.4 + ((Math.cos(t * 7.31) + 1) / 2) * 3;
    }
    const bp = (t - st.blinkStart) / 0.18;
    const blink = bp >= 0 && bp < 1 ? Math.sin(Math.PI * bp) : 0;

    // Root: hop on the beat + leap
    if (root.current) {
      root.current.position.y = Math.abs(Math.sin(beatPhase)) * 0.06 * e + leap * 0.55;
      root.current.rotation.z = Math.sin(beatPhase) * 0.025 * e;
    }

    // Head: look at cursor + nod on the beat + shake + leap
    const px = pointer.current.x;
    const py = pointer.current.y;
    st.yaw += (THREE.MathUtils.clamp(px * 0.4, -0.5, 0.5) - st.yaw) * Math.min(dt * 4, 1);
    st.pitch += (THREE.MathUtils.clamp(-py * 0.28, -0.35, 0.3) - st.pitch) * Math.min(dt * 4, 1);
    if (head.current) {
      head.current.rotation.y = st.yaw + Math.sin(t * 17) * 0.32 * shake;
      head.current.rotation.x = st.pitch + Math.sin(beatPhase * 2) * 0.05 * e - leap * 0.35;
      head.current.rotation.z = Math.sin(t * 17 + 0.6) * 0.14 * shake + Math.sin(beatPhase) * 0.04 * e;
    }

    // Jaw: chatter on the beat, gape + snap on pounce
    let jawOpen = 0.04 + Math.max(0, Math.sin(beatPhase * 2)) * 0.13 * e;
    if (pouncing) {
      jawOpen = pt < 0.45 ? Math.sin((pt / 0.45) * (Math.PI / 2)) * 0.6 : pt < 0.55 ? 0.6 * (1 - (pt - 0.45) / 0.1) : 0.02;
    }
    if (jaw.current) jaw.current.rotation.x = jawOpen;

    // Eyes: lids (mood + blink, wide open while pouncing), irises track the cursor
    const lidRot = THREE.MathUtils.lerp(pouncing ? -0.95 : st.lid, Math.PI / 2, blink);
    lids.current.forEach((l) => l && (l.rotation.x = lidRot));
    irises.current.forEach((g) => {
      if (!g) return;
      g.rotation.y = THREE.MathUtils.clamp(px * 0.35, -0.45, 0.45);
      g.rotation.x = THREE.MathUtils.clamp(-py * 0.3, -0.4, 0.4);
    });

    // Ears flap
    ears.current.forEach((g, i) => {
      if (g) g.rotation.x = Math.sin(t * 7 + i * 1.3) * 0.12 * e + shake * Math.sin(t * 20) * 0.35;
    });

    // Front legs step on the beat (left/right alternate)
    frontLegs.current.forEach((g, i) => {
      if (g) g.rotation.x = Math.sin(beatPhase + i * Math.PI) * 0.22 * e - leap * 0.4;
    });
    hindLegs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(beatPhase + 0.8 + i * Math.PI) * 0.18 * e;
    });

    sway.current = 0.06 + e * 0.05 + shake * 0.3 + leap * 0.25;
    writeBody(st.wave, e);
  });

  return (
    <group ref={root}>
      {/* ── Head ── */}
      <group ref={head} position={HEAD_POS}>
        {/* skull */}
        <mesh position={[0, SKULL.cy, 0]} scale={[SKULL.rx, SKULL.ry, SKULL.rz]}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshStandardMaterial map={headTex} roughness={0.5} />
        </mesh>
        {/* gold forehead band */}
        <mesh position={[0, 0.66, 0.2]} rotation={[-0.35, 0, 0]} scale={[1, 1, 0.75]}>
          <torusGeometry args={[0.46, 0.035, 10, 40, Math.PI]} />
          <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.25} />
        </mesh>

        {/* horn */}
        <group position={[0, 0.8, 0.28]} rotation={[0.4, 0, 0]}>
          <mesh position={[0, 0.2, 0]}>
            <coneGeometry args={[0.1, 0.42, 20]} />
            <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.25} />
          </mesh>
          {[0.06, 0.16, 0.26].map((y, i) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.085 - i * 0.022, 0.016, 8, 20]} />
              <meshStandardMaterial color={RED} roughness={0.4} />
            </mesh>
          ))}
        </group>

        {/* forehead mirror (gương chiếu yêu) */}
        <group position={[0, 0.52, surfaceZ(0, 0.52) - 0.02]} rotation={[Math.PI / 2 - 0.6, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.16, 0.03, 40]} />
            <meshStandardMaterial
              color="#fff4d6"
              metalness={1}
              roughness={0.06}
              emissive="#ffcf6b"
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.165, 0.025, 10, 40]} />
            <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.2} />
          </mesh>
        </group>

        {/* pom-poms along the forehead */}
        {POM_COLORS.map((col, i) => {
          const x = (i - 2) * 0.2;
          const y = 0.7 - Math.abs(i - 2) * 0.09;
          return (
            <mesh key={col} position={[x, y, surfaceZ(x, y) - 0.02]}>
              <sphereGeometry args={[0.06, 14, 10]} />
              <meshStandardMaterial color={col} roughness={0.95} emissive={col} emissiveIntensity={0.3} />
            </mesh>
          );
        })}

        <Eye side={-1} lidRef={(g) => (lids.current[0] = g)} irisRef={(g) => (irises.current[0] = g)} />
        <Eye side={1} lidRef={(g) => (lids.current[1] = g)} irisRef={(g) => (irises.current[1] = g)} />
        <Ear side={-1} earRef={(g) => (ears.current[0] = g)} />
        <Ear side={1} earRef={(g) => (ears.current[1] = g)} />

        {/* cheeks + snout + nose */}
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.44, -0.04, 0.56]}>
            <sphereGeometry args={[0.24, 20, 14]} />
            <meshStandardMaterial color={GOLD} roughness={0.45} metalness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, -0.02, 0.72]} scale={[0.62, 0.3, 0.36]}>
          <sphereGeometry args={[1, 28, 18]} />
          <meshStandardMaterial color={GOLD_BRIGHT} roughness={0.4} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.07, 1.05]}>
          <sphereGeometry args={[0.11, 18, 12]} />
          <meshStandardMaterial color="#E2364B" roughness={0.35} />
        </mesh>
        {/* mouth cavity + upper teeth */}
        <mesh position={[0, -0.24, 0.5]} scale={[0.5, 0.14, 0.4]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#4a0610" roughness={0.9} />
        </mesh>
        <Teeth y={-0.3} z0={0.86} dir={-1} />

        {/* hinged lower jaw */}
        <group ref={jaw} position={[0, -0.24, 0.05]}>
          <mesh position={[0, -0.1, 0.46]} scale={[0.6, 0.17, 0.5]}>
            <sphereGeometry args={[1, 28, 16]} />
            <meshStandardMaterial color={RED} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.01, 0.55]} scale={[0.26, 0.05, 0.28]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color="#ff6f8a" roughness={0.6} />
          </mesh>
          <Teeth y={0.0} z0={0.86} dir={1} />
          <Fur strands={strands.beard} swayRef={sway} animate={animate} length={0.32} />
        </group>

        <Fur strands={strands.mane} swayRef={sway} animate={animate} />
        <Fur strands={strands.brows} swayRef={sway} animate={animate} length={0.2} radius={0.028} />
      </group>

      {/* ── Body (cloth) ── */}
      <mesh ref={bodyMesh} geometry={bodyGeo} frustumCulled={false}>
        <meshStandardMaterial map={bodyTex} roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
      <group ref={tail}>
        <Fur strands={strands.tail} swayRef={sway} animate={animate} length={0.34} radius={0.04} />
      </group>

      {/* ── Dancers' legs in furry trousers ── */}
      {[-1, 1].map((sd, i) => (
        <group key={`f${sd}`} ref={(g) => (frontLegs.current[i] = g)} position={[sd * 0.24, -0.45, 0.12]}>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.11, 0.09, 0.4, 14]} />
            <meshStandardMaterial color={GOLD_BRIGHT} roughness={0.95} />
          </mesh>
          <mesh position={[0, -0.44, 0.05]} scale={[1, 0.55, 1.5]}>
            <sphereGeometry args={[0.1, 14, 10]} />
            <meshStandardMaterial color={INK} roughness={0.5} />
          </mesh>
        </group>
      ))}
      {[0, 1].map((i) => (
        <group key={`h${i}`} ref={(g) => (hindLegs.current[i] = g)}>
          {/* trousers scaled to the hip height every frame */}
          <mesh ref={(m) => (hindPants.current[i] = m)} geometry={hindPantsGeo}>
            <meshStandardMaterial color={GOLD_BRIGHT} roughness={0.95} />
          </mesh>
          <mesh ref={(m) => (hindShoes.current[i] = m)} scale={[1, 0.55, 1.5]}>
            <sphereGeometry args={[0.1, 14, 10]} />
            <meshStandardMaterial color={INK} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ─── Scene ────────────────────────────────────────────────────────────────────
function Stage({
  mood,
  isDark,
  animate,
  lite,
  onPounce,
}: {
  mood: LionMood;
  isDark: boolean;
  animate: boolean;
  lite: boolean;
  onPounce?: () => void;
}) {
  const { size, camera, clock } = useThree();
  const pounceRef = useRef(-10); // clock time of the last pounce

  // Fit lion + body (≈4.4 wide × 3.4 tall) in any aspect ratio
  const fitZ = useMemo(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const tan = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
    const aspect = size.width / Math.max(size.height, 1);
    return Math.max(3.6 / (2 * tan), 4.6 / (2 * tan * aspect));
  }, [size, camera]);

  useFrame((state) => {
    const cam = state.camera;
    const target = new THREE.Vector3(-0.35, 0.05, -0.2);
    if (!animate) {
      cam.position.set(0.9, 0.7, fitZ);
      cam.lookAt(target);
      return;
    }
    cam.position.x += (0.9 + state.pointer.x * 0.35 - cam.position.x) * 0.04;
    cam.position.y += (0.7 + state.pointer.y * 0.2 - cam.position.y) * 0.04;
    cam.position.z += (fitZ - cam.position.z) * 0.08;
    cam.lookAt(target);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return; // ignore the click that ends a drag-rotate
    e.stopPropagation();
    if (!animate) return;
    const t = clock.elapsedTime;
    if (t - pounceRef.current < 1.2) return; // let the current pounce finish
    pounceRef.current = t;
    onPounce?.();
  };

  return (
    <PresentationControls global={false} cursor snap={false} speed={1.4} polar={[-0.05, 0.12]} azimuth={[-1.2, 1.2]}>
      <group position={[0.55, 0, 0.15]} rotation={[0, 0.2, 0]} onClick={handleClick}>
        <Lion mood={mood} animate={animate} lite={lite} pounceRef={pounceRef} />
      </group>
      <ContactShadows
        position={[0, GROUND_Y, 0]}
        opacity={isDark ? 0.65 : 0.4}
        scale={7}
        blur={2.4}
        far={3}
        resolution={lite ? 256 : 512}
        frames={animate ? Infinity : 1}
      />
    </PresentationControls>
  );
}

interface LionDanceSceneProps {
  isDark: boolean;
  mood: LionMood;
  /** Fired when the lion pounces (click / tap) — hook for page effects (fireworks, lì xì). */
  onPounce?: () => void;
}

export default function LionDanceScene({ isDark, mood, onPounce }: LionDanceSceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [degraded, setDegraded] = useState(false);
  const [env] = useState(() => ({
    reduce: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    lite: window.innerWidth < 768,
  }));

  // Stop rendering while the hero is scrolled out of view
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const animate = !env.reduce;
  const bloom = !env.lite && !degraded;

  // Bloom drops canvas alpha → paint the Tết page background and feather the edges.
  const bg = isDark ? "#120A0B" : "#FFF8EE";
  const feather = "radial-gradient(ellipse 50% 50% at 50% 50%, #000 62%, transparent 100%)";

  return (
    <div ref={wrapRef} className="absolute inset-0" style={{ maskImage: feather, WebkitMaskImage: feather }}>
      <Canvas
        frameloop={visible && animate ? "always" : "demand"}
        dpr={degraded ? 1 : [1, env.lite ? 1.5 : 1.75]}
        camera={{ position: [0.9, 0.7, 7.6], fov: 34 }}
        gl={{ antialias: !bloom, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = isDark ? 1.1 : 1.2;
        }}
        style={{ background: "transparent" }}
      >
        {bloom && <color attach="background" args={[bg]} />}
        <PerformanceMonitor onDecline={() => setDegraded(true)} />

        <ambientLight intensity={isDark ? 0.3 : 0.6} />
        <hemisphereLight args={["#ffe2b8", "#3a0a10", isDark ? 0.6 : 0.9]} />
        <directionalLight position={[2.5, 4, 5]} intensity={isDark ? 1.4 : 1.8} color="#fff1dc" />
        {/* warm rim from behind so the silhouette separates from the dark page */}
        <directionalLight position={[-4, 2.5, -4]} intensity={isDark ? 1.6 : 0.8} color="#ff9a5a" />

        {/* Local light rig for the mirror / gold reflections — no HDR download */}
        <Environment resolution={64} frames={1}>
          <Lightformer form="ring" intensity={2.2} color="#ffd9a0" position={[0, 3, 4]} scale={3} />
          <Lightformer form="rect" intensity={1.6} color="#ff5a4a" position={[-4, 1, 2]} scale={[2, 4, 1]} />
          <Lightformer form="rect" intensity={1.2} color="#ffe7a8" position={[4, 0, 2]} scale={[2, 3, 1]} />
        </Environment>

        <Stage mood={mood} isDark={isDark} animate={animate} lite={env.lite} onPounce={onPounce} />

        {bloom && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={isDark ? 1.1 : 0.6} radius={0.7} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
