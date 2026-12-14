/**
 * Template names — plain module (no "use client") so both server code (layout's
 * inline init script) and client code (template-store) can import it.
 */
export const TEMPLATES = ["default", "xmas", "tet"] as const;
export type Template = (typeof TEMPLATES)[number];

/** What the visitor picked: a fixed template, or "auto" = follow the calendar. */
export type TemplateChoice = Template | "auto";

/**
 * sessionStorage key of a fixed pick. Absent = "auto". Per visit on purpose:
 * every new visit starts on the template for today's date.
 */
export const CHOICE_KEY = "template-choice";
