"use client";

import { useEffect, useState } from "react";
import { formatDate, formatTime } from "@/lib/date";

/**
 * Renders a date in the viewer's own time zone. Rendered after mount so the
 * server (UTC on Vercel) and the browser don't disagree during hydration.
 */
export function LocalDateTime({ iso, endIso, dateOnly }: { iso: string; endIso?: string; dateOnly?: boolean }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const start = new Date(iso);
    if (dateOnly) return setText(formatDate(start));
    let t = `${formatDate(start)} u ${formatTime(start)}`;
    if (endIso) t += ` – ${formatTime(new Date(endIso))}`;
    setText(t);
  }, [iso, endIso, dateOnly]);

  return <span suppressHydrationWarning>{text ?? "…"}</span>;
}
