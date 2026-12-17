"use client";

import type { Appointment } from "@/lib/types";
import { STATUS_BADGE, doctorName, fullName } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { LocalDateTime } from "@/components/local-date";

export function HistoryTable({ appointments, show }: { appointments: Appointment[]; show: "doctor" | "patient" }) {
  const { t } = useI18n();
  if (appointments.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">{t.history.empty}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            <th className="py-3 pr-4 font-medium">{t.history.dateTime}</th>
            <th className="py-3 pr-4 font-medium">{t.history.appointment}</th>
            <th className="py-3 pr-4 font-medium">{show === "doctor" ? t.history.doctor : t.history.patient}</th>
            <th className="py-3 font-medium">{t.history.status}</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((a) => (
            <tr key={a.id} className="border-b border-slate-50 last:border-0">
              <td className="py-3 pr-4 whitespace-nowrap text-slate-600">
                <LocalDateTime iso={a.starts_at} endIso={a.ends_at} />
              </td>
              <td className="py-3 pr-4">
                <p className="font-medium text-slate-900">{a.title}</p>
                {a.description && <p className="text-xs text-slate-500">{a.description}</p>}
                {a.doctor_note && <p className="mt-1 text-xs text-brand-700">💬 {a.doctor_note}</p>}
              </td>
              <td className="py-3 pr-4 text-slate-600">
                {show === "doctor" ? doctorName(a.doctor) : fullName(a.patient)}
              </td>
              <td className="py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[a.status]}`}>
                  {t.status[a.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
