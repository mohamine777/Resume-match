import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { KeyRound } from "lucide-react";

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <KeyRound size={24} className="mx-auto text-[var(--primary)]" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text)]">Reset your password</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">We&apos;ll email you a secure link.</p>
        </div>
        <Suspense fallback={<div className="skeleton h-48 w-full" aria-hidden="true" />}>
          <AuthForm mode="reset" />
        </Suspense>
      </div>
    </main>
  );
}
