/** Snow preset (xmas): soft round flakes, white in dark mode, pale blue in light mode. */

import type { ParticlePreset } from "./types";

function makeFlake() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.85)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return c;
}

/** Tint a white sprite (light mode needs darker flakes to be visible). */
function tint(sprite: HTMLCanvasElement, color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = sprite.width;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(sprite, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export const snow: ParticlePreset = {
  rotates: false,
  wind: 1,
  density: (w, h) => Math.round(Math.min(w < 768 ? 260 : 900, (w * h) / 1500)),
  makeSprites() {
    const white = makeFlake();
    return { dark: [white], light: [tint(white, "#a9bccb")] };
  },
  spawn(w, h, anywhere) {
    const depth = Math.random() ** 1.6; // most flakes far away
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      depth,
      size: (1 + depth * 3.2) * 2.4,
      vy: 18 + depth * 55,
      sway: 8 + depth * 22,
      phase: Math.random() * Math.PI * 2,
      pushX: 0,
      rot: 0,
      spin: 0,
      flip: 0,
      flipSpeed: 0,
      sprite: 0,
    };
  },
  alpha: (depth, isDark) => (isDark ? 0.6 : 0.75) * (0.35 + 0.65 * depth),
};
