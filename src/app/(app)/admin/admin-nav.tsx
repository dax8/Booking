"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";

export function AdminNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const items = [
    { href: "/admin", label: t.admin.usersTab, active: pathname === "/admin" },
    { href: "/admin/blocks", label: t.admin.blocksTab, active: pathname.startsWith("/admin/blocks") },
    { href: "/admin/content", label: t.admin.contentTab, active: pathname.startsWith("/admin/content") },
  ];

  return (
    <nav className="inline-flex max-w-full overflow-x-auto rounded-full bg-white p-1 ring-1 ring-slate-200">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
            i.active ? "bg-brand-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
