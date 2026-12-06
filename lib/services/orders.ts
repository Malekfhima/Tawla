import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type {
  ActiveOrderView,
  OrderLineView,
  OrderStatus,
  OrderTrackingView,
  TrackingItemView,
} from "@/types/app";
import { isActiveOrderStatus, isOrderStatus } from "@/types/app";
import type { CreateOrderInput, OrderRatingInput } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { mapCreateOrderError, mapSubmitOrderRatingError } from "@/lib/errors/map-supabase";
import { assertTransition } from "@/lib/orders/transitions";
import { logServerError } from "@/lib/logger";

const ACTIVE_STATUSES = ["new", "preparing", "ready"] as const;

const ORDER_SELECT =
  "id, table_id, person_name, status, total, note, created_at, ready_at, order_items(id, menu_item_id, name, unit_price, quantity, ready), tables(number)";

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
  ready: boolean;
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
      ready: line.ready,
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

function toTrackingItem(raw: unknown): TrackingItemView | null {
  if (typeof raw !== "object" || raw === null) return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== "string" ||
    typeof item.name !== "string" ||
    typeof item.quantity !== "number" ||
    typeof item.ready !== "boolean"
  ) {
    return null;
  }
  return { id: item.id, name: item.name, quantity: item.quantity, ready: item.ready };
}

/** Public tracking by unguessable order UUID: status + per-dish readiness. */
export async function getOrderTracking(
  supabase: SupabaseClient<Database>,
  orderId: string,
): Promise<OrderTrackingView> {
  const { data, error } = await supabase.rpc("order_tracking", { p_id: orderId });

  if (error) {
    logServerError("orders.getOrderTracking", error, { orderId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new AppError("ORDER_NOT_FOUND", {
      internalMessage: `order_tracking returned: ${String(data)}`,
    });
  }

  const tracking = data as Record<string, unknown>;
  if (typeof tracking.status !== "string" || !isOrderStatus(tracking.status)) {
    throw new AppError("ORDER_NOT_FOUND", {
      internalMessage: `order_tracking status: ${String(tracking.status)}`,
    });
  }

  const items = Array.isArray(tracking.items)
    ? tracking.items
        .map(toTrackingItem)
        .filter((item): item is TrackingItemView => item !== null)
    : [];

  return { status: tracking.status, items };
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

  // Moving the whole order forward means every dish is ready.
  if (nextStatus === "ready" || nextStatus === "served") {
    const { error: linesError } = await supabase
      .from("order_items")
      .update({ ready: true })
      .eq("order_id", orderId);

    if (linesError) {
      logServerError("orders.updateOrderStatus.lines", linesError, { orderId });
      throw new AppError("INTERNAL_ERROR", { internalMessage: linesError.message });
    }
  }
}

/** Staff-only: mark one dish of an order as ready (or undo it). */
export async function updateOrderItemReady(
  supabase: SupabaseClient<Database>,
  orderItemId: string,
  ready: boolean,
): Promise<void> {
  const { data, error: readError } = await supabase
    .from("order_items")
    .select("id, orders(status)")
    .eq("id", orderItemId)
    .maybeSingle();

  if (readError) {
    logServerError("orders.updateOrderItemReady.read", readError, { orderItemId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: readError.message });
  }

  const line = data as unknown as { id: string; orders: { status: string } | null } | null;

  if (!line) {
    throw new AppError("ORDER_ITEM_NOT_FOUND", {
      internalMessage: `Order item not found: ${orderItemId}`,
    });
  }

  const orderStatus = line.orders?.status;
  if (!orderStatus || !isActiveOrderStatus(orderStatus)) {
    throw new AppError("INVALID_STATUS_TRANSITION", {
      internalMessage: `Cannot change readiness of an item in status: ${String(orderStatus)}`,
    });
  }

  const { error: updateError } = await supabase
    .from("order_items")
    .update({ ready })
    .eq("id", orderItemId);

  if (updateError) {
    logServerError("orders.updateOrderItemReady.update", updateError, { orderItemId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: updateError.message });
  }
}
