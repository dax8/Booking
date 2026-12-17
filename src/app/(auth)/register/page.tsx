"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register } from "../actions";

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, undefined);

  if (state?.message) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Proveri email</h1>
        <p className="mt-2 text-sm text-slate-500">{state.message}</p>
        <Link href="/login" className="btn-primary mt-6">Nazad na prijavu</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-slate-900">Registracija</h1>
      <p className="mt-1 text-sm text-slate-500">Napravi nalog pacijenta za zakazivanje termina.</p>

      <form action={action} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="first_name">Ime *</label>
            <input id="first_name" name="first_name" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="last_name">Prezime *</label>
            <input id="last_name" name="last_name" required className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="date_of_birth">Datum rođenja</label>
          <input id="date_of_birth" name="date_of_birth" type="date" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email *</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Lozinka * (min. 8 karaktera)</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </div>

        {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>}

        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Kreiranje naloga…" : "Napravi nalog"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Već imaš nalog?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">Prijavi se</Link>
      </p>
    </>
  );
}
