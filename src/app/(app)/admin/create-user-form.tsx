"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { Role } from "@/lib/types";
import { createUser } from "./actions";

const ROLES: Role[] = ["patient", "doctor", "admin"];

function generatePassword() {
  // No look-alike characters (0/O, 1/l/I) so it's easy to read out loud.
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function CreateUserForm() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createUser, undefined);
  const [role, setRole] = useState<Role>("patient");
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // After a successful create: clear the form for the next user.
  useEffect(() => {
    if (state?.created) {
      formRef.current?.reset();
      setRole("patient");
      setPassword("");
      setCopied(false);
    }
  }, [state]);

  const roleLabel: Record<Role, string> = { patient: t.nav.patientRole, doctor: t.nav.doctor, admin: t.nav.admin };

  if (!open) {
    return (
      <div className="flex justify-end">
        <button onClick={() => setOpen(true)} className="btn-primary">
          <span className="text-lg leading-none">+</span> {t.admin.newUser}
        </button>
      </div>
    );
  }

  return (
    <section className="card p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-slate-900">{t.admin.createUserTitle}</h2>
          <p className="mt-1 text-sm text-slate-500">{t.admin.createUserHint}</p>
        </div>
        <button onClick={() => setOpen(false)} aria-label={t.modal.close} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>

      {state?.created && (
        <div className="mb-5 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
          <p className="font-medium">{t.admin.userCreated}</p>
          <p className="mt-1">{t.admin.credentials}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="rounded-lg bg-white px-3 py-1.5 text-slate-800 ring-1 ring-emerald-200">
              {state.created.email} / {state.created.password}
            </code>
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => {
                navigator.clipboard?.writeText(`${state.created!.email}\n${state.created!.password}`);
                setCopied(true);
              }}
            >
              {copied ? t.admin.copied : t.admin.copy}
            </button>
          </div>
        </div>
      )}

      <form ref={formRef} action={action} className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="cu_first_name">{t.auth.firstName} *</label>
          <input id="cu_first_name" name="first_name" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="cu_last_name">{t.auth.lastName} *</label>
          <input id="cu_last_name" name="last_name" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="cu_email">{t.auth.email} *</label>
          <input id="cu_email" name="email" type="email" required autoComplete="off" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="cu_password">{t.admin.password} * (min. 8)</label>
          <div className="flex gap-2">
            <input
              id="cu_password"
              name="password"
              type="text"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input font-mono"
            />
            <button type="button" onClick={() => setPassword(generatePassword())} className="btn-ghost shrink-0 px-3">
              {t.admin.generate}
            </button>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="cu_role">{t.admin.role}</label>
          <select id="cu_role" name="role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="input">
            {ROLES.map((r) => (
              <option key={r} value={r}>{roleLabel[r]}</option>
            ))}
          </select>
        </div>
        {role === "doctor" ? (
          <div>
            <label className="label" htmlFor="cu_specialty">{t.auth.specialty}</label>
            <input id="cu_specialty" name="specialty" placeholder={t.auth.specialtyPlaceholder} className="input" />
          </div>
        ) : (
          <div className="hidden md:block" />
        )}
        <div>
          <label className="label" htmlFor="cu_dob">{t.auth.dateOfBirth}</label>
          <input id="cu_dob" name="date_of_birth" type="date" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="cu_phone">{t.profile.phone}</label>
          <input id="cu_phone" name="phone" type="tel" className="input" />
        </div>

        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? t.admin.creating : t.admin.createUser}
          </button>
          {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
        </div>
      </form>
    </section>
  );
}
