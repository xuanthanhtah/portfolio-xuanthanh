"use client";

/**
 * SheetGarland — pine garland with lights, baubles and a bow, draped over the
 * top edge of the CV sheet (xmas template only).
 */

import { useTemplate } from "@/lib/template-store";
import { Bauble, Bow, Bulb, PineRope } from "./ornaments";

const W = 960;
const SWAG = 120;
const TOP = 12;
const SAG = 34; // control point depth; the rope itself sags half of it

const ROPE = Array.from({ length: W / SWAG }, (_, i) => {
  const x = i * SWAG;
  return `${i === 0 ? `M0 ${TOP}` : ""} Q${x + SWAG / 2} ${TOP + SAG} ${x + SWAG} ${TOP}`;
}).join(" ");
const BULB_T = [0.22, 0.5, 0.78];
const BAUBLE_COLORS = ["#C0392F", "#E9B44C", "#FFF1D6"];

export function SheetGarland() {
  if (useTemplate() !== "xmas") return null;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} 64`}
      preserveAspectRatio="xMidYMin slice"
      className="absolute z-10 -top-3 inset-x-4 sm:inset-x-6 md:inset-x-8 w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] md:w-[calc(100%-4rem)] h-[52px] md:h-16 pointer-events-none"
    >
      <PineRope d={ROPE} width={18} />
      {Array.from({ length: W / SWAG }, (_, s) =>
        BULB_T.map((t, b) => (
          <Bulb key={`${s}-${b}`} x={(s + t) * SWAG} y={TOP + 2 * t * (1 - t) * SAG + 3} i={s * BULB_T.length + b} />
        ))
      )}
      {Array.from({ length: W / SWAG - 1 }, (_, i) => i + 1)
        .filter((i) => i * SWAG !== W / 2)
        .map((i) => (
          <Bauble key={i} r={9} color={BAUBLE_COLORS[i % 3]} band={i % 3 === 1 ? "#C0392F" : "#E9B44C"} transform={`translate(${i * SWAG} ${TOP + 4})`} />
        ))}
      <Bow transform={`translate(${W / 2} ${TOP + 4}) scale(1.15)`} />
    </svg>
  );
}
