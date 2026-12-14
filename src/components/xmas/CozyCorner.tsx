"use client";

/**
 * CozyCorner — fireplace scene before the contact section (xmas template).
 *
 * One SVG: brick fireplace with animated flames, stockings and lights on the
 * mantel, candles, gifts to open, candy canes and baubles. On phones the SVG is
 * cropped to the fireplace itself (preserveAspectRatio slice).
 * The fire can be put out and lit again: click it, or use the code chip, which
 * is the accessible control. Opening gifts is just for fun.
 */

import { useState, type CSSProperties } from "react";
import type { Dictionary } from "@/lib/dictionary";
import { useTemplate } from "@/lib/template-store";
import { Bauble, Bow, Bulb, CandyCane, GiftBox, Holly, PineRope, Stocking } from "./ornaments";

const FLOOR = 372;
const GIFTS = [
  { x: 60, w: 84, h: 66, color: "#2F6E4B", ribbon: "#E9B44C" },
  { x: 152, w: 62, h: 92, color: "#B5382E", ribbon: "#FFF1D6" },
  { x: 222, w: 46, h: 40, color: "#E0A63C", ribbon: "#B5382E" },
  { x: 708, w: 70, h: 54, color: "#B5382E", ribbon: "#E9B44C" },
  { x: 786, w: 88, h: 78, color: "#EAD9BC", ribbon: "#2F6E4B" },
];
const STOCKINGS = [
  { x: 303, color: "#B5382E" },
  { x: 349, color: "#2F6E4B" },
  { x: 575, color: "#E0A63C" },
  { x: 621, color: "#B5382E" },
];
const SPARKS = [
  { x: 452, dx: "-14px", delay: 0 },
  { x: 474, dx: "10px", delay: 0.9 },
  { x: 498, dx: "-6px", delay: 1.7 },
  { x: 512, dx: "16px", delay: 2.3 },
];
// Points on the mantel garland: three swags of 120 from x=300
const MANTEL_LIGHTS = [0, 1, 2].flatMap((s) =>
  [0.15, 0.4, 0.65, 0.9].map((t) => ({ x: 300 + (s + t) * 120, y: 110 + 2 * t * (1 - t) * 26 }))
);

function Candle({ x, h, lit }: { x: number; h: number; lit: boolean }) {
  return (
    <g transform={`translate(${x} 98)`}>
      <rect x="-6" y={-h} width="12" height={h} rx="2" fill="#FFF1D6" stroke="#D9BE93" strokeWidth="0.8" />
      <rect x="2" y={-h} width="4" height={h} rx="2" fill="#000" opacity="0.08" />
      {lit && (
        <>
          <g opacity="0.2">
            <circle cx="0" cy={-h - 9} r="20" fill="#FFB347" className="xmas-fire-glow" />
          </g>
          <path d={`M0 ${-h - 18} C6 ${-h - 9} 4 ${-h - 2} 0 ${-h - 2} C-4 ${-h - 2} -6 ${-h - 9} 0 ${-h - 18}Z`} fill="#FFC24D" className="xmas-flame" />
        </>
      )}
    </g>
  );
}

export function CozyCorner({ dict }: { dict: Dictionary }) {
  const template = useTemplate();
  const [lit, setLit] = useState(true);
  const [open, setOpen] = useState<readonly number[]>([]);
  if (template !== "xmas") return null;

  const labels = dict.xmas;
  const toggleGift = (i: number) =>
    setOpen((prev) => (prev.includes(i) ? prev.filter((g) => g !== i) : [...prev, i]));

  return (
    <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 md:px-8 pb-8 select-none">
      {/* Firelight on the room */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 -top-24 bottom-0 pointer-events-none transition-opacity duration-1000 ${lit ? "opacity-100" : "opacity-0"}`}
      >
        <div
          className="xmas-fire-glow absolute inset-0"
          style={{ background: "radial-gradient(ellipse 50% 60% at 50% 68%, rgba(255, 150, 60, 0.26), transparent 70%)" }}
        />
      </div>

      <p className="relative text-center text-lg md:text-2xl font-bold tracking-tight text-neutral-800 dark:text-[#F3EADB] mb-4">
        {labels.cozyLine}
      </p>

      <svg
        aria-hidden="true"
        viewBox="0 0 960 400"
        preserveAspectRatio="xMidYMax slice"
        className="relative block w-full h-[300px] sm:h-[340px] lg:h-[400px] max-lg:[mask-image:linear-gradient(to_right,transparent,#000_7%,#000_93%,transparent)]"
      >
        <defs>
          <pattern id="xmas-bricks" width="44" height="28" patternUnits="userSpaceOnUse">
            <rect width="44" height="28" fill="#6E3A2C" />
            <rect x="1" y="1" width="42" height="12" rx="1.5" fill="#A1553F" />
            <rect x="-21" y="15" width="42" height="12" rx="1.5" fill="#94492F" />
            <rect x="23" y="15" width="42" height="12" rx="1.5" fill="#A95E47" />
          </pattern>
          <linearGradient id="xmas-chimney-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.7" stopColor="#fff" />
          </linearGradient>
          <mask id="xmas-chimney-mask">
            <rect x="330" y="0" width="300" height="104" fill="url(#xmas-chimney-fade)" />
          </mask>
          <linearGradient id="xmas-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9A6239" />
            <stop offset="1" stopColor="#6B3F22" />
          </linearGradient>
          <radialGradient id="xmas-firebox" cx="50%" cy="92%" r="80%">
            <stop offset="0" stopColor="#FF9A3C" stopOpacity="0.95" />
            <stop offset="0.45" stopColor="#B8431A" stopOpacity="0.6" />
            <stop offset="1" stopColor="#1A0D08" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Rug */}
        <ellipse cx="480" cy="382" rx="290" ry="17" fill="#8E2A22" />
        <ellipse cx="480" cy="381" rx="262" ry="13" fill="none" stroke="#E9B44C" strokeWidth="2" strokeDasharray="9 6" />

        {/* Chimney + wreath */}
        <rect x="350" y="0" width="260" height="104" fill="url(#xmas-bricks)" mask="url(#xmas-chimney-mask)" />
        <PineRope d="M480 30 a27 27 0 1 1 -0.1 0" width={17} />
        {[20, 80, 140, 220, 280, 340].map((deg) => (
          <circle key={deg} cx={(480 + Math.cos((deg * Math.PI) / 180) * 27).toFixed(2)} cy={(57 + Math.sin((deg * Math.PI) / 180) * 27).toFixed(2)} r="3.6" fill="#C0392F" />
        ))}
        <Bow transform="translate(480 82) scale(0.62)" />

        {/* Surround, hearth, firebox */}
        <rect x="290" y="118" width="380" height="254" fill="url(#xmas-bricks)" />
        <rect x="272" y="360" width="416" height="14" rx="3" fill="#5B4A42" />
        <path d="M388 360 V250 Q388 196 480 196 Q572 196 572 250 V360Z" fill="#3B211A" />
        <path d="M398 360 V253 Q398 206 480 206 Q562 206 562 253 V360Z" fill="#150A07" />

        <g onClick={() => setLit((v) => !v)} className="cursor-pointer">
          <path d="M398 360 V253 Q398 206 480 206 Q562 206 562 253 V360Z" fill="transparent" />
          <g className={`transition-opacity duration-700 ${lit ? "opacity-100" : "opacity-0"}`}>
            <path d="M398 360 V253 Q398 206 480 206 Q562 206 562 253 V360Z" fill="url(#xmas-firebox)" className="xmas-fire-glow" />
            <path d="M434 346 C424 312 450 300 446 270 C468 284 466 300 474 306 C478 280 470 262 484 236 C496 262 512 276 506 304 C516 298 514 286 520 278 C534 304 536 328 524 346Z" fill="#E8501F" className="xmas-flame" />
            <path d="M446 346 C440 322 458 312 458 292 C470 302 472 314 478 318 C484 300 478 284 488 264 C496 286 506 296 500 318 C508 314 510 308 512 302 C520 320 520 334 514 346Z" fill="#FF8E2B" className="xmas-flame" style={{ animationDelay: "-0.5s", animationDuration: "1.05s" }} />
            <path d="M460 346 C456 330 468 324 470 308 C478 318 480 324 484 328 C488 316 486 306 490 296 C498 312 504 330 498 346Z" fill="#FFD466" className="xmas-flame" style={{ animationDelay: "-0.8s", animationDuration: "0.85s" }} />
            {SPARKS.map((s) => (
              <circle key={s.x} cx={s.x} cy="320" r="1.8" fill="#FFC65C" className="xmas-spark" style={{ "--dx": s.dx, animationDelay: `${s.delay}s` } as CSSProperties} />
            ))}
          </g>
          {/* Logs */}
          <g>
            <rect x="424" y="338" width="112" height="15" rx="7.5" fill="#5A3620" transform="rotate(5 480 345)" />
            <rect x="424" y="338" width="112" height="15" rx="7.5" fill="#744729" transform="rotate(-6 480 345)" />
            <circle cx="430" cy="351" r="7" fill="#C08A58" />
            <circle cx="430" cy="351" r="3.5" fill="none" stroke="#744729" strokeWidth="1.2" />
            <path d="M414 360 H546 M430 360 V354 M530 360 V354" stroke="#2B2422" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>

        {/* Mantel, stockings, garland */}
        <rect x="280" y="112" width="400" height="10" fill="#5A341C" />
        <rect x="264" y="98" width="432" height="16" rx="3" fill="url(#xmas-wood)" />
        {STOCKINGS.map((s) => (
          <Stocking key={s.x} color={s.color} accent={s.color === "#E0A63C" ? "#B5382E" : undefined} transform={`translate(${s.x} 142) scale(1.08)`} />
        ))}
        <PineRope d="M300 106 Q360 136 420 106 Q480 136 540 106 Q600 136 660 106" width={19} />
        {MANTEL_LIGHTS.map((l, i) => (
          <Bulb key={i} x={l.x} y={l.y} i={i} />
        ))}
        {[300, 420, 540, 660].map((x) => (
          <Holly key={x} transform={`translate(${x} 108) scale(0.85)`} />
        ))}
        <Candle x={286} h={34} lit={lit} />
        <Candle x={306} h={22} lit={lit} />
        <Candle x={654} h={24} lit={lit} />
        <Candle x={675} h={38} lit={lit} />

        {/* Gifts, candy canes, baubles on the floor */}
        <CandyCane transform={`translate(42 ${FLOOR}) rotate(-12) scale(1.5)`} />
        <CandyCane transform={`translate(912 ${FLOOR}) scale(-1 1) rotate(-12) scale(1.5)`} />
        <CandyCane transform={`translate(900 ${FLOOR}) rotate(10) scale(1.25)`} />
        {GIFTS.map((g, i) => (
          <GiftBox key={g.x} w={g.w} h={g.h} color={g.color} ribbon={g.ribbon} open={open.includes(i)} onClick={() => toggleGift(i)} transform={`translate(${g.x} ${FLOOR})`} />
        ))}
        <Bauble r={12} color="#E0A63C" band="#FFF1D6" transform={`translate(112 ${FLOOR - 20})`} />
        <Bauble r={9} transform={`translate(134 ${FLOOR - 14})`} />
        <Bauble r={11} color="#2F7A52" transform={`translate(770 ${FLOOR - 18})`} />
        <Bauble r={8} transform={`translate(790 ${FLOOR - 12})`} />
      </svg>

      <div className="relative mt-5 flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setLit((v) => !v)}
          aria-pressed={lit}
          aria-label={lit ? labels.fireOff : labels.fireOn}
          className="font-mono text-[11px] sm:text-xs px-2.5 py-1 rounded-md border border-border-light dark:border-border-dark bg-white/60 dark:bg-black/50 backdrop-blur-md text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <span className="text-rose-700 dark:text-rose-300">{labels.fireCode}</span> ={" "}
          <span className={lit ? "text-amber-700 dark:text-amber-300" : "text-neutral-500"}>{lit ? "lit" : "out"}</span>
        </button>
        <span className="hidden sm:block text-[11px] text-neutral-500 dark:text-neutral-400">{labels.cozyHint}</span>
      </div>
    </div>
  );
}
