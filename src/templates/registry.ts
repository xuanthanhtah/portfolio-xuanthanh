/**
 * Template registry — one entry per theme pack, so UI code asks the registry
 * ("does this template have ambient effects? which kind?") instead of
 * scattering `template === "xmas"` checks everywhere.
 *
 * Keep this file tiny and dependency-free: it is imported by the nav, the
 * command palette, etc. Heavy scenes are loaded with next/dynamic where used.
 */

import type { Template } from "./names";

/** Which particle preset the page-wide ambient layer uses. */
export type EffectsKind = "snow" | "blossom";

export interface TemplateConfig {
  /** Page-wide ambient particles, or null for none. */
  effects: EffectsKind | null;
  /**
   * Dictionary section holding `effectsOn` / `effectsOff` labels for the toggle.
   * Must exist in both en.json and vi.json.
   */
  dictKey: "xmas" | "tet" | null;
}

export const TEMPLATE_CONFIG: Record<Template, TemplateConfig> = {
  default: { effects: null, dictKey: null },
  xmas: { effects: "snow", dictKey: "xmas" },
  tet: { effects: "blossom", dictKey: "tet" },
};

export function templateConfig(t: Template): TemplateConfig {
  return TEMPLATE_CONFIG[t];
}
