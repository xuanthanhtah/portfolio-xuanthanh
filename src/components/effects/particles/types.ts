/**
 * Particle presets for <AmbientParticles>. The engine owns the loop, resize,
 * cursor repulsion, wind and recycling; a preset only decides what a particle
 * looks like and how it starts.
 */

export interface Particle {
  x: number;
  y: number;
  /** 0 (far) → 1 (near): scales speed, size, opacity and cursor response. */
  depth: number;
  /** Drawn size in CSS px. */
  size: number;
  /** Fall speed, px / s. */
  vy: number;
  /** Horizontal sway amplitude, px / s. */
  sway: number;
  phase: number;
  pushX: number;
  /** Rotation (rad) and spin (rad / s). Ignored when the preset doesn't rotate. */
  rot: number;
  spin: number;
  /** 3D-ish flip: drawn with scaleX = cos(flip). */
  flip: number;
  flipSpeed: number;
  /** Index into the preset's sprite list. */
  sprite: number;
}

export interface SpriteSet {
  dark: HTMLCanvasElement[];
  light: HTMLCanvasElement[];
}

export interface ParticlePreset {
  /** Target particle count for a viewport. */
  density(w: number, h: number): number;
  makeSprites(): SpriteSet;
  /** `anywhere` = initial fill (random y) vs respawn above the top edge. */
  spawn(w: number, h: number, anywhere: boolean): Particle;
  alpha(depth: number, isDark: boolean): number;
  /** Whether to apply rot / flip when drawing (snow is round, skip the cost). */
  rotates: boolean;
  /** Global gust strength multiplier. */
  wind: number;
}
