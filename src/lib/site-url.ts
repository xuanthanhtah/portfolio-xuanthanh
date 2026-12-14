/**
 * Absolute origin for metadata (Open Graph image, canonical, hreflang).
 * NEXT_PUBLIC_SITE_URL overrides it; on Vercel the project's production domain
 * is picked up automatically.
 */
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ??
    (vercelDomain ? `https://${vercelDomain}` : "https://portfolio-xuanthanh.vercel.app")
);
