/**
 * Hand-drawn Christmas pieces, as SVG <g> fragments. Place them with
 * `transform`; each one's origin is noted. Purely decorative: the <svg> that
 * holds them should be aria-hidden.
 */

import type { CSSProperties } from "react";

export const BULBS = ["#FFC857", "#E8503F", "#57B97B", "#FFE9BF", "#F08A3C"];
const WHITE = "#FFF8EC";
const RED = "#C0392F";
const GOLD = "#E9B44C";

interface PieceProps {
  transform?: string;
}

/** Fairy-light bulb hanging down; origin = where it meets the wire. */
export function Bulb({ x, y, i }: { x: number; y: number; i: number }) {
  const color = BULBS[i % BULBS.length];
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-2.2" y="-1" width="4.4" height="5" rx="1.2" fill="#24523B" />
      <ellipse cx="0" cy="9" rx="4" ry="6" fill={color} opacity="0.35" />
      <g className="xmas-bulb" style={{ "--i": i } as CSSProperties}>
        <circle cx="0" cy="9" r="13" fill={color} opacity="0.16" />
        <circle cx="0" cy="9" r="8" fill={color} opacity="0.22" />
        <ellipse cx="0" cy="9" rx="4" ry="6" fill={color} />
        <ellipse cx="-1.2" cy="7" rx="1" ry="2" fill="#fff" opacity="0.7" />
      </g>
    </g>
  );
}

/** Glass ball; origin = top of its cap. */
export function Bauble({ r = 16, color = RED, band = GOLD, transform }: PieceProps & { r?: number; color?: string; band?: string }) {
  const cy = r + 5;
  return (
    <g transform={transform}>
      <circle cx="0" cy={cy} r={r} fill={color} />
      <path d={`M${-r} ${cy} Q0 ${cy + r * 0.5} ${r} ${cy}`} fill="none" stroke={band} strokeWidth={r * 0.16} />
      <path d={`M${-r * 0.94} ${cy - r * 0.34} Q0 ${cy + r * 0.16} ${r * 0.94} ${cy - r * 0.34}`} fill="none" stroke={band} strokeWidth={r * 0.07} />
      <path d={`M${r * 0.5} ${cy + r * 0.86} A${r} ${r} 0 0 0 ${r} ${cy}`} fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth={r * 0.2} />
      <ellipse cx={-r * 0.38} cy={cy - r * 0.45} rx={r * 0.2} ry={r * 0.32} fill="#fff" opacity="0.55" transform={`rotate(30 ${-r * 0.38} ${cy - r * 0.45})`} />
      <rect x={-r * 0.22} y="0" width={r * 0.44} height="6" rx="1.5" fill="#D9B65F" />
    </g>
  );
}

/** Candy cane, 30 × 64; origin = bottom of the stick. */
export function CandyCane({ transform }: PieceProps) {
  const d = "M0 0 V-46 A11 11 0 0 1 22 -46 V-40";
  return (
    <g transform={transform} fill="none" strokeLinecap="round">
      <path d={d} stroke="#8E2A22" strokeOpacity="0.35" strokeWidth="10.5" />
      <path d={d} stroke={WHITE} strokeWidth="9" />
      <path d={d} stroke={RED} strokeWidth="9" strokeLinecap="butt" strokeDasharray="6 7" />
      <path d={d} stroke="#fff" strokeOpacity="0.45" strokeWidth="1.6" transform="translate(-2 0)" />
    </g>
  );
}

/** Wrapped box; origin = bottom-left corner. Lid and treat react to data-open on the group. */
export function GiftBox({
  w,
  h,
  color,
  ribbon = GOLD,
  open = false,
  onClick,
  transform,
}: PieceProps & { w: number; h: number; color: string; ribbon?: string; open?: boolean; onClick?: () => void }) {
  const lid = Math.min(14, h * 0.24);
  const cx = w / 2;
  return (
    <g transform={transform} onClick={onClick} className={onClick ? "cursor-pointer" : undefined}>
      <g data-open={open}>
        {onClick && (
          <g className="xmas-treat">
            <circle cx={cx} cy={-h - 50} r="26" fill={GOLD} opacity="0.2" />
            <Star5 x={cx} y={-h - 50} r={15} />
          </g>
        )}
        <rect x="0" y={-h} width={w} height={h} rx="3" fill={color} />
        <rect x={w * 0.72} y={-h} width={w * 0.28} height={h} rx="3" fill="#000" opacity="0.1" />
        <rect x={cx - w * 0.08} y={-h} width={w * 0.16} height={h} fill={ribbon} />
        <g className="xmas-lid">
          <path d={`M${cx} ${-h} C${cx - 24} ${-h - 24} ${cx - 30} ${-h - 2} ${cx} ${-h} C${cx + 24} ${-h - 24} ${cx + 30} ${-h - 2} ${cx} ${-h}`} fill={ribbon} stroke="#000" strokeOpacity="0.15" />
          <rect x="-4" y={-h} width={w + 8} height={lid} rx="3" fill={color} />
          <rect x="-4" y={-h} width={w + 8} height={lid} rx="3" fill="#fff" opacity="0.14" />
          <rect x={cx - w * 0.08} y={-h} width={w * 0.16} height={lid} fill={ribbon} />
          <circle cx={cx} cy={-h - 1} r="4.5" fill={ribbon} stroke="#000" strokeOpacity="0.15" />
        </g>
      </g>
    </g>
  );
}

export function Star5({ x, y, r }: { x: number; y: number; r: number }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 === 0 ? r : r * 0.45;
    return `${(x + Math.cos(a) * k).toFixed(2)},${(y + Math.sin(a) * k).toFixed(2)}`;
  }).join(" ");
  return <polygon points={points} fill="#FFD36B" stroke="#E0A030" strokeWidth="1" strokeLinejoin="round" />;
}

/** Knitted stocking, 40 × 66; origin = top-left of the cuff. */
export function Stocking({ color, accent = WHITE, transform }: PieceProps & { color: string; accent?: string }) {
  return (
    <g transform={transform}>
      <g className="xmas-stocking">
        <path d="M5 0 q-5 -9 3 -9" fill="none" stroke="#8B5E34" strokeWidth="1.6" />
        <path d="M3 8 H25 V36 C25 41 29 43 33 45 C42 49 40 62 30 62 H16 C7 62 3 56 3 47 Z" fill={color} />
        <path d="M31 44.2 C42 48 41 62 30 62 H27 C24 55 26 47 31 44.2Z" fill={accent} opacity="0.9" />
        <path d="M3 42 C10 43 13 51 9 59 C5 56 3 52 3 47Z" fill={accent} opacity="0.9" />
        <path d="M3 21 H25 M3 30 H25" stroke={accent} strokeWidth="2" strokeDasharray="2.5 2.5" opacity="0.8" />
        <rect x="0" y="0" width="28" height="12" rx="6" fill={WHITE} />
      </g>
    </g>
  );
}

/** Holly: two leaves and three berries; origin = centre of the berries. */
export function Holly({ transform }: PieceProps) {
  const leaf = "M0 0 C4 -8 9 -5 12 -10 C15 -6 20 -9 24 -6 C23 -1 26 2 22 5 C17 3 15 8 10 5 C6 8 3 4 0 0Z";
  return (
    <g transform={transform}>
      <path d={leaf} fill="#2F6E4B" transform="rotate(-8)" />
      <path d={leaf} fill="#24573B" transform="scale(-1 1) rotate(-8)" />
      <path d="M3 0 L20 -3 M-3 0 L-20 -3" stroke="#8FC2A0" strokeOpacity="0.5" strokeWidth="0.9" />
      {[[-3.5, 1], [3.5, 1], [0, -4.5]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r="3.6" fill={RED} />
          <circle cx={x - 1} cy={y - 1.2} r="0.9" fill="#fff" opacity="0.7" />
        </g>
      ))}
    </g>
  );
}

/** Pine rope along an SVG path: dark core with two layers of "needles". */
export function PineRope({ d, width = 16 }: { d: string; width?: number }) {
  return (
    <g fill="none">
      <path d={d} stroke="#17402C" strokeWidth={width * 0.5} strokeLinecap="round" />
      <path d={d} stroke="#24573B" strokeWidth={width} strokeDasharray="1.6 2.2" />
      <path d={d} stroke="#3C8159" strokeWidth={width * 0.7} strokeDasharray="1.2 3.4" strokeDashoffset="1.8" />
    </g>
  );
}

/** Red ribbon bow; origin = the knot. */
export function Bow({ transform, color = RED }: PieceProps & { color?: string }) {
  return (
    <g transform={transform}>
      <path d="M0 0 L-9 24 L-3 21 L1 27 L4 2Z M0 0 L9 24 L4 21 L0 27Z" fill="#9E2B23" />
      <path d="M0 0 C-12 -16 -28 -12 -24 1 C-22 12 -8 8 0 0 C12 -16 28 -12 24 1 C22 12 8 8 0 0Z" fill={color} />
      <path d="M-4 -1 C-12 -8 -18 -6 -19 0 M4 -1 C12 -8 18 -6 19 0" stroke="#000" strokeOpacity="0.2" fill="none" strokeWidth="1.5" />
      <circle r="5" fill={color} stroke="#000" strokeOpacity="0.18" />
    </g>
  );
}
