"use client";

import { useEffect, useState } from "react";
import { formatDate, formatTime } from "@/lib/date";
import { useI18n } from "@/lib/i18n/client";

/**
 * Renders a date in the viewer's own time zone. Rendered after mount so the
 * server (UTC on Vercel) and the browser don't disagree during hydration.
 */
export function LocalDateTime({ iso, endIso, dateOnly }: { iso: string; endIso?: string; dateOnly?: boolean }) {
  const { lang, t } = useI18n();
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const start = new Date(iso);
    if (dateOnly) return setText(formatDate(start, lang));
    let s = `${formatDate(start, lang)} ${t.calendar.at} ${formatTime(start)}`;
    if (endIso) s += ` – ${formatTime(new Date(endIso))}`;
    setText(s);
  }, [iso, endIso, dateOnly, lang, t]);

  return <span suppressHydrationWarning>{text ?? "…"}</span>;
}
