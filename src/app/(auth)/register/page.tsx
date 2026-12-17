"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { register } from "../actions";
import { useI18n } from "@/lib/i18n/client";

export default function RegisterPage() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(register, undefined);
  const [isDoctor, setIsDoctor] = useState(false);

  if (state?.message) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-slate-900">{t.auth.checkEmailTitle}</h1>
        <p className="mt-2 text-sm text-slate-500">{state.message}</p>
        <Link href="/login" className="btn-primary mt-6">{t.auth.backToLogin}</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-slate-900">{t.auth.registerTitle}</h1>
      <p className="mt-1 text-sm text-slate-500">{t.auth.registerSubtitle}</p>

      <form action={action} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="first_name">{t.auth.firstName} *</label>
            <input id="first_name" name="first_name" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="last_name">{t.auth.lastName} *</label>
            <input id="last_name" name="last_name" required className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="date_of_birth">{t.auth.dateOfBirth}</label>
          <input id="date_of_birth" name="date_of_birth" type="date" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">{t.auth.email} *</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t.auth.passwordMin} *</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50">
          <input
            type="checkbox"
            name="is_doctor"
            checked={isDoctor}
            onChange={(e) => setIsDoctor(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-500"
          />
          <span>
            <span className="block text-sm font-medium text-slate-800">{t.auth.registerAsDoctor}</span>
            <span className="block text-xs text-slate-500">{t.auth.registerAsDoctorHint}</span>
          </span>
        </label>

        {isDoctor && (
          <div>
            <label className="label" htmlFor="specialty">{t.auth.specialty}</label>
            <input id="specialty" name="specialty" placeholder={t.auth.specialtyPlaceholder} className="input" />
          </div>
        )}

        {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>}

        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? t.auth.registering : t.auth.registerButton}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">{t.auth.loginLink}</Link>
      </p>
    </>
  );
}
