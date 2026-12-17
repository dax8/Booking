"use client";

import { useActionState } from "react";
import { updateProfile } from "./actions";
import type { Profile } from "@/lib/types";
import { useI18n } from "@/lib/i18n/client";

export function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(updateProfile, undefined);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="first_name">{t.profile.firstName}</label>
        <input id="first_name" name="first_name" defaultValue={profile.first_name} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="last_name">{t.profile.lastName}</label>
        <input id="last_name" name="last_name" defaultValue={profile.last_name} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="date_of_birth">{t.profile.dateOfBirth}</label>
        <input id="date_of_birth" name="date_of_birth" type="date" defaultValue={profile.date_of_birth ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t.profile.phone}</label>
        <input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ""} className="input" />
      </div>
      <div>
        <label className="label">{t.profile.email}</label>
        <input value={profile.email} disabled className="input bg-slate-50 text-slate-500" />
      </div>
      {profile.role === "doctor" && (
        <div>
          <label className="label" htmlFor="specialty">{t.profile.specialty}</label>
          <input id="specialty" name="specialty" defaultValue={profile.specialty ?? ""} className="input" />
        </div>
      )}

      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? t.profile.saving : t.profile.save}
        </button>
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state?.message && <span className="text-sm text-emerald-600">{state.message}</span>}
      </div>
    </form>
  );
}
