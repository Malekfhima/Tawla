import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireStaffPage } from "@/lib/auth/session";
import { listActiveOrders } from "@/lib/services/orders";
import { KitchenBoard } from "@/components/staff/KitchenBoard";
import { logoutAction } from "@/app/staff/login/actions";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import type { ActiveOrderView } from "@/types/app";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await requireStaffPage("/staff");

  let initialOrders: ActiveOrderView[] = [];
  let loadError: string | null = null;

  try {
    const supabase = await createClient();
    initialOrders = await listActiveOrders(supabase);
  } catch (error) {
    logServerError("page.staff", error);
    loadError = isAppError(error)
      ? error.messages.fr
      : "Impossible de charger les commandes. Réessayez.";
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-4 py-6">
      <div className="mb-4 flex justify-end gap-3 text-xs">
        <Link href="/" className="text-stone-500 underline">
          Accueil
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="font-semibold text-stone-600 underline">
            Déconnexion
          </button>
        </form>
      </div>

      {loadError ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </p>
      ) : (
        <KitchenBoard
          initialOrders={initialOrders}
          role={session.role}
          displayName={session.user.email ?? "personnel"}
        />
      )}
    </main>
  );
}
