import { LOCALE_COOKIE, type Locale } from "./routing";

/** Browser-only. Saves the language choice in one small functional cookie for 1 year. No tracking. */
export function saveLocaleChoice(locale: Locale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}
