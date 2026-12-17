"use client";

import { useEffect, useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { CalendarBlock } from "@/lib/types";
import { BLOCK_BADGE, blockPeriod, blockWho } from "@/lib/blocks";
import { deleteBlock } from "../actions";

export function BlockList({ blocks }: { blocks: CalendarBlock[] }) {
  const { t, lang } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  // Dates depend on the viewer's time zone → render after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div>
      {error && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <ul className="divide-y divide-slate-100">
        {blocks.map((b) => (
          <li key={b.id} className={`flex flex-wrap items-center gap-3 py-3 ${busyId === b.id ? "opacity-50" : ""}`}>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${BLOCK_BADGE[b.kind]}`}>{t.blocks.kinds[b.kind]}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-900">{b.title}</p>
              <p className="text-sm text-slate-500">
                {mounted ? blockPeriod(b, lang) : "…"} · {blockWho(b, t)}
              </p>
            </div>
            <button
              disabled={busyId === b.id}
              onClick={() => {
                if (!confirm(t.blocks.confirmRemove)) return;
                setBusyId(b.id);
                setError(undefined);
                startTransition(async () => {
                  const res = await deleteBlock(b.id);
                  if (res?.error) setError(res.error);
                  setBusyId(null);
                });
              }}
              className="btn-ghost px-3 py-1.5 text-xs text-red-600"
            >
              {t.blocks.remove}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
