import Link from "next/link";
import { loginAction } from "@/app/staff/login/actions";
import { sanitizeNextPath } from "@/lib/validators/auth";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  invalid: "Email ou mot de passe incorrect.",
  no_access: "Ce compte n'a pas accès à l'espace personnel. Contactez le gérant.",
  config:
    "Configuration Supabase manquante : renseignez NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY et NEXT_PUBLIC_SITE_URL dans .env.local, puis redémarrez le serveur.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const nextPath = sanitizeNextPath(next);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Tawla</p>
      <h1 className="mt-1 text-2xl font-bold">Espace personnel</h1>
      <p className="mt-1 text-sm text-stone-500">Cuisine, service et administration.</p>

      <form action={loginAction} className="mt-8 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        {nextPath && <input type="hidden" name="next" value={nextPath} />}

        <label className="block text-sm font-semibold">
          Email
          <input
            type="email"
            name="email"
            required
            autoComplete="username"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal"
          />
        </label>

        <label className="block text-sm font-semibold">
          Mot de passe
          <input
            type="password"
            name="password"
            required
            minLength={8}
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {ERRORS[error] ?? "Connexion impossible."}
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white hover:bg-brand-900"
        >
          Se connecter
        </button>
      </form>

      <Link href="/" className="mt-6 text-center text-xs text-stone-500 underline">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
