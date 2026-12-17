import { Header } from "@/components/header";
import { getCurrentProfile } from "@/lib/supabase/server";
import { logout } from "@/app/(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();

  // Signed in, but no profile row (e.g. user created before schema.sql was run).
  // Don't redirect to /login here — middleware would bounce back and loop.
  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Profil nije pronađen</h1>
          <p className="mt-2 text-sm text-slate-500">
            Nalog postoji, ali profil nije kreiran. Proveri da li je pokrenut <code>supabase/schema.sql</code>, pa se registruj ponovo.
          </p>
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
