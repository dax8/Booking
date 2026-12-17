"use client";

import { useActionState } from "react";
import { updateProfile } from "./actions";
import type { Profile } from "@/lib/types";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="first_name">Ime</label>
        <input id="first_name" name="first_name" defaultValue={profile.first_name} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="last_name">Prezime</label>
        <input id="last_name" name="last_name" defaultValue={profile.last_name} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="date_of_birth">Datum rođenja</label>
        <input id="date_of_birth" name="date_of_birth" type="date" defaultValue={profile.date_of_birth ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Telefon</label>
        <input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ""} className="input" />
      </div>
      <div>
        <label className="label">Email</label>
        <input value={profile.email} disabled className="input bg-slate-50 text-slate-500" />
      </div>
      {profile.role === "doctor" && (
        <div>
          <label className="label" htmlFor="specialty">Specijalnost</label>
          <input id="specialty" name="specialty" defaultValue={profile.specialty ?? ""} className="input" />
        </div>
      )}

      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Čuvanje…" : "Sačuvaj"}
        </button>
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state?.message && <span className="text-sm text-emerald-600">{state.message}</span>}
      </div>
    </form>
  );
}
