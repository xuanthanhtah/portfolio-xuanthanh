"use client";

/**
 * Site template (theme pack) + ambient-effects preference (snow / blossoms…).
 *
 * Template resolution, in order:
 *   1. URL `?template=<name>` (e.g. /en?template=xmas) — must be in TEMPLATES
 *   2. The visitor's pick in the template picker (sessionStorage, this visit only)
 *   3. NEXT_PUBLIC_TEMPLATE (build-time pin for the whole site; leave unset for auto)
 *   4. Auto: the season for today's date (src/templates/season.ts), re-checked
 *      while the page is open, so it also switches on an already open tab
 * Unknown values fall through to the next step.
 *
 * To add a template: add its name to TEMPLATES and an entry in
 * src/templates/registry.ts (effects kind, palette hook, labels), plus a label
 * under `templates` in both dictionaries and an icon in TemplatePicker.
 *
 * Read on the client only (server snapshot = "default"), so SSR always renders
 * the default template and hydration is safe.
 */

import { useSyncExternalStore } from "react";

import { CHOICE_KEY, TEMPLATES, type Template, type TemplateChoice } from "@/templates/names";
import { seasonalTemplate } from "@/templates/season";

export { TEMPLATES, type Template, type TemplateChoice };

const EFFECTS_KEY = "effects-enabled";
const LEGACY_SNOW_KEY = "snow-enabled";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// One shared clock for the auto mode: re-check the date every minute and when
// the tab becomes visible again (timers sleep in background tabs). Subscribers
// only re-render if the resolved template actually changed.
const CLOCK_MS = 60_000;
let clock: ReturnType<typeof setInterval> | null = null;

function startClock() {
  if (clock !== null) return;
  clock = setInterval(emit, CLOCK_MS);
  document.addEventListener("visibilitychange", emit);
}

function stopClock() {
  if (clock === null) return;
  clearInterval(clock);
  clock = null;
  document.removeEventListener("visibilitychange", emit);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  startClock();
  window.addEventListener("storage", cb);
  window.addEventListener("popstate", cb);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) stopClock();
    window.removeEventListener("storage", cb);
    window.removeEventListener("popstate", cb);
  };
}

function isTemplate(value: string | null | undefined): value is Template {
  return !!value && (TEMPLATES as readonly string[]).includes(value);
}

function safeGet(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked — preference just won't persist */
  }
}

function getTemplateChoice(): TemplateChoice {
  const fromUrl = new URLSearchParams(window.location.search).get("template");
  if (isTemplate(fromUrl)) return fromUrl;
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(CHOICE_KEY);
  } catch {
    /* storage blocked — stay on auto */
  }
  return isTemplate(saved) ? saved : "auto";
}

function getTemplate(): Template {
  const choice = getTemplateChoice();
  if (choice !== "auto") return choice;
  const fromEnv = process.env.NEXT_PUBLIC_TEMPLATE;
  return isTemplate(fromEnv) ? fromEnv : seasonalTemplate();
}

function getEffectsEnabled() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return (safeGet(EFFECTS_KEY) ?? safeGet(LEGACY_SNOW_KEY)) !== "0";
}

/** Current template. Re-read on every render, so client-side navigations pick it up. */
export function useTemplate(): Template {
  return useSyncExternalStore(subscribe, getTemplate, () => "default");
}

/** What the visitor picked; "auto" when the template follows the calendar. */
export function useTemplateChoice(): TemplateChoice {
  return useSyncExternalStore(subscribe, getTemplateChoice, () => "auto");
}

export function setTemplateChoice(choice: TemplateChoice) {
  try {
    if (choice === "auto") sessionStorage.removeItem(CHOICE_KEY);
    else sessionStorage.setItem(CHOICE_KEY, choice);
  } catch {
    /* storage blocked — the pick can't be kept */
  }
  // ?template= outranks the saved pick, so drop it or the pick would do nothing.
  const url = new URL(window.location.href);
  if (url.searchParams.has("template")) {
    url.searchParams.delete("template");
    window.history.replaceState(window.history.state, "", url);
  }
  emit();
}

/** Ambient particle effects (snow for xmas, blossoms for tet). Off for reduced motion. */
export function useEffectsEnabled() {
  return useSyncExternalStore(subscribe, getEffectsEnabled, () => false);
}

export function setEffectsEnabled(on: boolean) {
  safeSet(EFFECTS_KEY, on ? "1" : "0");
  emit();
}

/**
 * Build a same-page URL for another locale, keeping ?template=… (and any other
 * query) so the chosen template survives a language switch.
 */
export function localeHref(pathname: string, nextLocale: string) {
  const segments = pathname.split("/");
  segments[1] = nextLocale;
  return segments.join("/") + window.location.search;
}

// One-time cleanup of the old ?xmas=1 override key and the pre-registry snow key.
if (typeof window !== "undefined") {
  safeSet("xmas-override", null);
  safeSet(CHOICE_KEY, null); // picks used to be permanent
  const legacy = safeGet(LEGACY_SNOW_KEY);
  if (legacy !== null) {
    if (safeGet(EFFECTS_KEY) === null) safeSet(EFFECTS_KEY, legacy);
    safeSet(LEGACY_SNOW_KEY, null);
  }
}
