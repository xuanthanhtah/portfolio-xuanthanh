"use client";

/**
 * Mirrors the active template onto <html data-template="…"> so CSS can swap
 * the palette (see `html[data-template="tet"]` in globals.css).
 *
 * Hard loads are handled before first paint by TEMPLATE_INIT_SCRIPT (template-script.ts);
 * this keeps the attribute in sync on client-side navigations.
 */

import { useEffect } from "react";
import { useTemplate } from "@/lib/template-store";

export function TemplateAttribute() {
  const template = useTemplate();
  useEffect(() => {
    document.documentElement.dataset.template = template;
  }, [template]);
  return null;
}

