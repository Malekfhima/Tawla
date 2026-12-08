import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { restaurantDayRange } from "@/lib/dates";

export interface FloorOrderView {
  id: string;
  personName: string;
  status: string;
  createdAt: string;
  items: Array<{ name: string; quantity: number; ready: boolean }>;
}

export interface FloorTableView {
  tableNumber: number;
  orders: FloorOrderView[];
  servedCount: number;
}

type FloorRow = {
  id: string;
  person_name: string;
  status: string;
  created_at: string;
  tables: { number: number } | null;
  order_items: Array<{ name: string; quantity: number; ready: boolean }> | null;
};

/**
 * Phase D — "vue par table": everything ordered today per table, including
 * already served dishes, so waiters know what is still missing. Staff RLS.
 */
export async function listTodayFloor(supabase: SupabaseClient<Database>): Promise<FloorTableView[]> {
  const { start, end } = restaurantDayRange();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, person_name, status, created_at, tables(number), order_items(name, quantity, ready)",
    )
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString())
    .neq("status", "cancelled")
    .order("created_at", { ascending: true });

  if (error) {
    logServerError("floor.listToday", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  const byTable = new Map<number, FloorOrderView[]>();
  for (const row of data as unknown as FloorRow[]) {
    const tableNumber = row.tables?.number;
    if (!tableNumber) continue;

    const list = byTable.get(tableNumber) ?? [];
    list.push({
      id: row.id,
      personName: row.person_name,
      status: row.status,
      createdAt: row.created_at,
      items: (row.order_items ?? []).map((item) => ({
        name: item.name,
        quantity: item.quantity,
        ready: item.ready,
      })),
    });
    byTable.set(tableNumber, list);
  }

  return [...byTable.entries()]
    .map(([tableNumber, orders]) => ({
      tableNumber,
      orders,
      servedCount: orders.filter((order) => order.status === "served").length,
    }))
    .sort((a, b) => a.tableNumber - b.tableNumber);
}
