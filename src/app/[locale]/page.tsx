import { HomeView } from "@/components/HomeView";
import { getDictionary } from "@/lib/dictionary";

// Only /en and /vi exist; any other first segment (e.g. /fr) is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: "vi" }, { locale: "en" }];
}

export default async function Home() {
  // Both languages ship with the page so switching is instant (see lib/locale.ts).
  const [en, vi] = await Promise.all([getDictionary("en"), getDictionary("vi")]);
  return <HomeView dicts={{ en, vi }} />;
}
