import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { getDictionary, Locale } from "@/lib/dictionary";
import { SITE_URL } from "@/lib/site-url";
import { TEMPLATE_INIT_SCRIPT } from "@/templates/template-script";
import { TemplateAttribute } from "@/templates/TemplateAttribute";
import "../globals.css";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  
  return {
    metadataBase: SITE_URL,
    title: dict.metadata.title,
    description: dict.metadata.description,
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", vi: "/vi", "x-default": "/en" },
    },
    // og:image / twitter:image come from opengraph-image.tsx in this folder
    openGraph: {
      type: "website",
      url: `/${locale}`,
      siteName: dict.profile.name,
      locale: locale === "vi" ? "vi_VN" : "en_US",
      title: dict.metadata.title,
      description: dict.metadata.description,
    },
    twitter: {
      card: "summary_large_image",
      title: dict.metadata.title,
      description: dict.metadata.description,
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps) {
  const { locale } = await params;

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className="antialiased selection:bg-accent-light selection:text-bg-light dark:selection:bg-accent-dark dark:selection:text-bg-dark"
        suppressHydrationWarning
      >
        {/* Applies <html data-template> before first paint (template palette, no flash) */}
        <script dangerouslySetInnerHTML={{ __html: TEMPLATE_INIT_SCRIPT }} />
        <TemplateAttribute />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
