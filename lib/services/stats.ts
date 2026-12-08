import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { DailyStats } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { restaurantDayRange } from "@/lib/dates";
import { getPrimaryRestaurant } from "@/lib/services/restaurant";

type TopDishRow = {
  name: string;
  quantity: number;
  orders: { status: string } | null;
};

export async function getDailyStats(
  supabase: SupabaseClient<Database>,
): Promise<DailyStats> {
  const restaurant = await getPrimaryRestaurant(supabase);
  const { start, end, dayLabel } = restaurantDayRange();

  const [ordersResult, dishesResult, prepResult, cancellationsResult] = await Promise.all([
    supabase
      .from("orders")
      .select("total, status")
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
    supabase
      .from("order_items")
      .select("name, quantity, orders!inner(status, created_at)")
      .gte("orders.created_at", start.toISOString())
      .lt("orders.created_at", end.toISOString()),
    supabase
      .from("orders")
      .select("created_at, ready_at")
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .not("ready_at", "is", null),
    supabase
      .from("order_events")
      .select("reason, event, orders!inner(created_at)")
      .in("event", ["cancelled_by_guest", "cancelled_by_staff"])
      .gte("orders.created_at", start.toISOString())
      .lt("orders.created_at", end.toISOString()),
  ]);

  if (ordersResult.error || dishesResult.error || prepResult.error || cancellationsResult.error) {
    const error =
      ordersResult.error ??
      dishesResult.error ??
      prepResult.error ??
      cancellationsResult.error;
    logServerError("stats.getDailyStats", error);
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: error?.message ?? "Unknown stats error",
    });
  }

  const validOrders = ordersResult.data.filter((order) => order.status !== "cancelled");
  const salesTotal = validOrders.reduce((sum, order) => sum + Number(order.total), 0);

  const dishQuantities = new Map<string, number>();
  for (const row of dishesResult.data as unknown as TopDishRow[]) {
    if (!row.orders || row.orders.status === "cancelled") continue;
    dishQuantities.set(row.name, (dishQuantities.get(row.name) ?? 0) + row.quantity);
  }

  const topDishes = [...dishQuantities.entries()]
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const prepDurations = prepResult.data
    .map((order) => {
      if (!order.ready_at) return null;
      const duration = (new Date(order.ready_at).getTime() - new Date(order.created_at).getTime()) / 60_000;
      return Number.isFinite(duration) && duration >= 0 ? duration : null;
    })
    .filter((duration): duration is number => duration !== null);

  const averagePreparationMinutes =
    prepDurations.length > 0
      ? Math.round(
          (prepDurations.reduce((sum, value) => sum + value, 0) / prepDurations.length) * 10,
        ) / 10
      : null;

  const reasonCounts = new Map<string, number>();
  for (const row of cancellationsResult.data as unknown as Array<{ reason: string | null }>) {
    const reason = row.reason?.trim() || "Non renseigné";
    reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
  }
  const topReason =
    [...reasonCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    dayLabel,
    salesTotal: Math.round(salesTotal * 1000) / 1000,
    orderCount: validOrders.length,
    topDishes,
    averagePreparationMinutes,
    cancellations: {
      count: cancellationsResult.data?.length ?? 0,
      topReason,
    },
    currency: restaurant.currency,
  };
}
