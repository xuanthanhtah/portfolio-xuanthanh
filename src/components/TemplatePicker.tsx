"use client";

/**
 * TemplatePicker — nav button + menu for the seasonal template.
 * "Auto" follows the calendar (Christmas in December, Tết around Lunar New Year);
 * picking a template pins it for this visit only; the next visit is "Auto" again.
 */

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarClock, Flower2, Orbit, TreePine, type LucideIcon } from "lucide-react";
import {
  TEMPLATES,
  setTemplateChoice,
  useTemplate,
  useTemplateChoice,
  type TemplateChoice,
} from "@/lib/template-store";
import type { Dictionary } from "@/lib/dictionary";

export const TEMPLATE_CHOICES: readonly TemplateChoice[] = ["auto", ...TEMPLATES];
export const TEMPLATE_ICONS: Record<TemplateChoice, LucideIcon> = {
  auto: CalendarClock,
  default: Orbit,
  xmas: TreePine,
  tet: Flower2,
};

export function TemplatePicker({ labels }: { labels: Dictionary["templates"] }) {
  const template = useTemplate();
  const choice = useTemplateChoice();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const CurrentIcon = TEMPLATE_ICONS[template];

  return (
    <div ref={rootRef} className="relative z-50">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${labels.trigger}: ${labels[choice]}`}
        title={labels.trigger}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-border-light dark:border-border-dark flex items-center justify-center cursor-pointer transition-colors duration-300 bg-white/40 dark:bg-black/40 backdrop-blur-md text-neutral-600 dark:text-neutral-300 hover:text-accent-light dark:hover:text-accent-dark"
      >
        <CurrentIcon className="w-4 h-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="group"
            aria-label={labels.trigger}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -8 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-52 rounded-2xl border border-border-light dark:border-border-dark bg-white dark:bg-neutral-950 p-1.5 shadow-xl shadow-black/5 dark:shadow-white/5 flex flex-col gap-0.5"
          >
            {TEMPLATE_CHOICES.map((c) => {
              const Icon = TEMPLATE_ICONS[c];
              const selected = c === choice;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setTemplateChoice(c);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2.5 cursor-pointer ${
                    selected
                      ? "bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-white"
                      : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 hover:text-neutral-900 dark:hover:text-neutral-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{labels[c]}</span>
                  {selected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-light dark:bg-accent-dark" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
