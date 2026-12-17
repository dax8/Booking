import type { Appointment } from "@/lib/types";
import { STATUS_BADGE, STATUS_LABEL, doctorName, fullName } from "@/lib/format";
import { LocalDateTime } from "@/components/local-date";

export function HistoryTable({ appointments, show }: { appointments: Appointment[]; show: "doctor" | "patient" }) {
  if (appointments.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">Još nema zakazanih termina.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            <th className="py-3 pr-4 font-medium">Datum i vreme</th>
            <th className="py-3 pr-4 font-medium">Termin</th>
            <th className="py-3 pr-4 font-medium">{show === "doctor" ? "Doktor" : "Pacijent"}</th>
            <th className="py-3 font-medium">Status</th>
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
              </td>
              <td className="py-3 pr-4 text-slate-600">
                {show === "doctor" ? doctorName(a.doctor) : fullName(a.patient)}
              </td>
              <td className="py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[a.status]}`}>
                  {STATUS_LABEL[a.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
