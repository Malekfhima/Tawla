import { createClient } from "@/lib/supabase/server";
import { requireSpacePage } from "@/lib/auth/session";
import { listActiveOrders } from "@/lib/services/orders";
import { getRestaurantSettings } from "@/lib/services/settings";
import { listTodayFloor, type FloorTableView } from "@/lib/services/floor";
import { KitchenBoard } from "@/components/staff/KitchenBoard";
import { StaffHeader } from "@/components/staff/StaffHeader";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import type { ActiveOrderView } from "@/types/app";

export const dynamic = "force-dynamic";

export default async function KitchenPage() {
  const session = await requireSpacePage("kitchen", "/staff/cuisine");

  let initialOrders: ActiveOrderView[] = [];
  let waitWarnMinutes = 8;
  let waitLateMinutes = 15;
  let todayFloor: FloorTableView[] = [];
  let loadError: string | null = null;

  try {
    const supabase = await createClient();
    initialOrders = await listActiveOrders(supabase);
    const settings = await getRestaurantSettings(supabase);
    waitWarnMinutes = settings.waitWarnMinutes;
    waitLateMinutes = settings.waitLateMinutes;
    // History is secondary: a failure here must not hide the active tickets.
    todayFloor = await listTodayFloor(supabase).catch(() => []);
  } catch (error) {
    logServerError("page.staff.kitchen", error);
    loadError = isAppError(error)
      ? error.messages.fr
      : "Impossible de charger les commandes. Réessayez.";
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-4 py-6">
      <StaffHeader
        title="Cuisine"
        role={session.role}
        email={session.user.email ?? null}
        currentSpace="kitchen"
      />

      {loadError ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </p>
      ) : (
        <KitchenBoard
          initialOrders={initialOrders}
          role={session.role}
          waitWarnMinutes={waitWarnMinutes}
          waitLateMinutes={waitLateMinutes}
          todayFloor={todayFloor}
        />
      )}
    </main>
  );
}
