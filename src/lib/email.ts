// Sends emails through Resend's REST API (https://resend.com) — no extra npm package.
// Without RESEND_API_KEY the email is printed to the server console instead,
// so the whole flow can be tested locally without an email account.
import { headers } from "next/headers";
import { dictionaries, isLang, type Lang } from "./i18n/dictionaries";
import { toYMD } from "./date";

type Person = { first_name: string; last_name: string; email: string; lang?: string | null } | null;

export type EmailAppointment = {
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  doctor_note: string | null;
  patient: Person;
  doctor: Person;
};

/** Select string with the fields emails need. */
export const EMAIL_APPOINTMENT_SELECT =
  "title, description, starts_at, ends_at, doctor_note, patient:profiles!appointments_patient_id_fkey(first_name, last_name, email, lang), doctor:profiles!appointments_doctor_id_fkey(first_name, last_name, email, lang)";

const TIME_ZONE = process.env.APP_TIMEZONE || "Europe/Belgrade";
const FROM = process.env.EMAIL_FROM || "Paripovic Medic <onboarding@resend.dev>";

async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`\n📧 [email — RESEND_API_KEY not set, not sent]\nTo: ${to}\nSubject: ${subject}\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}\n`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to, subject, html }),
    });
    if (!res.ok) console.error("[email] Resend error", res.status, await res.text());
  } catch (e) {
    // Never break the booking because an email failed.
    console.error("[email] failed", e);
  }
}

/* ---------------- helpers ---------------- */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const name = (p: Person) => (p ? `${p.first_name} ${p.last_name}`.trim() : "—");
const drName = (p: Person) => (p ? `Dr. ${name(p)}` : "—");
const langOf = (p: Person): Lang => (isLang(p?.lang) ? p!.lang as Lang : "sr");
const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

function formatWhen(a: EmailAppointment, lang: Lang) {
  const locale = lang === "en" ? "en-GB" : "sr-Latn-RS";
  const start = new Date(a.starts_at);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: TIME_ZONE }).format(start);
  const time = (d: Date) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TIME_ZONE }).format(d);
  return { date, full: `${date}, ${time(start)} – ${time(new Date(a.ends_at))}` };
}

async function appUrl(path: string) {
  const base = process.env.APP_URL || (await headers()).get("origin") || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}${path}`;
}

function layout(lang: Lang, heading: string, intro: string, rows: [string, string][], link: string) {
  const t = dictionaries[lang].email;
  return `<!doctype html><html><body style="margin:0;background:#f4f5f9;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1e293b">
<div style="max-width:520px;margin:24px auto;background:#fff;border-radius:20px;padding:28px">
  <p style="margin:0 0 4px;color:#4f6ef7;font-weight:600">Paripovic Medic</p>
  <h1 style="margin:0 0 12px;font-size:20px">${esc(heading)}</h1>
  <p style="margin:0 0 20px;color:#475569">${esc(intro)}</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px">
    ${rows.map(([k, v]) => `<tr><td style="padding:8px 0;color:#64748b;width:120px;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;font-weight:500">${esc(v)}</td></tr>`).join("")}
  </table>
  <a href="${esc(link)}" style="display:inline-block;margin-top:24px;background:#4f6ef7;color:#fff;text-decoration:none;padding:10px 20px;border-radius:999px;font-size:14px">${esc(t.open)}</a>
  <p style="margin:24px 0 0;color:#94a3b8;font-size:12px">${esc(t.footer)}</p>
</div></body></html>`;
}

/* ---------------- emails ---------------- */

/** To the doctor: a patient requested (or re-timed) an appointment. */
export async function emailDoctorRequest(a: EmailAppointment, kind: "new" | "reschedule" = "new") {
  if (!a.doctor?.email) return;
  const lang = langOf(a.doctor);
  const t = dictionaries[lang].email;
  const when = formatWhen(a, lang);
  const vars = { patient: name(a.patient) };
  const rows: [string, string][] = [
    [t.title, a.title],
    [t.when, when.full],
    [t.patient, `${name(a.patient)} (${a.patient?.email ?? ""})`],
  ];
  if (a.description) rows.push([t.description, a.description]);

  await sendEmail({
    to: a.doctor.email,
    subject: fill(kind === "new" ? t.requestSubject : t.rescheduleSubject, vars),
    html: layout(lang, t.requestHeading, fill(kind === "new" ? t.requestBody : t.rescheduleBody, vars), rows,
      await appUrl(`/appointment?week=${toYMD(new Date(a.starts_at))}`)),
  });
}

/** To the patient: the doctor accepted or declined the request. */
export async function emailPatientDecision(a: EmailAppointment, decision: "approved" | "declined") {
  if (!a.patient?.email) return;
  const lang = langOf(a.patient);
  const t = dictionaries[lang].email;
  const when = formatWhen(a, lang);
  const vars = { doctor: drName(a.doctor), date: when.date };
  const rows: [string, string][] = [
    [t.title, a.title],
    [t.when, when.full],
    [t.doctor, drName(a.doctor)],
  ];
  if (a.doctor_note) rows.push([t.note, a.doctor_note]);

  const approved = decision === "approved";
  await sendEmail({
    to: a.patient.email,
    subject: fill(approved ? t.approvedSubject : t.declinedSubject, vars),
    html: layout(lang, approved ? t.approvedHeading : t.declinedHeading, fill(approved ? t.approvedBody : t.declinedBody, vars), rows,
      await appUrl(approved ? `/appointment?week=${toYMD(new Date(a.starts_at))}` : "/appointment")),
  });
}
