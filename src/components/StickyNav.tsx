"use client";

/**
 * StickyNav — Fixed glassmorphic navigation bar
 *
 * - Floats at top-0 with backdrop-blur glassmorphism
 * - Fades in over scroll range [0, 120px] via framer-motion useScroll
 * - Mirrors the hero nav contents: name, nav links, language switcher, theme toggle
 * - Zero layout shift: fixed positioning doesn't affect document flow
 * - Hidden (visibility) at the very top, so it can't catch clicks or Tab focus
 *   while the hero's own nav is showing
 * - Reduced motion: no fade; the nav simply appears once the hero nav is gone
 */

import { useScroll, useTransform, motion, useReducedMotion } from "framer-motion";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { EffectsToggle } from "@/components/effects/EffectsToggle";
import { PaletteTrigger } from "@/components/PaletteTrigger";
import { TemplatePicker } from "@/components/TemplatePicker";
import { Dictionary } from "@/lib/dictionary";

interface StickyNavProps {
  dict: Dictionary;
}

export function StickyNav({ dict }: StickyNavProps) {
  const { profile, navigation } = dict;
  const reduceMotion = useReducedMotion();

  const { scrollY } = useScroll();

  // Fade in from invisible to fully opaque over the first 120px of scroll
  const opacity = useTransform(scrollY, [0, 120], [0, 1]);
  // Subtle upward slide-in from 4px below
  const y = useTransform(scrollY, [0, 120], [-4, 0]);

  // opacity: 0 alone still receives clicks and focus
  const visibility = useTransform(scrollY, (v) =>
    v > (reduceMotion ? 80 : 0) ? "visible" : "hidden"
  );

  return (
    <motion.header
      style={
        reduceMotion
          ? { opacity: 1, visibility }
          : { opacity, y, visibility }
      }
      className={[
        "fixed top-0 left-0 right-0 z-50",
        "h-14",
        // Glassmorphism backdrop
        "bg-white/70 dark:bg-zinc-950/70",
        "backdrop-blur-md",
        "-webkit-backdrop-blur-md",
        // Border separator
        "border-b border-black/[0.06] dark:border-white/[0.06]",
      ].join(" ")}
      role="banner"
      aria-label="Site navigation"
    >
      <div className="w-full h-full max-w-7xl mx-auto px-6 md:px-16 flex items-center justify-between">
        {/* Logo / Name */}
        <a
          href="#home"
          className="text-sm font-bold tracking-tight select-none shrink-0 hover:text-accent-light dark:hover:text-accent-dark transition-colors"
          aria-label="Back to top"
        >
          {profile.name.split(" - ")[0]}
          <span className="text-accent-light dark:text-accent-dark">.</span>
        </a>

        {/* Nav links + controls */}
        <div className="flex items-center gap-1.5 sm:gap-5">
          <a
            href="#contact"
            className="hidden sm:inline text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-accent-light dark:hover:text-accent-dark transition-colors"
          >
            {navigation.contact}
          </a>
          <a
            href="#skills"
            className="hidden sm:inline text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-accent-light dark:hover:text-accent-dark transition-colors"
          >
            {navigation.skills}
          </a>
          <div className="hidden sm:block w-px h-4 bg-neutral-200 dark:bg-neutral-700 mx-1" aria-hidden="true" />
          <PaletteTrigger label={dict.palette.trigger} />
          <TemplatePicker labels={dict.templates} />
          <EffectsToggle dict={dict} />
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </motion.header>
  );
}
