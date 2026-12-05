import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type {
  ActiveOrderView,
  OrderLineView,
  OrderStatus,
} from "@/types/app";
import { isActiveOrderStatus, isOrderStatus } from "@/types/app";
import type { CreateOrderInput, OrderRatingInput } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { mapCreateOrderError, mapSubmitOrderRatingError } from "@/lib/errors/map-supabase";
import { assertTransition } from "@/lib/orders/transitions";
import { logServerError } from "@/lib/logger";

const ACTIVE_STATUSES = ["new", "preparing", "ready"] as const;

const ORDER_SELECT =
  "id, table_id, person_name, status, total, note, created_at, ready_at, order_items(id, menu_item_id, name, unit_price, quantity), tables(number)";

type OrderRow = {
  id: string;
  table_id: string;
  person_name: string;
  status: string;
  total: number;
  note: string | null;
  created_at: string;
  ready_at: string | null;
  order_items: OrderLineRow[];
  tables: { number: number } | null;
};

type OrderLineRow = {
  id: string;
  menu_item_id: string;
  name: string;
  unit_price: number;
  quantity: number;
};

function toActiveOrder(row: OrderRow): ActiveOrderView | null {
  if (!isActiveOrderStatus(row.status) || !row.tables) return null;

  const createdAt = new Date(row.created_at);
  const waitingMinutes = Number.isNaN(createdAt.getTime())
    ? 0
    : Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / 60_000));

  const items: OrderLineView[] = row.order_items
    .map((line) => ({
      id: line.id,
      menuItemId: line.menu_item_id,
      name: line.name,
      unitPrice: Number(line.unit_price),
      quantity: line.quantity,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    id: row.id,
    tableId: row.table_id,
    tableNumber: row.tables.number,
    personName: row.person_name,
    status: row.status,
    total: Number(row.total),
    note: row.note,
    createdAt: row.created_at,
    readyAt: row.ready_at,
    items,
    waitingMinutes,
  };
}

/**
 * Calls the security-definer SQL function. Prices, availability and rate
 * limiting are computed by Postgres; nothing price-related is trusted from
 * the browser.
 */
export async function createOrder(
  supabase: SupabaseClient<Database>,
  input: CreateOrderInput,
): Promise<string> {
  const { data, error } = await supabase.rpc("create_order", {
    p_token: input.token,
    p_person: input.person,
    p_items: input.items.map((item) => ({
      menu_item_id: item.menu_item_id,
      quantity: item.quantity,
    })),
    // The generated type declares p_note as string; create_order normalizes "" to null.
    p_note: input.note ?? "",
  });

  if (error) {
    throw mapCreateOrderError(error.message);
  }

  if (typeof data !== "string" || data.length === 0) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: "create_order returned no order id",
    });
  }

  return data;
}

export async function submitOrderRating(
  supabase: SupabaseClient<Database>,
  orderId: string,
  input: OrderRatingInput,
): Promise<void> {
  const { error } = await supabase.rpc("submit_order_rating", {
    p_order_id: orderId,
    p_rating: input.rating,
    p_comment: input.comment ?? "",
  });

  if (error) {
    throw mapSubmitOrderRatingError(error.message);
  }
}

export async function getOrderStatus(
  supabase: SupabaseClient<Database>,
  orderId: string,
): Promise<OrderStatus> {
  const { data, error } = await supabase.rpc("order_status", { p_id: orderId });

  if (error) {
    logServerError("orders.getOrderStatus", error, { orderId });
    if (error.message.includes("order_not_found")) {
      throw new AppError("ORDER_NOT_FOUND", { internalMessage: error.message });
    }
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (typeof data !== "string" || !isOrderStatus(data)) {
    throw new AppError("ORDER_NOT_FOUND", {
      internalMessage: `order_status returned: ${String(data)}`,
    });
  }

  return data;
}

/** Staff-only active orders (RLS denies this to anonymous clients). */
export async function listActiveOrders(
  supabase: SupabaseClient<Database>,
): Promise<ActiveOrderView[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .in("status", [...ACTIVE_STATUSES])
    .order("created_at", { ascending: true });

  if (error) {
    logServerError("orders.listActiveOrders", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return (data as unknown as OrderRow[])
    .map(toActiveOrder)
    .filter((order): order is ActiveOrderView => order !== null)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function fetchOrderById(
  supabase: SupabaseClient<Database>,
  orderId: string,
): Promise<ActiveOrderView | null> {
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    logServerError("orders.fetchOrderById", error, { orderId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!data) return null;
  return toActiveOrder(data as unknown as OrderRow);
}

/**
 * Staff-only transition. The current status is read from the database, never
 * trusted from the caller, then validated against the transition table.
 */
export async function updateOrderStatus(
  supabase: SupabaseClient<Database>,
  orderId: string,
  nextStatus: OrderStatus,
): Promise<void> {
  const { data: current, error: readError } = await supabase
    .from("orders")
    .select("status")
    .eq("id", orderId)
    .maybeSingle();

  if (readError) {
    logServerError("orders.updateOrderStatus.read", readError, { orderId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: readError.message });
  }

  if (!current) {
    throw new AppError("ORDER_NOT_FOUND", {
      internalMessage: `Order not found: ${orderId}`,
    });
  }

  if (!isOrderStatus(current.status)) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: `Unknown stored status: ${current.status}`,
    });
  }

  assertTransition(current.status, nextStatus);

  // ready_at / served_at are set by the database trigger (see migration).
  const { error: updateError } = await supabase
    .from("orders")
    .update({ status: nextStatus })
    .eq("id", orderId);

  if (updateError) {
    logServerError("orders.updateOrderStatus.update", updateError, { orderId });
    if (updateError.message.includes("invalid_status_transition")) {
      throw new AppError("INVALID_STATUS_TRANSITION", {
        internalMessage: updateError.message,
      });
    }
    throw new AppError("INTERNAL_ERROR", { internalMessage: updateError.message });
  }
}
