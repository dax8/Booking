import { Header } from "@/components/header";
import { LanguageSwitcher } from "@/components/language-switcher";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { logout } from "@/app/(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  const { t } = await getI18n();

  // Signed in, but no profile row (e.g. user created before schema.sql was run).
  // Don't redirect to /login here — middleware would bounce back and loop.
  if (!profile) {
    // Show the real reason so setup problems are easy to diagnose.
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").select("id").eq("id", user?.id ?? "").maybeSingle();

    return (
      <StateScreen title={t.missingProfile.title} body={t.missingProfile.body} logoutLabel={t.nav.logout}>
        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-left font-mono text-xs text-red-600">
            {error.code}: {error.message}
          </p>
        )}
      </StateScreen>
    );
  }

  // `=== false`: before migration 002 runs these columns don't exist yet — don't lock anyone out.
  if (profile.active === false) {
    return <StateScreen title={t.accountState.inactiveTitle} body={t.accountState.inactiveBody} logoutLabel={t.nav.logout} />;
  }

  if (profile.role === "doctor" && profile.approved === false) {
    return (
      <StateScreen title={t.accountState.pendingTitle} body={t.accountState.pendingBody} logoutLabel={t.nav.logout} icon="⏳">
        <a href="/dashboard" className="btn-ghost mt-6 mr-2">{t.accountState.refresh}</a>
      </StateScreen>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] p-4 md:p-6">
      <Header profile={profile} />
      <main className="mt-6">{children}</main>
    </div>
  );
}

function StateScreen({
  title, body, logoutLabel, icon, children,
}: { title: string; body: string; logoutLabel: string; icon?: string; children?: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-md p-8 text-center">
        <LanguageSwitcher className="mb-4" />
        {icon && <div className="mb-2 text-3xl" aria-hidden>{icon}</div>}
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{body}</p>
        {children}
        <form action={logout} className="mt-6 inline-block">
          <button className="btn-primary">{logoutLabel}</button>
        </form>
      </div>
    </main>
  );
}
