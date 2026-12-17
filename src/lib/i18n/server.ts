import { cookies, headers } from "next/headers";
import { cache } from "react";
import { DEFAULT_LANG, LANG_COOKIE, dictionaries, isLang, type Lang } from "./dictionaries";

/** Language from the cookie; first visit falls back to the browser's language. */
export const getLang = cache(async (): Promise<Lang> => {
  const fromCookie = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(fromCookie)) return fromCookie;

  const accept = (await headers()).get("accept-language")?.toLowerCase() ?? "";
  if (/^(sr|hr|bs|me)/.test(accept)) return "sr";
  if (accept.startsWith("en")) return "en";
  return DEFAULT_LANG;
});

export async function getI18n() {
  const lang = await getLang();
  return { lang, t: dictionaries[lang] };
}
