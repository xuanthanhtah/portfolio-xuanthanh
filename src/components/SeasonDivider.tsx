"use client";

/**
 * SeasonDivider — ornament between CV sections for the active template.
 * Null for the plain template, so the server-rendered page can always include it.
 */

import { useTemplate } from "@/lib/template-store";
import { CloudDivider } from "@/components/tet/CloudDivider";
import { HollyDivider } from "@/components/xmas/HollyDivider";

export function SeasonDivider() {
  const template = useTemplate();
  if (template === "tet") return <CloudDivider />;
  if (template === "xmas") return <HollyDivider />;
  return null;
}
