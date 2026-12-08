import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export interface CancellationEventView {
  id: string;
  event: string;
  reason: string | null;
  createdAt: string;
  orderCode: string | null;
  personName: string;
  tableNumber: number;
}

type CancellationRow = {
  id: string;
  event: string;
  reason: string | null;
  created_at: string;
  orders: {
    code: string | null;
    person_name: string;
    tables: { number: number } | null;
  } | null;
};

/** Staff-only cancellation journal (RLS on order_events). */
export async function listCancellations(
  supabase: SupabaseClient<Database>,
  limit = 100,
): Promise<CancellationEventView[]> {
  const { data, error } = await supabase
    .from("order_events")
    .select("id, event, reason, created_at, orders(code, person_name, tables(number))")
    .in("event", ["cancelled_by_guest", "cancelled_by_staff"])
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    logServerError("journal.cancellations", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return (data as unknown as CancellationRow[]).map((row) => ({
    id: row.id,
    event: row.event,
    reason: row.reason,
    createdAt: row.created_at,
    orderCode: row.orders?.code ?? null,
    personName: row.orders?.person_name ?? "—",
    tableNumber: row.orders?.tables?.number ?? 0,
  }));
}
