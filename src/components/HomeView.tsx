"use client";

import { Hero } from "@/components/hero";
import { CVContainer } from "@/components/CVContainer";
import { ExperienceCard } from "@/components/ExperienceCard";
// import { ProjectSection } from "@/components/ProjectSection";
import { SkillsSection } from "@/components/SkillsSection";
import { EducationTimeline } from "@/components/EducationTimeline";
import { Contact } from "@/components/contact";
import { StickyNav } from "@/components/StickyNav";
import { BackToTop } from "@/components/BackToTop";
import { AmbientParticles } from "@/components/effects/AmbientParticles";
import { CommandPalette } from "@/components/CommandPalette";
import { SeasonDivider } from "@/components/SeasonDivider";
import { CozyCorner } from "@/components/xmas/CozyCorner";
import { ConsoleGreeting } from "@/components/ConsoleGreeting";

import { CV_URL } from "@/lib/links";
import type { Dictionary, Locale } from "@/lib/dictionary";
import { useLocale, useLocaleSync } from "@/lib/locale";

/** The whole page. Stays mounted across language switches; only `dict` changes. */
export function HomeView({ dicts }: { dicts: Record<Locale, Dictionary> }) {
  const locale = useLocale();
  const dict = dicts[locale];
  useLocaleSync(locale, dict.metadata.title);

  return (
    <>
      {/* ── Template ambient particles (snow / blossoms): first in DOM so all content paints above it ── */}
      <AmbientParticles />

      {/* ── Persistent floating UI (outside scroll containers) ── */}
      <StickyNav dict={dict} />
      <BackToTop />
      <CommandPalette dict={dict} />
      <ConsoleGreeting email={dict.footer.email} cvUrl={CV_URL} />

      {/* ── Entry Phase: 3D Hero (full viewport) ── */}
      <Hero dict={dict} />

      {/* ── The Living CV: glassmorphic CV sheet ── */}
      <main className="relative bg-neutral-50/50 dark:bg-neutral-950/50 bg-grid-overlay min-h-screen">
        <CVContainer>
          {/* 1. Work Experience with expandable mini-dashboard */}
          <ExperienceCard dict={dict} />
          <SeasonDivider />

          {/* 2. Projects with unique interactive visualizations */}
          {/* <ProjectSection dict={dict} /> */}

          {/* 3. Skills: grouped grid */}
          <SkillsSection dict={dict} />
          <SeasonDivider />

          {/* 4. Education with scroll-triggered timeline */}
          <EducationTimeline dict={dict} />
        </CVContainer>

        {/* Fireplace scene (Christmas template only) */}
        <CozyCorner dict={dict} />

        {/* 5. Contact footer (outside the CV sheet, full width) */}
        <Contact dict={dict} />
      </main>
    </>
  );
}
