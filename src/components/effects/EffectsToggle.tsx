"use client";

/**
 * EffectsToggle — turns the page-wide ambient particles on/off
 * (snow for xmas, mai blossoms for tet). Renders nothing for templates without
 * effects and for prefers-reduced-motion users.
 */

import { Flower2, Snowflake, type LucideIcon } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { setEffectsEnabled, useEffectsEnabled, useTemplate } from "@/lib/template-store";
import { templateConfig, type EffectsKind } from "@/templates/registry";
import type { Dictionary } from "@/lib/dictionary";

const ICONS: Record<EffectsKind, LucideIcon> = { snow: Snowflake, blossom: Flower2 };

/** Active-state colours per effect (border / bg / icon). */
const ACTIVE: Record<EffectsKind, string> = {
  snow: "border-sky-400/40 bg-sky-400/10 text-sky-500 dark:text-sky-300",
  blossom: "border-amber-400/50 bg-amber-400/10 text-amber-600 dark:text-amber-300",
};

interface EffectsToggleProps {
  dict: Dictionary;
  /** "nav" = round icon button (sm+ only, nav is too tight on phones); "code" = `snow = on` chip. */
  variant?: "nav" | "code";
}

export function EffectsToggle({ dict, variant = "nav" }: EffectsToggleProps) {
  const { effects, dictKey } = templateConfig(useTemplate());
  const enabled = useEffectsEnabled();
  const reduce = useReducedMotion();

  if (!effects || !dictKey || reduce) return null;

  const labels = dict[dictKey];
  const label = enabled ? labels.effectsOff : labels.effectsOn;
  const Icon = ICONS[effects];
  const toggle = () => setEffectsEnabled(!enabled);

  if (variant === "code") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={label}
        className="pointer-events-auto font-mono text-[11px] sm:text-xs px-2.5 py-1 rounded-md border border-border-light dark:border-border-dark bg-white/60 dark:bg-black/50 backdrop-blur-md text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
      >
        <span className="text-sky-600 dark:text-sky-300">{labels.effectsCode}</span> ={" "}
        <span className={enabled ? "text-emerald-600 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"}>
          {enabled ? "on" : "off"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={label}
      title={label}
      className={`hidden sm:flex w-10 h-10 rounded-full border items-center justify-center transition-colors duration-300 backdrop-blur-md cursor-pointer ${
        enabled
          ? ACTIVE[effects]
          : "border-border-light dark:border-border-dark bg-white/40 dark:bg-black/40 text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
      }`}
    >
      <Icon className={`w-4 h-4 ${enabled ? "motion-safe:animate-[spin_8s_linear_infinite]" : ""}`} aria-hidden="true" />
    </button>
  );
}
