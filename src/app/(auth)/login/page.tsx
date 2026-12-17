"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "../actions";
import { useI18n } from "@/lib/i18n/client";

export default function LoginPage() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <>
      <h1 className="text-2xl font-semibold text-slate-900">{t.auth.loginTitle}</h1>
      <p className="mt-1 text-sm text-slate-500">{t.auth.loginSubtitle}</p>

      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="email">{t.auth.email}</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t.auth.password}</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
        </div>

        {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>}

        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? t.auth.loggingIn : t.auth.loginButton}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="font-medium text-brand-600 hover:underline">{t.auth.registerLink}</Link>
      </p>
    </>
  );
}
