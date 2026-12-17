"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./logo";
import { logout } from "@/app/(auth)/actions";
import type { Profile } from "@/lib/types";
import { initials } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import type { Dict } from "@/lib/i18n/dictionaries";
import { LanguageSwitcher } from "./language-switcher";

const TABS: { href: string; label: keyof Dict["nav"]; roles: Profile["role"][] }[] = [
  { href: "/dashboard", label: "dashboard", roles: ["patient", "doctor", "admin"] },
  { href: "/patient", label: "patient", roles: ["patient"] },
  { href: "/appointment", label: "appointment", roles: ["patient", "doctor", "admin"] },
  { href: "/admin", label: "admin", roles: ["admin"] },
];

export function Header({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const roleLabel = { doctor: t.nav.doctor, admin: t.nav.admin, patient: t.nav.patientRole }[profile.role];

  return (
    <header className="card flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
      <Link href="/dashboard"><Logo /></Link>

      <nav className="order-3 -mx-1 flex w-full justify-start gap-1 overflow-x-auto px-1 sm:justify-center sm:gap-1.5 md:order-none md:mx-0 md:w-auto md:px-0">
        {TABS.filter((tab) => tab.roles.includes(profile.role)).map((tab) => {
          const active = pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={
                active
                  ? "shrink-0 rounded-full bg-gradient-to-b from-brand-400 to-brand-600 px-3.5 py-2.5 text-sm sm:px-5 sm:py-2 font-medium text-white shadow-sm"
                  : "shrink-0 rounded-full bg-slate-50 px-3.5 py-2.5 text-sm sm:px-5 sm:py-2 font-medium text-slate-700 ring-1 ring-slate-100 transition hover:bg-slate-100"
              }
            >
              {t.nav[tab.label]}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-3">
      <div className="hidden sm:block"><LanguageSwitcher /></div>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-3 rounded-full py-1 pl-1 pr-3 transition hover:bg-slate-50"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {initials(profile)}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-medium text-slate-900">
              {profile.role === "doctor" ? "Dr. " : ""}{profile.first_name} {profile.last_name}
            </span>
            <span className="block text-xs text-slate-500">{roleLabel}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400"><path d="m6 9 6 6 6-6" /></svg>
        </button>

        {open && (
          <div role="menu" className="absolute right-0 z-30 mt-2 w-60 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-100">
            <div className="px-3 py-2">
              <p className="text-sm font-medium text-slate-900">{profile.first_name} {profile.last_name}</p>
              <p className="truncate text-xs text-slate-500">{profile.email}</p>
            </div>
            <Link
              href={profile.role === "patient" ? "/patient" : "/profile"}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              {t.nav.myProfile}
            </Link>
            <form action={logout}>
              <button type="submit" className="w-full rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                {t.nav.logout}
              </button>
            </form>
            <div className="border-t border-slate-100 px-3 pt-2 mt-1 flex items-center justify-between sm:hidden">
              <span className="text-xs text-slate-500">{t.nav.language}</span>
              <LanguageSwitcher />
            </div>
          </div>
        )}
      </div>
      </div>
    </header>
  );
}
