"use client";

/**
 * Couplets (câu đối) — two vertical red scrolls framing the hero (tet template).
 * Desktop xl+ only; the hero widens its side padding (xl:px-28) to make room. They unroll from the top on load.
 * Text comes from the dictionary (vi: classic wishes, en: translated).
 */

import { motion, useReducedMotion } from "framer-motion";

function Scroll({ words, side, delay }: { words: string[]; side: "left" | "right"; delay: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      initial={reduce ? false : { scaleY: 0, opacity: 0 }}
      animate={{ scaleY: 1, opacity: 1 }}
      transition={{ duration: 1.2, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`hidden xl:flex absolute top-1/2 -translate-y-1/2 ${side === "left" ? "left-4" : "right-4"} z-0 origin-top flex-col items-center select-none pointer-events-none`}
    >
      {/* top rod */}
      <span className="block w-[4.5rem] h-2 rounded-full bg-gradient-to-r from-[#7a4a12] via-[#E8B83A] to-[#7a4a12] shadow-sm" />
      <div className="relative w-14 py-5 flex flex-col items-center gap-3 bg-gradient-to-b from-[#B30D27] to-[#8E0B20] border-x-2 border-[#E8B83A]/70 shadow-[0_10px_30px_-10px_rgba(142,11,32,0.6)]">
        {/* inner gold frame */}
        <span className="absolute inset-1 border border-[#E8B83A]/35 pointer-events-none" />
        {words.map((w, i) => (
          <span
            key={i}
            className="relative font-serif font-bold text-[13px] leading-none text-[#F6D77A] [text-shadow:0_0_8px_rgba(246,215,122,0.35)] whitespace-nowrap"
          >
            {w}
          </span>
        ))}
      </div>
      {/* bottom rod */}
      <span className="block w-[4.5rem] h-2 rounded-full bg-gradient-to-r from-[#7a4a12] via-[#E8B83A] to-[#7a4a12] shadow-sm" />
    </motion.div>
  );
}

export function Couplets({ left, right }: { left: string[]; right: string[] }) {
  return (
    <>
      <Scroll words={left} side="left" delay={0.4} />
      <Scroll words={right} side="right" delay={0.55} />
    </>
  );
}
