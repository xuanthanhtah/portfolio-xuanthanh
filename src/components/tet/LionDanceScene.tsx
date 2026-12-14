"use client";

/**
 * LionDanceScene — procedural 3D múa lân for the hero (tet template).
 *
 * Built entirely in code (no model / HDR downloads):
 * - lion/LionHead: sculpted lacquer skull with a crown of gold-edged flames, curved
 *   horn, demon-warding mirror, fangs, burning amber eyes and a glaring brow
 * - lion/Fur: combed instanced hair (mane, brows, beard, collars, tail), swayed on the GPU
 * - Body: scaled cloth tube rebuilt each frame around a travelling-wave spline, with
 *   fur collars and a ridge of flame fins riding on it
 * - lion/Backdrop: plum-blossom poles (mai hoa thung), Đông Sơn drum face, embers
 *
 * Behaviour:
 * - Idle: hops on the beat, chatters its jaw, blinks, ears flap, periodic head shakes
 * - Head + eyes follow the cursor anywhere over the page (window pointer)
 * - Click / tap: pounce (leap, jaw snaps, sparks, shake) → onPounce() for page effects
 * - Drag to rotate (PresentationControls)
 * - mood: dance / hype / chill changes tempo, energy and how sleepy the eyes are
 *
 * Perf: seeded geometry built once, frameloop pauses off-screen,
 * PerformanceMonitor drops DPR + Bloom on weak GPUs, lighter mobile build,
 * reduced motion → static pose.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { PresentationControls, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";

import type { LionMood } from "./lion-moods";
import { DrumDisc, Embers, Pole } from "./lion/Backdrop";
import { Flames, type FlamePlate } from "./lion/Flames";
import { Fur } from "./lion/Fur";
import { LionHead, REST_POSE, type HeadPose } from "./lion/LionHead";
import { GOLD, GOLD_BRIGHT, IVORY, RED } from "./lion/shared";
import { collarStrands, tailStrands } from "./lion/strands";
import { bodyTexture } from "./lion/textures";

const HEAD_POS = new THREE.Vector3(0, 0.42, 0.4);
/** Top of the front / hind poles. */
const FRONT_TOP = -0.98;
const HIND_TOP = -1.2;

const MOODS: Record<LionMood, { bpm: number; energy: number; lid: number; shakeEvery: number; fury: number }> = {
  dance: { bpm: 112, energy: 1, lid: -0.4, shakeEvery: 4.2, fury: 0.5 },
  hype: { bpm: 150, energy: 1.65, lid: -0.62, shakeEvery: 2, fury: 1 },
  chill: { bpm: 70, energy: 0.45, lid: 0.3, shakeEvery: 9, fury: 0.1 },
};

// ─── Lion ─────────────────────────────────────────────────────────────────────
const BODY_DIR = new THREE.Vector3(-0.8, 0, -0.6).normalize();
const BODY_SIDE = new THREE.Vector3(-BODY_DIR.z, 0, BODY_DIR.x); // horizontal perpendicular
const BODY_START = new THREE.Vector3(0, 0.34, 0);
const BODY_LEN = 2.6;
const HIND_U = 0.72;
/** Where the fur collars and the flame fins ride on the body. */
const COLLARS = [0.3, 0.52, 0.74, 0.96];
const FINS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const FIN_PLATE: FlamePlate[] = [{ p: [0, 0, 0], roll: 0, s: 0.62 }];
const FRONT_X = 0.36;
const FRONT_Z = 0.22;
const FRONT_HIP = -0.22;
const FRONT_LEG = FRONT_HIP - FRONT_TOP - 0.1;
const UP = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

function bodyRadius(u: number) {
  return THREE.MathUtils.lerp(0.66, 0.34, u ** 1.1);
}

/** Centre-line of the cloth body at u ∈ [0, 1] (head → tail). */
function bodyPoint(u: number, wave: number, energy: number, out: THREE.Vector3) {
  out.copy(BODY_START).addScaledVector(BODY_DIR, BODY_LEN * u);
  out.y += Math.sin(u * Math.PI) * 0.2 - u * 0.36; // arched back falling away from the raised head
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
  const tail = useRef<THREE.Group>(null);
  const collars = useRef<(THREE.Group | null)[]>([]);
  const fins = useRef<(THREE.Group | null)[]>([]);
  const pose = useRef<HeadPose>({ ...REST_POSE });
  const frontLegs = useRef<(THREE.Group | null)[]>([]);
  const hindLegs = useRef<(THREE.Group | null)[]>([]);
  const hindPants = useRef<(THREE.Mesh | null)[]>([]);
  const hindPaws = useRef<(THREE.Group | null)[]>([]);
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

  const bodyTex = useMemo(() => bodyTexture(), []);
  // Puffy trousers, unit height with the top at y = 0: scale.y = leg length hangs them from the hip
  const pantsGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0.09, -1], [0.15, -0.86], [0.19, -0.62], [0.2, -0.35], [0.17, -0.1], [0.12, 0]].map(([x, y]) => new THREE.Vector2(x, y)),
        24
      ),
    []
  );
  const strands = useMemo(
    () => ({
      tail: tailStrands(lite),
      collars: COLLARS.map((u, i) => collarStrands(bodyRadius(u) * 0.98, lite ? 50 : 110, 80 + i)),
      cuff: collarStrands(0.11, lite ? 24 : 44, 91, 0.9, [IVORY, IVORY, GOLD_BRIGHT]),
    }),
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
      basis: new THREE.Matrix4(),
    }),
    []
  );

  // Mutated through the mesh ref (not the memo) so React treats render output as immutable
  const writeBody = (wave: number, energy: number) => {
    const geo = bodyMesh.current?.geometry;
    if (!geo) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const { c, c2, t, side, up, basis } = tmp;
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1);
      bodyPoint(u, wave, energy, c);
      bodyPoint(Math.min(u + 0.01, 1.01), wave, energy, c2);
      t.subVectors(c2, c).normalize();
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t);
      const breathe = 1 + Math.sin(u * 6 - wave) * 0.035 * energy;
      const rx = bodyRadius(u) * breathe;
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

    // Collars and fins ride the spline
    COLLARS.forEach((u, i) => {
      const g = collars.current[i];
      if (!g) return;
      bodyPoint(u, wave, energy, c);
      bodyPoint(u + 0.01, wave, energy, c2);
      g.position.copy(c);
      g.quaternion.setFromUnitVectors(Z_AXIS, c2.sub(c).normalize());
    });
    FINS.forEach((u, i) => {
      const g = fins.current[i];
      if (!g) return;
      bodyPoint(u, wave, energy, c);
      bodyPoint(u + 0.01, wave, energy, c2);
      t.subVectors(c2, c).normalize();
      side.crossVectors(t, UP).normalize();
      up.crossVectors(side, t);
      // plate lies in the spine plane: x → tail, y → up
      g.position.copy(c).addScaledVector(up, bodyRadius(u) - 0.04);
      g.quaternion.setFromRotationMatrix(basis.makeBasis(t, up, side.crossVectors(t, up)));
    });

    // Hind legs hang from the body
    bodyPoint(HIND_U, wave, energy, c);
    const hipY = c.y - 0.16;
    const len = Math.max(hipY - HIND_TOP - 0.1, 0.2);
    for (let k = 0; k < 2; k++) {
      const leg = hindLegs.current[k];
      if (!leg) continue;
      const sd = k === 0 ? -1 : 1;
      leg.position.set(c.x + BODY_SIDE.x * 0.27 * sd, hipY, c.z + BODY_SIDE.z * 0.27 * sd);
      hindPants.current[k]?.scale.set(1, len, 1);
      hindPaws.current[k]?.position.set(0, -len, 0);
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
      head.current.rotation.x = -0.06 + st.pitch + Math.sin(beatPhase * 2) * 0.05 * e - leap * 0.35;
      head.current.rotation.z = Math.sin(t * 17 + 0.6) * 0.14 * shake + Math.sin(beatPhase) * 0.04 * e;
    }

    // Jaw: chatter on the beat, gape + snap on pounce
    let jawOpen = 0.2 + Math.max(0, Math.sin(beatPhase * 2)) * 0.16 * e;
    if (pouncing) {
      jawOpen = pt < 0.45 ? Math.sin((pt / 0.45) * (Math.PI / 2)) * 0.75 : pt < 0.55 ? 0.75 * (1 - (pt - 0.45) / 0.1) : 0.1;
    }

    // Expression: lids (mood + blink, wide open while pouncing), irises track the cursor
    const p = pose.current;
    p.jaw = jawOpen;
    p.lid = THREE.MathUtils.lerp(pouncing ? -0.9 : st.lid, Math.PI / 2, blink);
    p.eyeX = THREE.MathUtils.clamp(px * 0.35, -0.45, 0.45);
    p.eyeY = THREE.MathUtils.clamp(-py * 0.3, -0.4, 0.4);
    p.fury += ((pouncing ? 1.6 : m.fury) - p.fury) * Math.min(dt * 5, 1);
    p.shake = shake;
    p.energy = e;

    // Front legs step on the beat (left/right alternate)
    frontLegs.current.forEach((g, i) => {
      if (!g) return;
      const lift = Math.max(0, Math.sin(beatPhase + i * Math.PI)) * e;
      g.rotation.x = -lift * 0.3 - leap * 0.7;
      g.position.y = FRONT_HIP + lift * 0.1;
    });
    hindLegs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(beatPhase + 0.8 + i * Math.PI) * 0.18 * e;
    });

    sway.current = 0.1 + e * 0.07 + shake * 0.3 + leap * 0.25;
    writeBody(st.wave, e);
  });

  return (
    <group ref={root}>
      <group ref={head} position={HEAD_POS}>
        <LionHead poseRef={pose} swayRef={sway} lite={lite} />
      </group>

      {/* ── Body (cloth) ── */}
      <mesh ref={bodyMesh} geometry={bodyGeo} frustumCulled={false}>
        <meshStandardMaterial map={bodyTex} roughness={0.42} metalness={0.2} side={THREE.DoubleSide} />
      </mesh>
      {COLLARS.map((u, i) => (
        <group key={u} ref={(g) => void (collars.current[i] = g)}>
          <Fur strands={strands.collars[i]} swayRef={sway} length={0.24} radius={0.022} bend={0.5} flow={[0, -0.6, 1]} />
        </group>
      ))}
      {FINS.map((u, i) => (
        <group key={u} ref={(g) => void (fins.current[i] = g)} scale={1.05 - u * 0.45}>
          <Flames plates={FIN_PLATE} />
        </group>
      ))}
      <group ref={tail}>
        <Fur strands={strands.tail} swayRef={sway} length={0.5} radius={0.026} bend={0.5} flow={[0, 1, 0.1]} />
      </group>

      {/* ── Legs ── */}
      {[-1, 1].map((sd, i) => (
        <group key={`f${sd}`} ref={(g) => void (frontLegs.current[i] = g)} position={[sd * FRONT_X, FRONT_HIP, FRONT_Z]}>
          <mesh geometry={pantsGeo} scale={[1, FRONT_LEG, 1]}>
            <meshStandardMaterial map={bodyTex} roughness={0.45} metalness={0.2} />
          </mesh>
          <Paw y={-FRONT_LEG} cuff={strands.cuff} sway={sway} />
        </group>
      ))}
      {[0, 1].map((i) => (
        <group key={`h${i}`} ref={(g) => void (hindLegs.current[i] = g)}>
          {/* trousers scaled to the hip height every frame */}
          <mesh ref={(m) => void (hindPants.current[i] = m)} geometry={pantsGeo}>
            <meshStandardMaterial map={bodyTex} roughness={0.45} metalness={0.2} />
          </mesh>
          <group ref={(g) => void (hindPaws.current[i] = g)}>
            <Paw y={0} cuff={strands.cuff} sway={sway} />
          </group>
        </group>
      ))}
    </group>
  );
}

/** Clawed paw with a fur cuff; `y` is the ankle. */
function Paw({ y, cuff, sway }: { y: number; cuff: Parameters<typeof Fur>[0]["strands"]; sway: MutableRefObject<number> }) {
  return (
    <group position={[0, y, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <Fur strands={cuff} swayRef={sway} length={0.16} radius={0.018} bend={0.5} flow={[0, 0, 1]} />
      </group>
      <mesh position={[0, -0.03, 0.05]} scale={[1, 0.6, 1.3]}>
        <sphereGeometry args={[0.13, 20, 14]} />
        <meshStandardMaterial color={RED} roughness={0.3} metalness={0.15} />
      </mesh>
      {[-1, 0, 1].map((k) => (
        <group key={k} position={[k * 0.075, -0.045, 0.19 - Math.abs(k) * 0.025]}>
          <mesh>
            <sphereGeometry args={[0.048, 14, 10]} />
            <meshStandardMaterial color={RED} roughness={0.3} metalness={0.15} />
          </mesh>
          <mesh position={[0, -0.005, 0.06]} rotation={[Math.PI / 2 + 0.35, 0, 0]}>
            <coneGeometry args={[0.022, 0.09, 10]} />
            <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ─── Scene ────────────────────────────────────────────────────────────────────
// Low camera looking slightly up: the lion towers over the viewer
const CAM_X = 0.5;
const CAM_Y = -0.15;
const LOOK_AT = new THREE.Vector3(-0.05, 0.2, 0);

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

  const poles = useMemo(() => {
    const hip = bodyPoint(HIND_U, 0, 0, new THREE.Vector3());
    return [-1, 1].flatMap((sd) => [
      { x: sd * FRONT_X, z: FRONT_Z + 0.05, top: FRONT_TOP },
      { x: hip.x + BODY_SIDE.x * 0.27 * sd, z: hip.z + BODY_SIDE.z * 0.27 * sd, top: HIND_TOP },
    ]);
  }, []);

  // Fit the lion (crown to poles ≈ 3.9 tall, 4.2 wide) in any aspect ratio
  const fitZ = useMemo(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const tan = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
    const aspect = size.width / Math.max(size.height, 1);
    return Math.max(4.3 / (2 * tan), 4.7 / (2 * tan * aspect));
  }, [size, camera]);

  useFrame((state) => {
    const cam = state.camera;
    const target = LOOK_AT;
    if (!animate) {
      cam.position.set(CAM_X, CAM_Y, fitZ);
      cam.lookAt(target);
      return;
    }
    cam.position.x += (CAM_X + state.pointer.x * 0.35 - cam.position.x) * 0.04;
    cam.position.y += (CAM_Y + state.pointer.y * 0.2 - cam.position.y) * 0.04;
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
    <>
      <DrumDisc isDark={isDark} animate={animate} />
      <PresentationControls global={false} cursor snap={false} speed={1.4} polar={[-0.05, 0.12]} azimuth={[-1.2, 1.2]}>
        <group position={[0.3, 0, 0]} rotation={[0, 0.12, 0]}>
          <group onClick={handleClick}>
            <Lion mood={mood} animate={animate} lite={lite} pounceRef={pounceRef} />
          </group>
          {poles.map((p, i) => (
            <Pole key={i} {...p} />
          ))}
          {animate && <Embers count={lite ? 70 : 180} burstRef={pounceRef} isDark={isDark} />}
        </group>
      </PresentationControls>
      {animate && <Embers count={lite ? 30 : 70} isDark={isDark} />}
    </>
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
  const bg = isDark ? "#1D090F" : "#FFF8EE";
  const feather =
    "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 84%, transparent)";

  return (
    <div ref={wrapRef} className="absolute inset-0 lg:-top-20 lg:-bottom-6 lg:-left-24 lg:-right-10"
      style={{ maskImage: feather, WebkitMaskImage: feather, maskComposite: "intersect" }}
    >
      <Canvas
        frameloop={visible && animate ? "always" : "demand"}
        dpr={degraded ? 1 : [1, env.lite ? 1.5 : 1.75]}
        camera={{ position: [CAM_X, CAM_Y, 7.6], fov: 34 }}
        gl={{ antialias: !bloom, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = isDark ? 1.1 : 1.2;
        }}
        style={{ background: "transparent" }}
      >
        {bloom && <color attach="background" args={[bg]} />}
        <PerformanceMonitor onDecline={() => setDegraded(true)} />

        <ambientLight intensity={isDark ? 0.25 : 0.6} />
        <hemisphereLight args={["#ffe2b8", "#4a0a12", isDark ? 0.7 : 1]} />
        <directionalLight position={[2.5, 4, 5]} intensity={isDark ? 2 : 2.2} color="#fff1dc" />
        {/* fire from below, warm rims from behind: the silhouette burns off the dark page */}
        <pointLight position={[0.6, -1.6, 2.6]} intensity={isDark ? 9 : 4} distance={7} color="#ff6a2a" />
        <directionalLight position={[-4, 2.5, -4]} intensity={isDark ? 3 : 1} color="#ff7a3a" />
        <directionalLight position={[4, 3, -3]} intensity={isDark ? 2.4 : 0.8} color="#ffc46a" />

        {/* Local light rig for the mirror / gold reflections — no HDR download */}
        <Environment resolution={128} frames={1}>
          <Lightformer form="ring" intensity={2.6} color="#ffe0b0" position={[0, 3, 4]} scale={3} />
          <Lightformer form="rect" intensity={2} color="#ff5a4a" position={[-4, 1, 2]} scale={[2, 4, 1]} />
          <Lightformer form="rect" intensity={1.8} color="#ffe7a8" position={[4, 0, 2]} scale={[2, 3, 1]} />
          <Lightformer form="rect" intensity={1.2} color="#ff9a4a" position={[0, -3, 3]} scale={[5, 1, 1]} />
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
