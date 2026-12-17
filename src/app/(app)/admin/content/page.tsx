import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { LANGS, isLang } from "@/lib/i18n/dictionaries";
import { mergeProduct } from "@/lib/content";
import { formatDate, formatTime } from "@/lib/date";
import { ContentForm } from "./content-form";

type Props = { searchParams: Promise<{ lang?: string; status?: string }> };

export default async function AdminContentPage({ searchParams }: Props) {
  const { lang: uiLang, t } = await getI18n();
  const { lang: requested, status } = await searchParams;
  const lang = isLang(requested) ? requested : uiLang;

  const supabase = await createClient();
  const { data } = await supabase.from("site_content").select("product, updated_at").eq("lang", lang).maybeSingle();
  const product = mergeProduct(lang, data?.product);
  const updatedAt = data?.updated_at ? new Date(data.updated_at as string) : null;

  return (
    <section className="card p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-slate-900">{t.admin.contentTitle}</h2>
          <p className="mt-1 text-sm text-slate-500">{t.admin.contentHint}</p>
          {updatedAt && (
            <p className="mt-1 text-xs text-slate-400">
              {t.admin.lastUpdated}: {formatDate(updatedAt, uiLang)} {formatTime(updatedAt)} UTC
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{t.admin.contentLang}</span>
          <div className="inline-flex rounded-full bg-slate-50 p-1 ring-1 ring-slate-100">
            {LANGS.map((l) => (
              <a
                key={l}
                href={`/admin/content?lang=${l}`}
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                  l === lang ? "bg-white text-brand-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {l}
              </a>
            ))}
          </div>
        </div>
      </div>

      {status === "saved" && <p className="mb-5 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{t.admin.contentSaved}</p>}
      {status === "reset" && <p className="mb-5 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{t.admin.contentReset}</p>}

      {/* key → form reloads its values after switching language, saving or resetting */}
      <ContentForm key={`${lang}-${data?.updated_at ?? "default"}`} lang={lang} product={product} />
    </section>
  );
}
