import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getDictionary, Locale } from "@/lib/dictionary";

export const alt = "Le Xuan Thanh | Frontend Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return [{ locale: "vi" }, { locale: "en" }];
}

// Bundled font: the default one lacks some Vietnamese glyphs.
const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { profile, experience } = await getDictionary(locale as Locale);
  const [medium, extraBold] = await Promise.all([
    font("PlusJakartaSans-Medium.ttf"),
    font("PlusJakartaSans-ExtraBold.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #090A0C 55%, #1B2621 100%)",
          color: "#E2E8F0",
          fontFamily: "Plus Jakarta Sans",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>
          {profile.name}
          <span style={{ color: "#9DB3A7" }}>.</span>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.2, letterSpacing: -2 }}>
          {profile.headline.line1}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30 }}>
          <span style={{ color: "#9DB3A7" }}>{experience.role}</span>
          <span style={{ color: "#94A3B8" }}>React · TypeScript · Next.js</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Plus Jakarta Sans", data: medium, weight: 500, style: "normal" },
        { name: "Plus Jakarta Sans", data: extraBold, weight: 800, style: "normal" },
      ],
    }
  );
}
