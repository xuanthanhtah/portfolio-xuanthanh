"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  EMBER,
  GOLD,
  GOLD_BRIGHT,
  INK,
  IVORY,
  JADE,
  RED,
  RED_DEEP,
  curveOf,
  mirroredCurve,
  skullGeometry,
  surfaceZ,
  taperedTube,
} from "./shared";
import { headTexture } from "./textures";
import { Fur } from "./Fur";
import { Flames, type FlamePlate } from "./Flames";
import { browStrands, cheekStrands, maneStrands, trimStrands } from "./strands";

/** Expression, written by the body's animation loop and applied here every frame. */
export interface HeadPose {
  jaw: number;
  lid: number;
  eyeX: number;
  eyeY: number;
  /** 0 → 1: how hard the eyes burn. */
  fury: number;
  shake: number;
  energy: number;
}

export const REST_POSE: HeadPose = { jaw: 0.3, lid: -0.4, eyeX: 0, eyeY: 0, fury: 0.5, shake: 0, energy: 0.6 };

const UPPER_LIP = mirroredCurve([
  [0.74, -0.2, 0.3],
  [0.63, -0.25, 0.7],
  [0.32, -0.15, 1.05],
  [0, -0.07, 1.17],
]);
const LOWER_LIP = mirroredCurve([
  [0.62, 0, 0.22],
  [0.5, -0.02, 0.62],
  [0.25, -0.05, 0.9],
  [0, -0.03, 0.98],
]);

const CROWN: FlamePlate[] = Array.from({ length: 15 }, (_, i) => {
  const a = THREE.MathUtils.degToRad(-18 + (i / 14) * 216);
  const big = i % 2 === 1;
  return {
    p: [Math.cos(a) * 0.86, 0.14 + Math.sin(a) * 0.76, big ? -0.3 : -0.22],
    roll: a - Math.PI / 2,
    lean: 0.18,
    s: (big ? 1.22 : 1) * (0.86 + 0.2 * Math.max(Math.sin(a), 0)),
    flip: i > 7,
  };
});
const EAR_FLAME: FlamePlate[] = [{ p: [0, 0, 0], roll: 0, s: 0.62 }];
const MIRROR_FLAMES: FlamePlate[] = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  return { p: [-Math.sin(a) * 0.13, Math.cos(a) * 0.13, -0.03], roll: a, s: i === 0 ? 0.3 : 0.2 };
});

function Gold({ roughness = 0.24 }: { roughness?: number }) {
  return <meshStandardMaterial color={GOLD} metalness={0.85} roughness={roughness} />;
}

function Teeth({ curve, dir, fangAt, fang, y }: { curve: THREE.Curve<THREE.Vector3>; dir: 1 | -1; fangAt: number; fang: number; y: number }) {
  const teeth = useMemo(() => {
    const out: { p: THREE.Vector3; h: number; r: number }[] = [];
    for (let i = 0; i < 15; i++) {
      const p = curve.getPointAt(0.2 + (i / 14) * 0.6);
      const isFang = Math.abs(i - 7) === fangAt;
      const h = isFang ? fang : 0.1;
      out.push({ p: new THREE.Vector3(p.x * 0.94, p.y + y + (dir * h) / 2, p.z - 0.05), h, r: isFang ? 0.052 : 0.034 });
    }
    return out;
  }, [curve, dir, fangAt, fang, y]);
  return (
    <>
      {teeth.map(({ p, h, r }, i) => (
        <mesh key={i} position={p} rotation={[dir > 0 ? 0 : Math.PI, 0, 0]}>
          <coneGeometry args={[r, h, 10]} />
          <meshStandardMaterial color="#FFF8E7" roughness={0.18} />
        </mesh>
      ))}
    </>
  );
}

export function LionHead({
  poseRef,
  swayRef,
  lite,
}: {
  poseRef: MutableRefObject<HeadPose>;
  swayRef: MutableRefObject<number>;
  lite: boolean;
}) {
  const jaw = useRef<THREE.Group>(null);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const irises = useRef<(THREE.Group | null)[]>([]);
  const glows = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const stems = useRef<(THREE.Group | null)[]>([]);

  const art = useMemo(
    () => ({
      map: headTexture(),
      skull: skullGeometry(lite),
      horn: taperedTube(
        curveOf([
          [0, 0, 0],
          [0, 0.26, 0.1],
          [0, 0.52, 0.04],
          [0, 0.72, -0.16],
        ]),
        28,
        0.14,
        0.012
      ),
      stem: taperedTube(
        curveOf([
          [0, 0, 0],
          [0, 0.2, 0.04],
          [0, 0.36, 0.16],
        ]),
        12,
        0.014,
        0.009,
        6
      ),
      upperLip: new THREE.TubeGeometry(UPPER_LIP, 60, 0.055, 12),
      lowerLip: new THREE.TubeGeometry(LOWER_LIP, 50, 0.048, 12),
    }),
    [lite]
  );

  const fur = useMemo(() => {
    const n = lite ? 0.45 : 1;
    return {
      mane: maneStrands(lite),
      brows: browStrands(lite),
      cheeks: cheekStrands(lite),
      upper: trimStrands(UPPER_LIP, Math.round(150 * n), 61, (x) => [x * 1.1, 0.75, 0.8], () => 0.9, [IVORY, IVORY, GOLD_BRIGHT], -0.04),
      beard: trimStrands(
        LOWER_LIP,
        Math.round(230 * n),
        37,
        (x) => [x * 0.5, -1, 0.42],
        (x) => 1.25 - Math.abs(x) * 0.8,
        [IVORY, IVORY, IVORY, GOLD_BRIGHT, "#FF8A2B"],
        0.05
      ),
    };
  }, [lite]);

  useFrame(({ clock }) => {
    const p = poseRef.current;
    const t = clock.elapsedTime;
    if (jaw.current) jaw.current.rotation.x = p.jaw;
    lids.current.forEach((l) => l && (l.rotation.x = p.lid));
    irises.current.forEach((g) => g?.rotation.set(p.eyeY, p.eyeX, 0));
    glows.current.forEach((m) => m && (m.emissiveIntensity = 0.35 + p.fury * 0.9 + Math.sin(t * 3) * 0.15));
    ears.current.forEach((g, i) => {
      if (g) g.rotation.x = Math.sin(t * 6 + i * 1.3) * 0.1 * p.energy + Math.sin(t * 20) * 0.3 * p.shake;
    });
    stems.current.forEach((g, i) => {
      if (!g) return;
      const a = 0.12 * p.energy + 0.4 * p.shake;
      g.rotation.x = Math.sin(t * 8 + i * 1.9) * a;
      g.rotation.z = Math.cos(t * 6.5 + i * 2.3) * a;
    });
  });

  return (
    <>
      <mesh geometry={art.skull}>
        <meshStandardMaterial map={art.map} roughness={0.3} metalness={0.12} />
      </mesh>

      <Flames plates={CROWN} />

      {/* ── Horn ── */}
      <group position={[0, 0.76, 0.36]} rotation={[0.12, 0, 0]}>
        <mesh geometry={art.horn}>
          <Gold />
        </mesh>
        {[0.05, 0.14, 0.23].map((y, i) => (
          <mesh key={y} position={[0, y, 0.02 + i * 0.03]} rotation={[Math.PI / 2 + 0.3, 0, 0]}>
            <torusGeometry args={[0.135 - i * 0.02, 0.022, 10, 28]} />
            <meshStandardMaterial color={RED} roughness={0.25} metalness={0.2} />
          </mesh>
        ))}
      </group>

      {/* ── Demon-warding mirror (gương chiếu yêu) in a ring of flames ── */}
      <group position={[0, 0.6, surfaceZ(0, 0.6) + 0.03]} rotation={[-0.62, 0, 0]}>
        <Flames plates={MIRROR_FLAMES} />
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]}>
          <cylinderGeometry args={[0.13, 0.13, 0.04, 40]} />
          <meshStandardMaterial color="#fff4d6" metalness={1} roughness={0.05} emissive="#ffcf6b" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <torusGeometry args={[0.135, 0.022, 10, 40]} />
          <Gold />
        </mesh>
      </group>

      {/* ── Pom-poms on springs ── */}
      {[-0.56, -0.3, 0.3, 0.56].map((x, i) => {
        const y = 0.78 - Math.abs(x) * 0.35;
        const color = i % 3 === 0 ? JADE : RED;
        return (
          <group key={x} ref={(g) => void (stems.current[i] = g)} position={[x, y, surfaceZ(x, y) - 0.06]}>
            <group rotation={[0, 0, -x * 0.9]}>
              <mesh geometry={art.stem}>
                <Gold />
              </mesh>
              <mesh position={[0, 0.38, 0.17]}>
                <icosahedronGeometry args={[0.075, 2]} />
                <meshStandardMaterial color={color} roughness={0.85} emissive={color} emissiveIntensity={0.45} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* ── Eyes ── */}
      {[-1, 1].map((side, i) => {
        const x = 0.37;
        const y = 0.2;
        return (
          <group key={side} position={[side * x, y, surfaceZ(x, y) + 0.02]} rotation={[0, side * 0.22, 0]}>
            <mesh>
              <sphereGeometry args={[0.2, 32, 24]} />
              <meshStandardMaterial color="#FFF6DF" roughness={0.12} />
            </mesh>
            <group ref={(g) => void (irises.current[i] = g)}>
              <mesh position={[0, 0, 0.115]} scale={[1, 1, 0.75]}>
                <sphereGeometry args={[0.135, 28, 20]} />
                <meshStandardMaterial
                  ref={(m) => void (glows.current[i] = m)}
                  color="#E87400"
                  emissive="#FF4A00"
                  emissiveIntensity={1.6}
                  roughness={0.15}
                />
              </mesh>
              <mesh position={[0, 0, 0.175]} scale={[0.75, 1.15, 0.65]}>
                <sphereGeometry args={[0.075, 20, 14]} />
                <meshStandardMaterial color={INK} roughness={0.08} />
              </mesh>
              <mesh position={[0.05, 0.065, 0.215]}>
                <sphereGeometry args={[0.022, 10, 8]} />
                <meshBasicMaterial color="#fff" toneMapped={false} />
              </mesh>
            </group>
            {/* gold socket */}
            <mesh position={[0, 0, 0.03]}>
              <torusGeometry args={[0.215, 0.03, 12, 44]} />
              <Gold />
            </mesh>
            {/* lid tilted down toward the nose = the glare */}
            <group rotation={[0, 0, side * 0.42]}>
              <group ref={(g) => void (lids.current[i] = g)}>
                <mesh>
                  <sphereGeometry args={[0.222, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color={RED_DEEP} roughness={0.35} metalness={0.2} side={THREE.DoubleSide} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.222, 0.02, 8, 40]} />
                  <Gold />
                </mesh>
              </group>
            </group>
          </group>
        );
      })}

      {/* ── Ears ── */}
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * 0.74, 0.5, 0.14]} rotation={[0.1, side * 0.3, side * -0.95]}>
          <group ref={(g) => void (ears.current[i] = g)}>
            <Flames plates={EAR_FLAME} />
          </group>
        </group>
      ))}

      {/* ── Muzzle ── */}
      <mesh position={[0, -0.06, 0.62]} scale={[0.64, 0.24, 0.52]}>
        <sphereGeometry args={[1, 40, 26]} />
        <meshStandardMaterial color={RED} roughness={0.28} metalness={0.12} />
      </mesh>
      {/* snarl wrinkles over the bridge */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.02 + i * 0.035, 0.94 - i * 0.12]} rotation={[-0.5, 0, 0]} scale={[1, 0.55, 1]}>
          <torusGeometry args={[0.2 - i * 0.02, 0.026, 10, 30, Math.PI]} />
          <Gold />
        </mesh>
      ))}
      {/* nose */}
      <mesh position={[0, 0.1, 1.1]} scale={[1.15, 0.72, 0.9]}>
        <sphereGeometry args={[0.12, 24, 16]} />
        <Gold roughness={0.18} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.15, 0.06, 1.07]} rotation={[0, 0, s * 0.45]} scale={[1.25, 0.85, 1]}>
            <sphereGeometry args={[0.09, 24, 16]} />
            <Gold roughness={0.18} />
          </mesh>
          <mesh position={[s * 0.16, 0.045, 1.145]} rotation={[0, 0, s * 0.45]} scale={[1.3, 0.75, 0.6]}>
            <sphereGeometry args={[0.045, 14, 10]} />
            <meshStandardMaterial color="#3a0309" emissive={EMBER} emissiveIntensity={0.5} roughness={0.8} />
          </mesh>
        </group>
      ))}
      <mesh geometry={art.upperLip}>
        <Gold />
      </mesh>
      <Fur strands={fur.upper} swayRef={swayRef} length={0.24} radius={0.017} bend={0.7} flow={[0, -1, 0.5]} />

      {/* ── Mouth ── */}
      <mesh position={[0, -0.28, 0.26]} scale={[0.62, 0.22, 0.56]}>
        <sphereGeometry args={[1, 24, 14]} />
        <meshStandardMaterial color="#3d040c" roughness={0.9} />
      </mesh>
      <Teeth curve={UPPER_LIP} dir={-1} fangAt={4} fang={0.3} y={-0.03} />

      {/* ── Hinged lower jaw ── */}
      <group ref={jaw} position={[0, -0.28, 0.05]} rotation={[REST_POSE.jaw, 0, 0]}>
        <mesh position={[0, -0.12, 0.44]} scale={[0.56, 0.15, 0.52]}>
          <sphereGeometry args={[1, 32, 18]} />
          <meshStandardMaterial color={RED} roughness={0.3} metalness={0.12} />
        </mesh>
        <mesh position={[0, -0.02, 0.44]} scale={[0.46, 0.06, 0.46]}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshStandardMaterial color="#4a0610" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.03, 0.68]} rotation={[-0.12, 0, 0]} scale={[0.22, 0.05, 0.36]}>
          <sphereGeometry args={[1, 24, 14]} />
          <meshStandardMaterial color="#FF4D6A" roughness={0.35} />
        </mesh>
        <mesh geometry={art.lowerLip}>
          <Gold />
        </mesh>
        <Teeth curve={LOWER_LIP} dir={1} fangAt={5} fang={0.2} y={0.03} />
        <Fur strands={fur.beard} swayRef={swayRef} length={0.5} radius={0.02} bend={0.35} flow={[0, -0.4, 1]} />
      </group>

      <Fur strands={fur.mane} swayRef={swayRef} length={0.34} radius={0.022} bend={0.55} flow={[0, -0.75, -0.7]} />
      <Fur strands={fur.brows} swayRef={swayRef} length={0.3} radius={0.02} bend={0.5} flow={[0, 1, -0.5]} />
      <Fur strands={fur.cheeks} swayRef={swayRef} length={0.34} radius={0.02} bend={0.6} flow={[0, 0.4, -1]} />
    </>
  );
}
