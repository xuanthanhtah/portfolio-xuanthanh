/**
 * Blossom preset (tet): yellow hoa mai (whole 5-petal flowers + loose petals)
 * with a few pink peach (đào) petals. Sprites are drawn once to offscreen
 * canvases; particles tumble (spin) and flip (scaleX = cos) as they fall.
 * Light mode gets a thin amber outline so yellow stays visible on cream.
 */

import type { ParticlePreset } from "./types";

const S = 64; // sprite resolution (drawn smaller → crisp on HiDPI)

const MAI = { inner: "#FFE27A", outer: "#F5B800", edge: "#C98A00" };
const DAO = { inner: "#FFE1E8", outer: "#F4A6B8", edge: "#D9738D" };

type Palette = typeof MAI;

function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  return [c, c.getContext("2d")!] as const;
}

/** A rounded teardrop petal pointing up from (0,0), length `len`. */
function petalPath(ctx: CanvasRenderingContext2D, len: number, wid: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.95, 0, -len);
  ctx.bezierCurveTo(-wid * 0.9, -len * 0.95, -wid, -len * 0.25, 0, 0);
  ctx.closePath();
}

function fillPetal(ctx: CanvasRenderingContext2D, len: number, wid: number, p: Palette, outline: boolean) {
  petalPath(ctx, len, wid);
  const g = ctx.createLinearGradient(0, 0, 0, -len);
  g.addColorStop(0, p.outer);
  g.addColorStop(0.55, p.inner);
  g.addColorStop(1, p.outer);
  ctx.fillStyle = g;
  ctx.fill();
  if (outline) {
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = p.edge;
    ctx.stroke();
  }
  // centre vein
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.12);
  ctx.lineTo(0, -len * 0.7);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(201,138,0,0.35)";
  ctx.stroke();
}

function flower(outline: boolean) {
  const [c, ctx] = canvas();
  ctx.translate(S / 2, S / 2);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2);
    fillPetal(ctx, S * 0.45, S * 0.24, MAI, outline);
    ctx.restore();
  }
  // centre + stamens
  ctx.beginPath();
  ctx.arc(0, 0, S * 0.085, 0, Math.PI * 2);
  ctx.fillStyle = "#E07B00";
  ctx.fill();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const r = S * (0.15 + (i % 2) * 0.04);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * S * 0.06, Math.sin(a) * S * 0.06);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#B85C00";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = "#9C3D00";
    ctx.fill();
  }
  return c;
}

function petal(p: Palette, outline: boolean) {
  const [c, ctx] = canvas();
  ctx.translate(S / 2, S * 0.9);
  fillPetal(ctx, S * 0.8, S * 0.4, p, outline);
  return c;
}

// sprite indices
const FLOWER = 0;
const MAI_PETAL = 1;
const DAO_PETAL = 2;

export const blossom: ParticlePreset = {
  rotates: true,
  wind: 1.3,
  density: (w, h) => Math.round(Math.min(w < 768 ? 40 : 110, (w * h) / 11000)),
  makeSprites() {
    const set = (outline: boolean) => [flower(outline), petal(MAI, outline), petal(DAO, outline)];
    return { dark: set(false), light: set(true) };
  },
  spawn(w, h, anywhere) {
    const depth = Math.random() ** 1.3;
    const roll = Math.random();
    const sprite = roll < 0.35 ? FLOWER : roll < 0.87 ? MAI_PETAL : DAO_PETAL;
    const base = sprite === FLOWER ? 14 + depth * 16 : 8 + depth * 9;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -30,
      depth,
      size: base,
      vy: 22 + depth * 40,
      sway: 14 + depth * 28,
      phase: Math.random() * Math.PI * 2,
      pushX: 0,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * (sprite === FLOWER ? 1.6 : 3),
      flip: Math.random() * Math.PI * 2,
      flipSpeed: sprite === FLOWER ? 0.6 + Math.random() : 1.5 + Math.random() * 2,
      sprite,
    };
  },
  alpha: (depth, isDark) => (isDark ? 0.5 + 0.45 * depth : 0.7 + 0.3 * depth),
};
