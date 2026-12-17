"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { LANGS } from "@/lib/i18n/dictionaries";
import { setLanguage } from "@/lib/i18n/actions";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t.nav.language}
      className={`inline-flex rounded-full bg-slate-50 p-1 ring-1 ring-slate-100 ${pending ? "opacity-60" : ""} ${className}`}
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          disabled={pending || l === lang}
          aria-pressed={l === lang}
          onClick={() =>
            startTransition(async () => {
              await setLanguage(l);
              router.refresh();
            })
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase transition ${
            l === lang ? "bg-white text-brand-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
