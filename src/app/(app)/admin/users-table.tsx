"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { formatDate } from "@/lib/date";
import { fullName, initials } from "@/lib/format";
import type { Profile, Role } from "@/lib/types";
import { updateUser, type UserPatch } from "./actions";

const ROLES: Role[] = ["patient", "doctor", "admin"];

export function UsersTable({ users, meId, compact }: { users: Profile[]; meId: string; compact?: boolean }) {
  const { t, lang } = useI18n();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  const roleLabel: Record<Role, string> = { patient: t.nav.patientRole, doctor: t.nav.doctor, admin: t.nav.admin };

  function run(userId: string, patch: UserPatch, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    setError(undefined);
    setPendingId(userId);
    startTransition(async () => {
      const res = await updateUser(userId, patch);
      if (res?.error) setError(res.error);
      setPendingId(null);
    });
  }

  return (
    <div>
      {error && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              <th className="py-3 pr-4 font-medium">{t.admin.name}</th>
              {!compact && <th className="py-3 pr-4 font-medium">{t.admin.role}</th>}
              {compact && <th className="py-3 pr-4 font-medium">{t.profile.specialty}</th>}
              <th className="py-3 pr-4 font-medium">{t.admin.status}</th>
              <th className="py-3 pr-4 font-medium">{t.admin.registered}</th>
              <th className="py-3 text-right font-medium">{t.admin.actions}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isMe = u.id === meId;
              const busy = pendingId === u.id;
              const isPending = u.role === "doctor" && !u.approved;
              const status = !u.active
                ? { label: t.admin.statusInactive, cls: "bg-slate-100 text-slate-500" }
                : isPending
                  ? { label: t.admin.statusPending, cls: "bg-amber-100 text-amber-800" }
                  : { label: t.admin.statusActive, cls: "bg-emerald-50 text-emerald-700" };

              return (
                <tr key={u.id} className={`border-b border-slate-50 last:border-0 ${busy ? "opacity-50" : ""}`}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                        {initials(u)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {fullName(u)} {isMe && <span className="text-xs font-normal text-slate-400">({t.admin.you})</span>}
                        </p>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>

                  {!compact && (
                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        disabled={isMe || busy}
                        onChange={(e) => run(u.id, { role: e.target.value as Role }, t.admin.confirmRole)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{roleLabel[r]}</option>
                        ))}
                      </select>
                    </td>
                  )}
                  {compact && <td className="py-3 pr-4 text-slate-600">{u.specialty || "—"}</td>}

                  <td className="py-3 pr-4">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.cls}`}>{status.label}</span>
                  </td>
                  <td suppressHydrationWarning className="py-3 pr-4 whitespace-nowrap text-slate-500">{formatDate(new Date(u.created_at), lang)}</td>

                  <td className="py-3">
                    <div className="flex justify-end gap-2">
                      {isPending && (
                        <>
                          <button disabled={busy} onClick={() => run(u.id, { approved: true })} className="btn-primary px-3 py-1.5 text-xs">
                            {t.admin.approve}
                          </button>
                          <button disabled={busy} onClick={() => run(u.id, { role: "patient" })} className="btn-ghost px-3 py-1.5 text-xs">
                            {t.admin.reject}
                          </button>
                        </>
                      )}
                      {!compact && !isMe && (
                        u.active ? (
                          <button
                            disabled={busy}
                            onClick={() => run(u.id, { active: false }, t.admin.confirmDeactivate)}
                            className="btn-ghost px-3 py-1.5 text-xs text-red-600"
                          >
                            {t.admin.deactivate}
                          </button>
                        ) : (
                          <button disabled={busy} onClick={() => run(u.id, { active: true })} className="btn-ghost px-3 py-1.5 text-xs">
                            {t.admin.activate}
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
