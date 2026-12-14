/** Remember the visitor's language; next.config.ts reads it when redirecting "/". */
export function rememberLocale(locale: string) {
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}
