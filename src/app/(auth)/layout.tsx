import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Logo className="mb-8 justify-center" />
        <div className="card p-8">{children}</div>
      </div>
    </main>
  );
}
