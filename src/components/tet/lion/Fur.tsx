"use client";

import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface Strand {
  p: [number, number, number];
  d: [number, number, number];
  s: number;
  c: string;
}

function updateFur(mesh: THREE.InstancedMesh | null, time: number, sway: number) {
  const u = (mesh?.material as THREE.Material | undefined)?.userData.uniforms;
  if (!u) return;
  u.uTime.value = time;
  u.uSway.value = sway;
}

/**
 * Instanced hair. Every strand is a thin tapered blade that curves toward `flow`
 * (so the coat looks combed, not spiky) and is shaded dark at the root. The sway
 * runs in the vertex shader: thousands of strands cost nothing on the CPU.
 */
export function Fur({
  strands,
  swayRef,
  length = 0.4,
  radius = 0.02,
  bend = 0.5,
  flow = [0, -1, -0.4],
}: {
  strands: Strand[];
  swayRef: MutableRefObject<number>;
  length?: number;
  radius?: number;
  /** How far the tip curves toward `flow`, as a share of the length. */
  bend?: number;
  flow?: [number, number, number];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const [fx, fy, fz] = flow;

  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(radius, length, 5, 5, true);
    g.translate(0, length / 2, 0);
    const pos = g.attributes.position;
    const color = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i) / length;
      pos.setZ(i, pos.getZ(i) + bend * length * h * h);
      pos.setY(i, pos.getY(i) * (1 - bend * 0.22 * h));
      color.fill(0.42 + 0.68 * Math.min(h * 1.5, 1), i * 3, i * 3 + 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    g.computeVertexNormals();
    return g;
  }, [radius, length, bend]);

  const material = useMemo(() => {
    const uniforms = { uTime: { value: 0 }, uSway: { value: 0.08 } };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.62, vertexColors: true });
    m.userData.uniforms = uniforms;
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uSway;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          float fh = position.y / ${length.toFixed(3)};
          vec3 root = instanceMatrix[3].xyz;
          float wave = uTime * 4.2 + root.x * 3.1 + root.y * 2.3;
          float jitter = fract(sin(dot(root, vec3(12.98, 78.23, 37.7))) * 43758.5) * 2.4;
          transformed.x += sin(wave + jitter) * uSway * fh * fh * ${length.toFixed(3)};
          transformed.z += cos(wave * 0.8 + jitter) * uSway * fh * fh * ${length.toFixed(3)} * 0.8;`
        );
    };
    m.customProgramCacheKey = () => `lion-fur-${length}`;
    return m;
  }, [length]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const color = new THREE.Color();
    const m = new THREE.Matrix4();
    const x = new THREE.Vector3();
    const y = new THREE.Vector3();
    const z = new THREE.Vector3();
    const f = new THREE.Vector3(fx, fy, fz).normalize();
    strands.forEach((s, i) => {
      y.set(...s.d).normalize();
      x.crossVectors(y, f);
      if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
      x.normalize();
      z.crossVectors(x, y);
      m.makeBasis(x, y, z).scale(new THREE.Vector3().setScalar(s.s)).setPosition(...s.p);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(s.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [strands, fx, fy, fz]);

  useFrame(({ clock }) => updateFur(ref.current, clock.elapsedTime, swayRef.current));

  return (
    <instancedMesh
      key={strands.length}
      ref={ref}
      args={[geometry, material, strands.length]}
      frustumCulled={false}
    />
  );
}
