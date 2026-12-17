import type { Dict, Lang } from "./i18n/dictionaries";
import { dictionaries } from "./i18n/dictionaries";

type Product = Dict["product"];

const text = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim() ? value : fallback;

/**
 * Dashboard text = defaults from the dictionary, overridden by whatever the admin
 * saved in the site_content table. Empty fields keep the default.
 */
export function mergeProduct(lang: Lang, saved: unknown): Product {
  const base = dictionaries[lang].product;
  const s = (saved && typeof saved === "object" ? saved : {}) as Partial<Record<keyof Product, unknown>>;
  const sections = Array.isArray(s.sections) ? s.sections : [];
  const steps = Array.isArray(s.steps) ? s.steps : [];

  return {
    eyebrow: text(s.eyebrow, base.eyebrow),
    title: text(s.title, base.title),
    intro: text(s.intro, base.intro),
    sections: base.sections.map((def, i) => {
      const sec = (sections[i] ?? {}) as { title?: unknown; body?: unknown };
      return { title: text(sec.title, def.title), body: text(sec.body, def.body) };
    }),
    stepsTitle: text(s.stepsTitle, base.stepsTitle),
    steps: base.steps.map((def, i) => text(steps[i], def)),
    cta: text(s.cta, base.cta),
    disclaimer: text(s.disclaimer, base.disclaimer),
  };
}
