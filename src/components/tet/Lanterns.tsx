"use client";

/**
 * Lanterns — red paper lanterns hanging from the top of the hero (tet template).
 *
 * The swinging itself (idle, scroll wind, hover kick) lives in ui/swing.
 */

import { useId } from "react";
import { Swing, useScrollTilt, type SwingSpec } from "@/components/ui/swing";

const LANTERNS: SwingSpec[] = [
  { left: "24%", scale: 0.72, cord: 6, delay: 0, className: "hidden sm:block" },
  { left: "42%", scale: 0.88, cord: 0, delay: 1.1 },
  { left: "61%", scale: 0.66, cord: 14, delay: 0.5, className: "hidden md:block" },
];

function LanternSvg({ id }: { id: string }) {
  return (
    <svg width="56" height="104" viewBox="0 0 56 104" aria-hidden="true" className="block overflow-visible">
      <defs>
        <radialGradient id={`${id}-body`} cx="40%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#FF4D4D" />
          <stop offset="55%" stopColor="#D0142C" />
          <stop offset="100%" stopColor="#7E0718" />
        </radialGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFB347" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFB347" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" x2="1">
          <stop offset="0%" stopColor="#B7841C" />
          <stop offset="50%" stopColor="#F6D77A" />
          <stop offset="100%" stopColor="#B7841C" />
        </linearGradient>
      </defs>

      {/* cord */}
      <line x1="28" y1="0" x2="28" y2="12" stroke="#B7841C" strokeWidth="1.4" />
      {/* warm glow (stronger in dark mode) */}
      <ellipse cx="28" cy="46" rx="34" ry="34" fill={`url(#${id}-glow)`} className="opacity-50 dark:opacity-100" />
      {/* top cap */}
      <rect x="17" y="12" width="22" height="7" rx="2" fill={`url(#${id}-gold)`} />
      {/* body */}
      <ellipse cx="28" cy="45" rx="25" ry="27" fill={`url(#${id}-body)`} />
      {/* ribs */}
      <g fill="none" stroke="#7E0718" strokeOpacity="0.55" strokeWidth="1">
        <ellipse cx="28" cy="45" rx="17" ry="27" />
        <ellipse cx="28" cy="45" rx="8" ry="27" />
        <line x1="28" y1="18" x2="28" y2="72" />
      </g>
      {/* gold bands */}
      <path d="M8 31 Q28 25 48 31" fill="none" stroke="#E8B83A" strokeOpacity="0.8" strokeWidth="1.2" />
      <path d="M8 59 Q28 65 48 59" fill="none" stroke="#E8B83A" strokeOpacity="0.8" strokeWidth="1.2" />
      {/* highlight */}
      <ellipse cx="19" cy="36" rx="5" ry="10" fill="#fff" opacity="0.14" />
      {/* bottom cap */}
      <rect x="19" y="70" width="18" height="6" rx="2" fill={`url(#${id}-gold)`} />
      {/* tassel */}
      <circle cx="28" cy="80" r="2.4" fill="#E8B83A" />
      <g stroke="#D0142C" strokeWidth="1.2" strokeLinecap="round">
        {[-4, -2, 0, 2, 4].map((dx) => (
          <line key={dx} x1={28 + dx * 0.4} y1="82" x2={28 + dx} y2="102" />
        ))}
      </g>
    </svg>
  );
}

export function Lanterns({ hint }: { hint: string }) {
  const id = useId().replace(/:/g, "");
  const scrollTilt = useScrollTilt();

  return (
    <div className="absolute inset-x-0 top-0 h-0 z-30 pointer-events-none" title={hint}>
      {LANTERNS.map((spec, i) => (
        <Swing key={spec.left} spec={spec} scrollTilt={scrollTilt} cordColor="#B7841C">
          <LanternSvg id={`${id}-${i}`} />
        </Swing>
      ))}
    </div>
  );
}
