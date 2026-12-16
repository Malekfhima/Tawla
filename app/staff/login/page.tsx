import Link from "next/link";
import { loginFormAction } from "@/app/staff/login/actions";
import { sanitizeNextPath } from "@/lib/validators/auth";
import { LoginForm } from "@/components/staff/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { next } = await searchParams;
  const nextPath = sanitizeNextPath(next);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 end-[-6rem] h-80 w-80 rounded-full bg-brand-100 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-8rem] start-[-6rem] h-80 w-80 rounded-full bg-cream-200 blur-3xl"
      />

      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-12">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-700 text-lg font-bold text-white shadow-card"
          >
            T
          </span>
          <div>
            <p className="tawla-eyebrow">Tawla</p>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Espace personnel</h1>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink-soft">
          Cuisine, service en salle et administration. Connectez-vous avec le compte fourni par
          le gérant.
        </p>

        <LoginForm action={loginFormAction} nextPath={nextPath ?? undefined} />

        <p className="mt-6 text-center text-xs text-ink-soft">
          <Link href="/" className="font-semibold text-brand-700 underline underline-offset-4">
            Retour à l&apos;accueil
          </Link>
        </p>
      </main>
    </div>
  );
}
