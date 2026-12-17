"use client";

import { useActionState, useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { Dict, Lang } from "@/lib/i18n/dictionaries";
import type { ActionState } from "@/lib/types";
import { resetContent, saveContent } from "../actions";

export function ContentForm({ lang, product }: { lang: Lang; product: Dict["product"] }) {
  const { t } = useI18n();
  const [state, action, saving] = useActionState(saveContent, undefined);
  const [resetState, setResetState] = useState<ActionState>();
  const [resetting, startReset] = useTransition();
  const result = resetState ?? state;

  return (
    <form action={action} className="space-y-6" onSubmit={() => setResetState(undefined)}>
      <input type="hidden" name="lang" value={lang} />

      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t.admin.eyebrow} name="eyebrow" value={product.eyebrow} />
        <Field label={t.admin.heading} name="title" value={product.title} />
        <Field label={t.admin.intro} name="intro" value={product.intro} multiline className="md:col-span-2" />
        <Field label={t.admin.cta} name="cta" value={product.cta} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {product.sections.map((s, i) => (
          <fieldset key={i} className="space-y-3 rounded-2xl bg-slate-50 p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {t.admin.section} {i + 1}
            </legend>
            <Field label={t.admin.sectionTitle} name={`section_title_${i}`} value={s.title} />
            <Field label={t.admin.sectionBody} name={`section_body_${i}`} value={s.body} multiline />
          </fieldset>
        ))}
      </div>

      <div className="space-y-3">
        <Field label={t.admin.stepsTitle} name="stepsTitle" value={product.stepsTitle} />
        <div className="grid gap-4 md:grid-cols-3">
          {product.steps.map((step, i) => (
            <Field key={i} label={`${t.admin.step} ${i + 1}`} name={`step_${i}`} value={step} />
          ))}
        </div>
      </div>

      <Field label={t.admin.disclaimer} name="disclaimer" value={product.disclaimer} multiline />

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
        <button type="submit" disabled={saving || resetting} className="btn-primary">
          {saving ? t.profile.saving : t.admin.saveContent}
        </button>
        <button
          type="button"
          disabled={saving || resetting}
          onClick={() => {
            if (!confirm(t.admin.confirmReset)) return;
            startReset(async () => setResetState(await resetContent(lang)));
          }}
          className="btn-ghost"
        >
          {t.admin.resetContent}
        </button>
        {result?.error && <span className="text-sm text-red-600">{result.error}</span>}
      </div>
    </form>
  );
}

function Field({
  label, name, value, multiline, className = "",
}: { label: string; name: string; value: string; multiline?: boolean; className?: string }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>{label}</label>
      {multiline ? (
        <textarea id={name} name={name} defaultValue={value} rows={3} className="input resize-y" />
      ) : (
        <input id={name} name={name} defaultValue={value} className="input" />
      )}
    </div>
  );
}
