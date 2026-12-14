"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { EMBER, GOLD, flameGeometry } from "./shared";

export interface FlamePlate {
  p: [number, number, number];
  /** Roll around z (0 = pointing up). */
  roll: number;
  /** Lean backwards. */
  lean?: number;
  s: number;
  flip?: boolean;
}

/** Lacquered flame plates with a gold edge and a glowing inner flame. */
export function Flames({ plates }: { plates: FlamePlate[] }) {
  const outer = useRef<THREE.InstancedMesh>(null);
  const inner = useRef<THREE.InstancedMesh>(null);

  const parts = useMemo(
    () => ({
      outerGeo: flameGeometry(0.15, 0.8, 0.14),
      innerGeo: flameGeometry(0.06, 0.5, 0.08, 0.02),
      lacquer: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }),
      glow: new THREE.MeshStandardMaterial({
        color: GOLD,
        roughness: 0.6,
        metalness: 0.2,
        emissive: EMBER,
        emissiveIntensity: 0.35,
      }),
    }),
    []
  );

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    plates.forEach((f, i) => {
      o.position.set(...f.p);
      o.rotation.set(0, 0, 0);
      o.rotateZ(f.roll);
      o.rotateX(-(f.lean ?? 0));
      // mirrored with a half turn, not a negative scale, so faces keep their winding
      if (f.flip) o.rotateY(Math.PI);
      o.scale.setScalar(f.s);
      o.updateMatrix();
      outer.current?.setMatrixAt(i, o.matrix);
      o.translateZ((f.flip ? -0.02 : 0.025) * f.s);
      o.translateY(0.08 * f.s);
      o.updateMatrix();
      inner.current?.setMatrixAt(i, o.matrix);
    });
    for (const m of [outer.current, inner.current]) if (m) m.instanceMatrix.needsUpdate = true;
  }, [plates]);

  return (
    <>
      <instancedMesh ref={outer} args={[parts.outerGeo, parts.lacquer, plates.length]} frustumCulled={false} />
      <instancedMesh ref={inner} args={[parts.innerGeo, parts.glow, plates.length]} frustumCulled={false} />
    </>
  );
}
