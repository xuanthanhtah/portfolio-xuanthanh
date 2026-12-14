import * as THREE from "three";
import { GOLD, GOLD_BRIGHT, RED, RED_DEEP, SKULL } from "./shared";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function toTexture(c: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Overlapping dragon scales: dark at the root, bright in the middle, gold rim. */
function paintScales(ctx: CanvasRenderingContext2D, w: number, h: number, cell: number) {
  ctx.fillStyle = RED_DEEP;
  ctx.fillRect(0, 0, w, h);
  const rows = Math.ceil(h / (cell * 0.5)) + 2;
  // bottom-up, so each row overlaps the one below it
  for (let row = rows; row >= -2; row--) {
    for (let col = -1; col <= w / cell + 1; col++) {
      const x = col * cell + (row % 2 ? cell / 2 : 0);
      const y = row * cell * 0.5;
      const g = ctx.createRadialGradient(x, y, cell * 0.05, x, y, cell * 0.56);
      g.addColorStop(0, "#5c0715");
      g.addColorStop(0.55, RED);
      g.addColorStop(0.86, "#F0442E");
      g.addColorStop(1, GOLD_BRIGHT);
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.54, 0, Math.PI);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = cell * 0.06;
      ctx.strokeStyle = GOLD;
      ctx.stroke();
    }
  }
}

export function bodyTexture() {
  const { c, ctx } = canvas(512, 512);
  paintScales(ctx, 512, 512, 64);
  const tex = toTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

/** Lacquered face: scales at the back, gold flames and spirals painted on the front. */
export function headTexture() {
  const W = 2048;
  const H = 1024;
  const { c, ctx } = canvas(W, H);
  paintScales(ctx, W, H, 64);

  // Face coordinates (as seen from the front) → equirect canvas. +z is at u = 0.25.
  const at = (x: number, y: number): [number, number] => {
    const nx = x / SKULL.rx;
    const ny = (y - SKULL.cy) / SKULL.ry;
    const nz = Math.sqrt(Math.max(1 - nx * nx - ny * ny, 0.0001));
    const phi = Math.atan2(nz, -nx);
    return [(phi / (Math.PI * 2)) * W, (Math.acos(THREE.MathUtils.clamp(ny, -1, 1)) / Math.PI) * H];
  };

  // smooth lacquer mask over the face, fading into the scales
  const [fx, fy] = at(0, 0.12);
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(1, 0.95);
  const lacquer = ctx.createRadialGradient(0, 0, 60, 0, 0, 400);
  lacquer.addColorStop(0, "#E01B35");
  lacquer.addColorStop(0.7, RED);
  lacquer.addColorStop(0.9, "rgba(150,12,32,0.95)");
  lacquer.addColorStop(1, "rgba(125,10,28,0)");
  ctx.fillStyle = lacquer;
  ctx.fillRect(-420, -420, 840, 840);
  ctx.restore();

  const line = (pts: [number, number][], width: number, style: string) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = at(x, y);
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = style;
    ctx.stroke();
  };
  for (const s of [-1, 1]) {
    // cheek spirals
    const spiral: [number, number][] = Array.from({ length: 60 }, (_, i) => {
      const t = i / 59;
      const a = t * Math.PI * 4.2;
      const r = 0.015 + t * 0.15;
      return [s * (0.64 + Math.cos(a) * r * 0.8), -0.02 + Math.sin(a) * r];
    });
    line(spiral, 17, "#4d0510");
    line(spiral, 10, GOLD_BRIGHT);
    // flames licking up the temples and forehead
    for (const [x0, y0, x1, y1, bend] of [
      [0.13, 0.5, 0.2, 0.8, 0.05],
      [0.58, 0.48, 0.66, 0.6, 0.05],
      [0.3, 0.6, 0.42, 0.74, 0.06],
    ]) {
      const flame: [number, number][] = Array.from({ length: 20 }, (_, i) => {
        const t = i / 19;
        return [s * (x0 + (x1 - x0) * t + Math.sin(t * Math.PI * 2) * bend), y0 + (y1 - y0) * t];
      });
      line(flame, 18, "#4d0510");
      line(flame, 10, GOLD);
    }
    // dots around the eye
    for (let i = 0; i < 11; i++) {
      const a = -0.5 + (i / 10) * -2.4;
      const [px, py] = at(s * (0.37 + Math.cos(a) * 0.3), 0.2 + Math.sin(a) * 0.27);
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#FFF3DC";
      ctx.fill();
    }
  }
  return toTexture(c);
}

/**
 * Đông Sơn bronze drum face: 14-ray star, zigzag and ring-dot bands, and the
 * long-beaked Lạc birds flying counter-clockwise. Simplified line work.
 */
export function drumTexture(isDark: boolean) {
  const S = 1024;
  const { c, ctx } = canvas(S, S);
  const line = isDark ? "#F2B548" : "#B5651D";
  ctx.translate(S / 2, S / 2);

  const base = ctx.createRadialGradient(0, 0, 20, 0, 0, 505);
  if (isDark) {
    base.addColorStop(0, "#B3201F");
    base.addColorStop(0.45, "#6A0F18");
    base.addColorStop(1, "#2A070C");
  } else {
    base.addColorStop(0, "#FFC46B");
    base.addColorStop(0.5, "#FFDCA6");
    base.addColorStop(1, "#FFEBCB");
  }
  ctx.beginPath();
  ctx.arc(0, 0, 505, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();

  ctx.strokeStyle = ctx.fillStyle = line;
  const ring = (r: number, w: number) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = w;
    ctx.stroke();
  };
  const around = (n: number, draw: (i: number) => void) => {
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i / n) * Math.PI * 2);
      draw(i);
      ctx.restore();
    }
  };

  // star
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = i % 2 ? 46 : 150;
    ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  [165, 178, 218, 232, 272, 384, 398, 440, 454].forEach((r) => ring(r, 4));
  ring(498, 12);

  const zigzag = (r0: number, r1: number, n: number) =>
    around(n, () => {
      ctx.beginPath();
      ctx.moveTo(-((Math.PI * r0) / n) * 0.9, -r0);
      ctx.lineTo(0, -r1);
      ctx.lineTo(((Math.PI * r0) / n) * 0.9, -r0);
      ctx.fill();
    });
  zigzag(182, 214, 42);
  zigzag(402, 436, 80);
  around(36, () => {
    ctx.beginPath();
    ctx.arc(0, -252, 12, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -252, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  around(64, () => {
    ctx.beginPath();
    ctx.arc(0, -472, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  // Lạc birds
  around(12, () => {
    ctx.save();
    ctx.translate(0, -326);
    ctx.beginPath();
    ctx.moveTo(-78, 4); // beak tip
    ctx.lineTo(-40, -7);
    ctx.quadraticCurveTo(-30, -20, -14, -10); // crest
    ctx.lineTo(8, -46); // upper wing
    ctx.lineTo(24, -6);
    ctx.lineTo(80, -16); // tail
    ctx.lineTo(70, 8);
    ctx.lineTo(22, 8);
    ctx.lineTo(16, 42); // lower wing
    ctx.lineTo(-6, 8);
    ctx.quadraticCurveTo(-28, 8, -40, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  return toTexture(c);
}
