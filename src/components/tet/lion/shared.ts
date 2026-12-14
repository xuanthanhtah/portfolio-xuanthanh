import * as THREE from "three";

// ─── Palette ──────────────────────────────────────────────────────────────────
export const RED = "#C8102E";
export const RED_DEEP = "#7D0A1C";
export const GOLD = "#F0AE2B";
export const GOLD_BRIGHT = "#FFD774";
export const IVORY = "#FFF3DC";
export const INK = "#140c0c";
export const JADE = "#1FB8A0";
export const EMBER = "#FF6A1F";

/** Seeded RNG → identical lion on every load, and no Math.random during render. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type V3 = [number, number, number];

export function curveOf(points: V3[]) {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
}

/** Left/right symmetric curve: pass the right half, from the outer end to the middle. */
export function mirroredCurve(half: V3[]) {
  const left = half.map(([x, y, z]) => [-x, y, z] as V3);
  return curveOf([...left, ...half.slice(0, -1).reverse()]);
}

/** Tube whose radius goes from r0 to r1 (horn, antenna stems). */
export function taperedTube(curve: THREE.Curve<THREE.Vector3>, segments: number, r0: number, r1: number, radial = 14) {
  const g = new THREE.TubeGeometry(curve, segments, 1, radial);
  const pos = g.attributes.position;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, c);
    const r = THREE.MathUtils.lerp(r0, r1, i / segments);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Flame-shaped plate, root at the origin, tip along +y: red faces, gold bevelled edge (vertex colours). */
export function flameGeometry(width = 0.16, length = 0.8, curl = 0.12, depth = 0.025) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.55, 0);
  s.bezierCurveTo(-width * 1.5, length * 0.3, -width * 0.6, length * 0.62, curl, length);
  s.bezierCurveTo(curl * 0.7, length * 0.78, width * 0.55, length * 0.72, width * 1.05, length * 0.62);
  s.bezierCurveTo(width * 0.7, length * 0.48, width * 1.35, length * 0.24, width * 0.55, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 10,
  });
  const colors = new Float32Array(g.attributes.position.count * 3);
  g.groups.forEach(({ start, count, materialIndex }) => {
    const c = new THREE.Color(materialIndex === 0 ? RED : GOLD_BRIGHT);
    for (let i = start; i < start + count; i++) c.toArray(colors, i * 3);
  });
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.clearGroups();
  return g;
}

// ─── Skull surface ────────────────────────────────────────────────────────────
export const SKULL = { cy: 0.1, rx: 0.92, ry: 0.76, rz: 0.76 };

/** Sculpting on top of the ellipsoid: heavy brow ridges, recessed sockets, domed forehead. */
export function skullBump(x: number, y: number) {
  const ax = Math.abs(x);
  const brow = 0.15 * Math.exp(-(((ax - 0.36) / 0.26) ** 2) - ((y - 0.46 - (ax - 0.36) * 0.35) / 0.1) ** 2);
  const socket = -0.07 * Math.exp(-(((ax - 0.36) / 0.2) ** 2) - ((y - 0.2) / 0.17) ** 2);
  const dome = 0.07 * Math.exp(-((ax / 0.22) ** 2) - ((y - 0.55) / 0.2) ** 2);
  return brow + socket + dome;
}

/** z of the front of the skull, so parts can sit on it. */
export function surfaceZ(x: number, y: number) {
  const k = 1 - (x / SKULL.rx) ** 2 - ((y - SKULL.cy) / SKULL.ry) ** 2;
  return SKULL.rz * Math.sqrt(Math.max(k, 0)) + skullBump(x, y);
}

export function skullGeometry(lite: boolean) {
  const g = new THREE.SphereGeometry(1, lite ? 48 : 80, lite ? 36 : 60);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * SKULL.rx;
    const y = pos.getY(i) * SKULL.ry + SKULL.cy;
    const front = THREE.MathUtils.smoothstep(pos.getZ(i), 0, 0.35);
    pos.setXYZ(i, x, y, pos.getZ(i) * SKULL.rz + skullBump(x, y) * front);
  }
  g.computeVertexNormals();
  return g;
}
