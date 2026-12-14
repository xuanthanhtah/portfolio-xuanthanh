"use client";

/**
 * CloudDivider — "mây cát tường" (auspicious cloud) ornament between CV
 * sections. Renders only for the tet template; null otherwise, so it can sit in
 * the server-rendered page unconditionally.
 */

import { useTemplate } from "@/lib/template-store";

export function CloudDivider() {
  if (useTemplate() !== "tet") return null;

  return (
    <div aria-hidden="true" className="flex items-center gap-3 px-8 py-2 text-[#C8102E] dark:text-[#E8B83A]">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-current opacity-40" />
      <svg width="128" height="28" viewBox="0 0 128 28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="shrink-0 opacity-80">
        {/* left cloud: curl + tail */}
        <path d="M6 18 H22" />
        <path d="M22 18 C22 11 32 9 35 15 C37 8 48 8 49 16 C49 21 43 23 40 19" />
        <path d="M40 19 C38 16 42 14 44 16" />
        <path d="M22 18 C20 22 26 25 29 21" />
        {/* centre: diamond + flower dot */}
        <path d="M64 6 L72 14 L64 22 L56 14 Z" />
        <circle cx="64" cy="14" r="2.2" fill="currentColor" stroke="none" />
        {/* right cloud (mirrored) */}
        <path d="M122 18 H106" />
        <path d="M106 18 C106 11 96 9 93 15 C91 8 80 8 79 16 C79 21 85 23 88 19" />
        <path d="M88 19 C90 16 86 14 84 16" />
        <path d="M106 18 C108 22 102 25 99 21" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-current opacity-40" />
    </div>
  );
}
