"use client";

/**
 * Client-side language switch.
 *
 * Both dictionaries are already on the page, so switching only swaps the text and
 * the URL. A router navigation would change the root [locale] param and remount
 * everything: scroll jumps to the top, the 3D scene reloads, the theme flashes.
 */

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/dictionary";
import { rememberLocale } from "@/lib/locale-cookie";
import { localeHref } from "@/lib/template-store";

/** Below the sticky nav; the first block crossing this line is what the visitor is reading. */
const READING_LINE = 80;

let anchor: { el: Element; top: number } | null = null;

export function useLocale(): Locale {
  return usePathname().split("/")[1] === "vi" ? "vi" : "en";
}

export function switchLocale(next: Locale) {
  rememberLocale(next);
  const blocks = document.querySelectorAll("#home, main :is(h2, h3, h4, h5, p, li, dl)");
  const el = [...blocks].find((b) => b.getBoundingClientRect().bottom > READING_LINE);
  anchor = el ? { el, top: el.getBoundingClientRect().top } : null;
  window.history.pushState(null, "", localeHref(window.location.pathname, next));
}

/** Keeps <html lang>, the tab title and the reading position right after a switch. */
export function useLocaleSync(locale: Locale, title: string) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    document.title = title;

    if (!anchor) return;
    const { el, top } = anchor;
    anchor = null;
    if (!el.isConnected) return;
    // Text lengths differ between languages. Do it by hand: Safari has no scroll anchoring.
    root.style.overflowAnchor = "none";
    window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: "instant" });
    requestAnimationFrame(() => root.style.removeProperty("overflow-anchor"));
  }, [locale, title]);
}
