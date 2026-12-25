import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireSpacePage } from "@/lib/auth/session";
import { getStaffBill, listOpenSessions } from "@/lib/services/billing";
import { BillBoard, type SessionWithBill } from "@/components/staff/BillBoard";
import { StaffHeader } from "@/components/staff/StaffHeader";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await requireSpacePage("service", "/staff/serveur/addition");

  let sessions: SessionWithBill[] = [];
  let loadError: string | null = null;

  try {
    const supabase = await createClient();
    const openSessions = await listOpenSessions(supabase);

    const bills = await Promise.all(
      openSessions.map(async (open) => {
        try {
          const bill = await getStaffBill(supabase, open.id);
          return {
            sessionId: open.id,
            tableNumber: open.tableNumber,
            openedAt: open.openedAt,
            bill,
          } satisfies SessionWithBill;
        } catch (error) {
          // One unreadable session must not hide the others.
          logServerError("page.staff.billing.session", error, { sessionId: open.id });
          return null;
        }
      }),
    );

    sessions = bills.filter((entry): entry is SessionWithBill => entry !== null);
  } catch (error) {
    logServerError("page.staff.billing", error);
    loadError = isAppError(error)
      ? error.messages.fr
      : "Impossible de charger les additions. Réessayez.";
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-4 py-6">
      <StaffHeader
        title="Additions & paiements"
        role={session.role}
        email={session.user.email ?? null}
        currentSpace="service"
        currentPath="/staff/serveur/addition"
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/staff/serveur"
          className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-3 text-sm font-semibold hover:bg-stone-100"
        >
          ← Retour au service
        </Link>
        <p className="text-xs text-stone-500">
          Espèces et carte à table. Le paiement en ligne reste désactivé.
        </p>
      </div>

      {loadError ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </p>
      ) : (
        <BillBoard sessions={sessions} />
      )}
    </main>
  );
}
