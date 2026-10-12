import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import Link from "next/link";
import { UserPlus } from "lucide-react";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="focus-ring mb-6 flex items-center gap-2 text-lg font-bold text-[var(--text)]">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--primary)] text-sm font-extrabold text-white">R</span>
        Resume<span className="text-[var(--primary)]">Match</span>
      </Link>
      <div className="surface w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <UserPlus size={24} className="mx-auto text-[var(--primary)]" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text)]">Create your account</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">3 free analyses per month. No credit card.</p>
        </div>
        <Suspense fallback={<div className="skeleton h-72 w-full" aria-hidden="true" />}>
          <AuthForm mode="signup" />
        </Suspense>
      </div>
    </main>
  );
}
