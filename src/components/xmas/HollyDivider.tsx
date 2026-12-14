/** HollyDivider — candy canes and holly between CV sections (xmas template, see SeasonDivider). */

import { CandyCane, Holly } from "./ornaments";

export function HollyDivider() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 px-8 py-2 text-[#2F6B4F] dark:text-[#F2B36B]">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-current opacity-40" />
      <svg width="132" height="48" viewBox="0 0 132 48" className="shrink-0">
        <CandyCane transform="translate(36 45) rotate(-14) scale(0.66)" />
        <CandyCane transform="translate(96 45) scale(-1 1) rotate(-14) scale(0.66)" />
        <Holly transform="translate(66 29) scale(0.95)" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-current opacity-40" />
    </div>
  );
}
