import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { AdminNav } from "./admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") redirect("/dashboard");
  const { t } = await getI18n();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-brand-600">{t.admin.title}</h1>
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
