"use client";

/**
 * HeroDecor — Christmas trimmings around the hero (xmas template).
 * - fairy lights along the top edge; they follow the tree's `lights.mode`
 * - baubles, candy canes and a star that swing with scroll and on hover
 * - a snowdrift along the bottom with gifts and candy canes
 */

import { Swing, useScrollTilt, type SwingSpec } from "@/components/ui/swing";
import type { LightMode } from "./light-modes";
import { Bauble, Bulb, CandyCane, GiftBox, Holly, Star5 } from "./ornaments";

const SWAG_W = 240;
const SWAGS = 16; // 3840px: wide enough for a 4K window, the rest is clipped
const BULB_T = [0.1, 0.3, 0.5, 0.7, 0.9];
const wireY = (t: number) => 4 + 2 * t * (1 - t) * 44;

type Kind = "red" | "gold" | "green" | "cane" | "star";
const HANGING: (SwingSpec & { kind: Kind })[] = [
  { kind: "red", left: "5%", scale: 0.9, cord: 18, delay: 0 },
  { kind: "cane", left: "16%", scale: 0.85, cord: 8, delay: 1.3, className: "hidden sm:block" },
  { kind: "gold", left: "29%", scale: 0.75, cord: 30, delay: 0.6, className: "hidden md:block" },
  { kind: "star", left: "46%", scale: 0.9, cord: 26, delay: 2.1 },
  { kind: "green", left: "62%", scale: 0.8, cord: 22, delay: 1.7, className: "hidden sm:block" },
  { kind: "cane", left: "77%", scale: 0.85, cord: 6, delay: 0.3 },
  { kind: "red", left: "92%", scale: 0.8, cord: 24, delay: 2.6, className: "hidden md:block" },
];

function Hanging({ kind }: { kind: Kind }) {
  return (
    <svg width="44" height="62" viewBox="-22 0 44 62" aria-hidden="true" className="block overflow-visible">
      {kind === "red" && <Bauble r={19} />}
      {kind === "gold" && <Bauble r={19} color="#E0A63C" band="#FFF1D6" />}
      {kind === "green" && <Bauble r={19} color="#2F7A52" />}
      {kind === "cane" && <CandyCane transform="translate(-11 60)" />}
      {kind === "star" && <Star5 x={0} y={18} r={18} />}
    </svg>
  );
}

export function HeroDecor({ hint, mode }: { hint: string; mode: LightMode }) {
  const scrollTilt = useScrollTilt();

  return (
    <>
      <div aria-hidden="true" data-lights={mode} className="absolute top-0 left-0 flex pointer-events-none z-10">
        {Array.from({ length: SWAGS }, (_, s) => (
          <svg key={s} width={SWAG_W} height="56" viewBox={`0 0 ${SWAG_W} 56`} className="shrink-0 overflow-visible">
            <path d={`M0 4 Q${SWAG_W / 2} 48 ${SWAG_W} 4`} fill="none" stroke="#24523B" strokeWidth="2" />
            {BULB_T.map((t, b) => (
              <Bulb key={t} x={t * SWAG_W} y={wireY(t)} i={s * BULB_T.length + b} />
            ))}
          </svg>
        ))}
      </div>

      <div className="absolute inset-x-0 top-0 h-0 z-30 pointer-events-none" title={hint}>
        {HANGING.map(({ kind, ...spec }) => (
          <Swing key={spec.left} spec={spec} scrollTilt={scrollTilt} cordColor="#B08A4A">
            <Hanging kind={kind} />
          </Swing>
        ))}
      </div>

      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 pointer-events-none">
        <svg viewBox="-190 -100 380 112" className="hidden sm:block relative w-[340px] mx-auto -mb-12">
          <CandyCane transform="translate(-150 6) rotate(-9) scale(1.15)" />
          <CandyCane transform="translate(146 6) scale(-1 1) rotate(-7) scale(1.05)" />
          <GiftBox w={62} h={50} color="#B5382E" transform="translate(-108 4)" />
          <GiftBox w={46} h={68} color="#2F6E4B" transform="translate(-38 4)" />
          <GiftBox w={70} h={42} color="#EAD9BC" ribbon="#B5382E" transform="translate(18 4)" />
          <Holly transform="translate(-77 -22) scale(0.7)" />
          <Bauble r={10} color="#E0A63C" band="#FFF1D6" transform="translate(104 -20)" />
          <Bauble r={8} transform="translate(122 -16)" />
        </svg>
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="relative block w-full h-16 sm:h-20 [mask-image:linear-gradient(#000_45%,transparent)]">
          <path d="M0 46 C180 8 330 62 560 40 C760 20 900 58 1100 34 C1250 16 1360 44 1440 30 V90 H0Z" className="fill-white dark:fill-[#4A5F58]" />
          <path d="M0 66 C240 38 420 80 700 60 C960 42 1180 78 1440 54 V90 H0Z" className="fill-[#EEF3F1] dark:fill-[#34473F]" />
        </svg>
      </div>
    </>
  );
}
