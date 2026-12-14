"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GOLD, RED, mulberry32 } from "./shared";
import { drumTexture } from "./textures";

/** Slowly turning Đông Sơn drum face behind the lion. */
export function DrumDisc({ isDark, animate }: { isDark: boolean; animate: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const map = useMemo(() => drumTexture(isDark), [isDark]);
  useFrame((_, dt) => {
    if (animate && ref.current) ref.current.rotation.z += Math.min(dt, 0.05) * 0.06;
  });
  return (
    <mesh ref={ref} position={[-0.9, 0.35, -3.4]} rotation={[0, 0.06, 0]} renderOrder={-1}>
      <circleGeometry args={[2.55, 96]} />
      <meshBasicMaterial map={map} transparent opacity={isDark ? 0.8 : 0.9} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** Plum-blossom pole (mai hoa thung); `top` is where the paw lands. */
export function Pole({ x, z, top }: { x: number; z: number; top: number }) {
  const h = 1.6;
  return (
    <group position={[x, top, z]}>
      <mesh position={[0, -0.03, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.06, 36]} />
        <meshStandardMaterial color={RED} roughness={0.3} metalness={0.15} />
      </mesh>
      <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.25, 0.028, 10, 44]} />
        <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, -h / 2 - 0.06, 0]}>
        <cylinderGeometry args={[0.1, 0.11, h, 20]} />
        <meshStandardMaterial color={RED} roughness={0.35} metalness={0.15} />
      </mesh>
      {[0.16, 0.24, 0.62, 0.7].map((d) => (
        <mesh key={d} position={[0, -d, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.107, 0.016, 8, 28]} />
          <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

const EMBER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uBurst;
  uniform float uScale;
  attribute vec4 aSeed;
  varying float vAlpha;
  varying float vHeat;
  void main() {
    vec3 p;
    float grow = 1.0;
    #ifdef BURST
      // firecracker burst from the mouth: fast, then gravity wins
      grow = 2.2;
      float life = uBurst / (0.8 + aSeed.w * 0.7);
      p = position * (1.0 - exp(-uBurst * 3.2)) * 1.5;
      p.y -= uBurst * uBurst * 0.75;
      vAlpha = life >= 0.0 && life < 1.0 ? (1.0 - life) : 0.0;
    #else
      float life = fract(aSeed.w + uTime * (0.07 + aSeed.x * 0.09));
      p = position;
      p.y += life * 4.2;
      p.x += sin(uTime * 0.9 + aSeed.y * 40.0) * 0.22;
      p.z += cos(uTime * 0.7 + aSeed.z * 40.0) * 0.2;
      vAlpha = sin(life * 3.14159) * (0.65 + 0.35 * sin(uTime * 7.0 + aSeed.y * 60.0));
    #endif
    vHeat = aSeed.x;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = grow * (0.022 + aSeed.y * 0.035) * uScale / -mv.z;
  }
`;
const EMBER_FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vHeat;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.1, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.8, 0.32), vHeat) * 1.7, a);
  }
`;

/** Rising embers, or with `burstRef` a one-shot spark burst (value = clock time of the pounce). */
export function Embers({ count, burstRef, isDark }: { count: number; burstRef?: MutableRefObject<number>; isDark: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const burst = burstRef !== undefined;

  const { geometry, material } = useMemo(() => {
    const rand = mulberry32(burst ? 97 : 71);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      if (burst) {
        const a = rand() * Math.PI * 2;
        const r = 0.35 + rand() * 1.1;
        pos.set([Math.cos(a) * r, Math.sin(a) * r + 0.35, 0.3 + rand() * 0.9], i * 3);
      } else {
        pos.set([(rand() - 0.5) * 4.6, -2.1, (rand() - 0.5) * 3], i * 3);
      }
      seed.set([rand(), rand(), rand(), rand()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: EMBER_VERT,
      fragmentShader: EMBER_FRAG,
      uniforms: { uTime: { value: 0 }, uBurst: { value: -1 }, uScale: { value: 900 } },
      defines: burst ? { BURST: "" } : {},
      transparent: true,
      depthWrite: false,
      // additive light disappears on the cream page, so blend normally there
      blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    return { geometry: g, material: m };
  }, [count, burst, isDark]);

  useFrame(({ clock, size, viewport, camera }) => {
    const u = (ref.current?.material as THREE.ShaderMaterial | undefined)?.uniforms;
    if (!u) return;
    const fov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov);
    u.uTime.value = clock.elapsedTime;
    u.uScale.value = (size.height * viewport.dpr) / (2 * Math.tan(fov / 2));
    if (burstRef) u.uBurst.value = clock.elapsedTime - burstRef.current - 0.55; // when the jaw snaps
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}
