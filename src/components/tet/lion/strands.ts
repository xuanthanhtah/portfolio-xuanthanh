import { GOLD, GOLD_BRIGHT, IVORY, RED, mulberry32, surfaceZ } from "./shared";
import type { Strand } from "./Fur";
import type * as THREE from "three";

/** Three combed layers: ivory by the face, gold behind it, crimson outside. */
export function maneStrands(lite: boolean): Strand[] {
  const rand = mulberry32(11);
  const out: Strand[] = [];
  const layers = [
    { r: 0.86, z: 0.24, s: 0.72, colors: [IVORY, IVORY, IVORY, GOLD_BRIGHT] },
    { r: 0.88, z: 0.12, s: 0.95, colors: [IVORY, GOLD_BRIGHT, GOLD_BRIGHT] },
    { r: 0.9, z: 0, s: 1.15, colors: [GOLD, GOLD, "#FF8A2B"] },
    { r: 0.9, z: -0.12, s: 1.35, colors: ["#E8452B", RED, "#FF8A2B"] },
    { r: 0.88, z: -0.24, s: 1.5, colors: [RED, "#A30D24"] },
  ];
  const n = lite ? 80 : 190;
  layers.forEach((l, li) => {
    for (let k = 0; k < n; k++) {
      // all the way round except the chin, which belongs to the beard
      const a = -0.34 * Math.PI + (k / (n - 1)) * 1.68 * Math.PI + (rand() - 0.5) * 0.06;
      out.push({
        p: [Math.cos(a) * l.r, 0.1 + Math.sin(a) * l.r * 0.84, l.z + (rand() - 0.5) * 0.08],
        d: [Math.cos(a) + (rand() - 0.5) * 0.25, Math.sin(a) + (rand() - 0.5) * 0.25, 0.42 - li * 0.14],
        s: l.s * (0.8 + rand() * 0.4),
        c: l.colors[Math.floor(rand() * l.colors.length)],
      });
    }
  });
  return out;
}

/** Thick flame brows sweeping up and out: this is where the glare comes from. */
export function browStrands(lite: boolean): Strand[] {
  const rand = mulberry32(23);
  const out: Strand[] = [];
  const n = lite ? 36 : 80;
  for (const side of [-1, 1]) {
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1);
      const x = 0.13 + f * 0.5;
      const y = 0.36 + f * 0.17 + (rand() - 0.5) * 0.05;
      out.push({
        p: [side * x, y, surfaceZ(x, y) - 0.02],
        d: [side * (0.35 + f * 1.1), 0.75 - f * 0.1, 0.75 - f * 0.35],
        s: 0.5 + f * 0.65 + rand() * 0.25,
        c: rand() < 0.72 ? IVORY : GOLD_BRIGHT,
      });
    }
  }
  return out;
}

/** Trim that follows a lip curve. */
export function trimStrands(
  curve: THREE.Curve<THREE.Vector3>,
  n: number,
  seed: number,
  dir: (x: number) => [number, number, number],
  size: (x: number) => number,
  colors: string[],
  drop = 0
): Strand[] {
  const rand = mulberry32(seed);
  return Array.from({ length: n }, (_, k) => {
    const p = curve.getPointAt(k / (n - 1));
    const d = dir(p.x);
    return {
      p: [p.x, p.y - drop, p.z + (rand() - 0.5) * 0.05],
      d: [d[0] + (rand() - 0.5) * 0.3, d[1], d[2] + (rand() - 0.5) * 0.3],
      s: size(p.x) * (0.75 + rand() * 0.5),
      c: colors[Math.floor(rand() * colors.length)],
    };
  });
}

/** Whisker tufts behind the mouth corners. */
export function cheekStrands(lite: boolean): Strand[] {
  const rand = mulberry32(41);
  const out: Strand[] = [];
  const n = lite ? 24 : 54;
  for (const side of [-1, 1]) {
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1);
      out.push({
        p: [side * (0.74 + rand() * 0.06), -0.3 + f * 0.3, 0.32 - rand() * 0.16],
        d: [side * 1, -0.5 + f * 0.6 + (rand() - 0.5) * 0.3, 0.35],
        s: 0.8 + rand() * 0.5,
        c: rand() < 0.8 ? IVORY : GOLD_BRIGHT,
      });
    }
  }
  return out;
}

/** Fur collar around a tube of the given radius (local +z = along the tube). */
export function collarStrands(radius: number, n: number, seed: number, lean = 0.9, colors = [IVORY, IVORY, GOLD_BRIGHT]): Strand[] {
  const rand = mulberry32(seed);
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + rand() * 0.05;
    return {
      p: [Math.cos(a) * radius, Math.sin(a) * radius, (rand() - 0.5) * 0.08],
      d: [Math.cos(a), Math.sin(a), lean + (rand() - 0.5) * 0.4],
      s: 0.75 + rand() * 0.5,
      c: colors[Math.floor(rand() * colors.length)],
    };
  });
}

export function tailStrands(lite: boolean): Strand[] {
  const rand = mulberry32(53);
  const colors = [IVORY, GOLD_BRIGHT, GOLD, "#FF8A2B", RED];
  return Array.from({ length: lite ? 70 : 170 }, () => {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    return {
      p: [Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, 0],
      d: [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9 + 0.35, 0.9],
      s: 1.2 + rand() * 0.9,
      c: colors[Math.min(Math.floor(r * 5), 4)],
    };
  });
}
