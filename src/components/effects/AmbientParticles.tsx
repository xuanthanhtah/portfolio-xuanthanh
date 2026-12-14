"use client";

/**
 * AmbientParticles — page-wide falling particles behind all content.
 * The preset comes from the template registry: snow (xmas), mai blossoms (tet).
 *
 * - One fixed <canvas> (2D, no extra WebGL context), pointer-events: none
 * - Particles have depth: size, speed, opacity and sway scale together
 * - Cursor pushes nearby particles aside; a slow global gust drifts them
 * - Rendered first in the DOM so the glass CV sheet blurs it naturally
 * - Off when: template has no effects, user toggled them off, or prefers-reduced-motion
 * - Pauses when the tab is hidden; density scales with viewport area
 */

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useEffectsEnabled, useTemplate } from "@/lib/template-store";
import { templateConfig, type EffectsKind } from "@/templates/registry";
import type { Particle, ParticlePreset } from "./particles/types";
import { snow } from "./particles/snow";
import { blossom } from "./particles/blossom";

const PRESETS: Record<EffectsKind, ParticlePreset> = { snow, blossom };
const REPEL_RADIUS = 90;

export function AmbientParticles() {
  const kind = templateConfig(useTemplate()).effects;
  const enabled = useEffectsEnabled();
  const { resolvedTheme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDarkRef = useRef(true);
  useEffect(() => {
    isDarkRef.current = resolvedTheme !== "light";
  }, [resolvedTheme]);

  const active = kind !== null && enabled;

  useEffect(() => {
    if (!active || !kind) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const preset = PRESETS[kind];
    const sprites = preset.makeSprites();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    let parts: Particle[] = [];
    const pointer = { x: -9999, y: -9999 };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const target = preset.density(w, h);
      if (parts.length < target) {
        parts = parts.concat(Array.from({ length: target - parts.length }, () => preset.spawn(w, h, true)));
      } else {
        parts.length = target;
      }
    };
    resize();

    const onPointer = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (document.hidden) return;

      const t = now / 1000;
      const gust = (Math.sin(t * 0.23) * 14 + Math.sin(t * 0.61) * 6) * preset.wind;
      const isDark = isDarkRef.current;
      const list = isDark ? sprites.dark : sprites.light;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.y += p.vy * dt;
        p.x += (gust * (0.4 + p.depth) + Math.sin(t * 0.9 + p.phase) * p.sway) * dt;
        p.rot += p.spin * dt;
        p.flip += p.flipSpeed * dt;

        // Cursor repulsion (near particles react more)
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < REPEL_RADIUS * REPEL_RADIUS) {
          const d = Math.sqrt(d2) || 1;
          p.pushX += (dx / d) * (1 - d / REPEL_RADIUS) * 260 * (0.3 + p.depth) * dt;
          if (preset.rotates) p.spin += (dx > 0 ? 1 : -1) * 4 * dt; // a nudge sets it tumbling
        }
        p.pushX *= 0.92;
        p.x += p.pushX;

        const margin = p.size + 10;
        if (p.y > h + margin) {
          parts[i] = preset.spawn(w, h, false);
          continue;
        }
        if (p.x < -margin) p.x = w + margin;
        else if (p.x > w + margin) p.x = -margin;

        const s = p.size;
        ctx.globalAlpha = preset.alpha(p.depth, isDark);
        if (preset.rotates) {
          const cos = Math.cos(p.rot) * dpr;
          const sin = Math.sin(p.rot) * dpr;
          // flip around the particle's own axis; never fully edge-on (min 0.15)
          const fx = Math.max(0.15, Math.abs(Math.cos(p.flip)));
          ctx.setTransform(cos * fx, sin * fx, -sin, cos, p.x * dpr, p.y * dpr);
          ctx.drawImage(list[p.sprite], -s / 2, -s / 2, s, s);
        } else {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(list[p.sprite], p.x - s / 2, p.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [active, kind]);

  if (!active) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none" />;
}
