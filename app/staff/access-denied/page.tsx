import Link from "next/link";
import { getStaffSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/staff/login/actions";

export const dynamic = "force-dynamic";

export default async function AccessDeniedPage() {
  const { user, role } = await getStaffSession();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
        Accès refusé
      </p>
      <h1 className="text-2xl font-bold">Droits insuffisants</h1>
      <p className="text-sm leading-6 text-stone-600">
        {user
          ? role
            ? "Votre rôle ne permet pas d'accéder à cette page."
            : "Votre compte n'est pas rattaché au personnel de ce restaurant."
          : "Vous devez vous connecter avec un compte du personnel."}
      </p>

      <div className="mt-2 flex flex-col gap-2">
        {user ? (
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white"
            >
              Se déconnecter
            </button>
          </form>
        ) : (
          <Link
            href="/staff/login"
            className="rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white"
          >
            Se connecter
          </Link>
        )}
        <Link href="/" className="text-xs text-stone-500 underline">
          Retour à l&apos;accueil
        </Link>
      </div>
    </main>
  );
}
