import { createClient } from "@/lib/supabase/server";
import { requireSpacePage } from "@/lib/auth/session";
import { listActiveOrders } from "@/lib/services/orders";
import { listOpenServiceRequests } from "@/lib/services/service-requests";
import { ServiceBoard } from "@/components/staff/ServiceBoard";
import { StaffHeader } from "@/components/staff/StaffHeader";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import type { ActiveOrderView, ServiceRequestView } from "@/types/app";

export const dynamic = "force-dynamic";

export default async function ServicePage() {
  const session = await requireSpacePage("service", "/staff/serveur");

  let initialOrders: ActiveOrderView[] = [];
  let initialRequests: ServiceRequestView[] = [];
  let loadError: string | null = null;

  try {
    const supabase = await createClient();
    initialOrders = await listActiveOrders(supabase);
  } catch (error) {
    logServerError("page.staff.service.orders", error);
    loadError = isAppError(error)
      ? error.messages.fr
      : "Impossible de charger les commandes. Réessayez.";
  }

  try {
    const supabase = await createClient();
    initialRequests = await listOpenServiceRequests(supabase);
  } catch (error) {
    // A failing call list must not hide the orders waiting to be served.
    logServerError("page.staff.service.requests", error);
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-4 py-6">
      <StaffHeader
        title="Service en salle"
        role={session.role}
        email={session.user.email ?? null}
        currentSpace="service"
      />

      {loadError ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </p>
      ) : (
        <ServiceBoard
          initialOrders={initialOrders}
          initialRequests={initialRequests}
          role={session.role}
        />
      )}
    </main>
  );
}
