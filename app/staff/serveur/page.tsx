import { createClient } from "@/lib/supabase/server";
import { requireSpacePage } from "@/lib/auth/session";
import { listActiveOrders } from "@/lib/services/orders";
import { listOpenServiceRequests } from "@/lib/services/service-requests";
import {
  getStaffMenu,
  listStaffAvailability,
  type StaffAvailabilityCategory,
  type StaffMenuCategoryView,
} from "@/lib/services/menu";
import { listTableNumbers, type TableNumberView } from "@/lib/services/tables";
import { listTodayFloor, type FloorTableView } from "@/lib/services/floor";
import { getRestaurantSettings } from "@/lib/services/settings";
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
  let tables: TableNumberView[] = [];
  let menu: StaffMenuCategoryView[] = [];
  let availability: StaffAvailabilityCategory[] = [];
  let todayFloor: FloorTableView[] = [];
  let waitWarnMinutes = 8;
  let waitLateMinutes = 15;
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

  try {
    const supabase = await createClient();
    tables = await listTableNumbers(supabase);
    menu = await getStaffMenu(supabase);
    availability = await listStaffAvailability(supabase);
    todayFloor = await listTodayFloor(supabase);
    const settings = await getRestaurantSettings(supabase);
    waitWarnMinutes = settings.waitWarnMinutes;
    waitLateMinutes = settings.waitLateMinutes;
  } catch (error) {
    // Without the menu the assisted-order form is hidden, the rest still works.
    logServerError("page.staff.service.composer", error);
    tables = [];
    menu = [];
    availability = [];
    todayFloor = [];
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
          tables={tables}
          menu={menu}
          availability={availability}
          todayFloor={todayFloor}
          waitWarnMinutes={waitWarnMinutes}
          waitLateMinutes={waitLateMinutes}
        />
      )}
    </main>
  );
}
