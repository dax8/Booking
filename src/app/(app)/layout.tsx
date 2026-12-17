import { Header } from "@/components/header";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { logout } from "@/app/(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();

  // Signed in, but no profile row (e.g. user created before schema.sql was run).
  // Don't redirect to /login here — middleware would bounce back and loop.
  if (!profile) {
    // Show the real reason so setup problems are easy to diagnose.
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").select("id").eq("id", user?.id ?? "").maybeSingle();

    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Profil nije pronađen</h1>
          <p className="mt-2 text-sm text-slate-500">
            Nalog postoji, ali profil nije kreiran. Proveri da li je pokrenut <code>supabase/schema.sql</code>, pa se registruj ponovo.
          </p>
          {error && (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-left font-mono text-xs text-red-600">
              {error.code}: {error.message}
            </p>
          )}
          <form action={logout} className="mt-6">
            <button className="btn-primary">Odjavi se</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] p-4 md:p-6">
      <Header profile={profile} />
      <main className="mt-6">{children}</main>
    </div>
  );
}
