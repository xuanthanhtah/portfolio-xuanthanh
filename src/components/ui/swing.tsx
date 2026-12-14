"use client";

/**
 * Swing — a hanging ornament (Tết lantern, Christmas bauble…).
 *
 * Motion (all transform-only, no layout):
 * - idle: slow CSS sway, each item on its own phase
 * - scroll: page scroll velocity tilts it (see useScrollTilt), like wind
 * - hover / tap: an impulse that rings out on a soft spring
 * Reduced motion: hangs still.
 */

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";

export interface SwingSpec {
  left: string;
  scale: number;
  cord: number; // extra px of cord above the ornament
  delay: number; // idle sway phase (s)
  className?: string;
}

/** Shared "wind": one per group of ornaments. */
export function useScrollTilt() {
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const target = useTransform(velocity, [-2500, 0, 2500], [12, 0, -12], { clamp: true });
  return useSpring(target, { stiffness: 40, damping: 6 });
}

interface SwingProps {
  spec: SwingSpec;
  scrollTilt: MotionValue<number>;
  cordColor: string;
  children: React.ReactNode;
}

export function Swing({ spec, scrollTilt, cordColor, children }: SwingProps) {
  const reduce = useReducedMotion();
  // Low damping → it rings back and forth a few times after a kick
  const kick = useSpring(0, { stiffness: 60, damping: 4, mass: 0.6 });
  // Bigger ornaments tilt a little less in the "wind"
  const rotate = useTransform(() => scrollTilt.get() * (1.2 - spec.scale * 0.4) + kick.get());

  const ring = (dir: number) => {
    if (reduce) return;
    kick.jump(dir * 14);
    kick.set(0);
  };

  return (
    <motion.div
      className={`absolute top-0 origin-top pointer-events-auto cursor-pointer ${spec.className ?? ""}`}
      style={{ left: spec.left, rotate: reduce ? 0 : rotate, scale: spec.scale, paddingTop: spec.cord }}
      onPointerEnter={(e) => ring(e.movementX >= 0 ? 1 : -1)}
      onClick={() => ring(Math.random() > 0.5 ? 1 : -1)}
    >
      {spec.cord > 0 && (
        <span
          className="absolute left-1/2 top-0 w-px -translate-x-1/2"
          style={{ height: spec.cord, background: cordColor }}
        />
      )}
      <div
        className="origin-top motion-safe:animate-[ornament-idle_4.5s_ease-in-out_infinite]"
        style={{ animationDelay: `-${spec.delay}s` }}
      >
        {children}
      </div>
    </motion.div>
  );
}
