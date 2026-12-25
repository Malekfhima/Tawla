import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type {
  ActiveOrderView,
  OrderLineView,
  OrderStatus,
  OrderTrackingView,
  TableOrderItemView,
  TableOrderView,
  TableOrdersView,
  TrackingItemView,
} from "@/types/app";
import { isActiveOrderStatus, isOrderStatus } from "@/types/app";
import type {
  CancelOrderInput,
  CreateOrderInput,
  OrderRatingInput,
  StaffCancelOrderInput,
  StaffOrderInput,
  StaffUpdateOrderInput,
} from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import {
  mapCreateOrderError,
  mapOrderActionError,
  mapSubmitOrderRatingError,
} from "@/lib/errors/map-supabase";
import { assertTransition } from "@/lib/orders/transitions";
import { logServerError, logServerWarning } from "@/lib/logger";

/** PostgREST: no function matches the given name and arguments. */
const FUNCTION_NOT_FOUND = "PGRST202";

const ACTIVE_STATUSES = ["new", "preparing", "ready"] as const;

const ORDER_SELECT =
  "id, code, table_id, person_name, status, total, note, created_at, ready_at, created_by, order_items(id, menu_item_id, name, unit_price, quantity, ready), tables(number)";

type OrderRow = {
  id: string;
  code: string | null;
  table_id: string;
  person_name: string;
  status: string;
  total: number;
  note: string | null;
  created_at: string;
  ready_at: string | null;
  created_by: string | null;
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
    code: row.code,
    tableId: row.table_id,
    tableNumber: row.tables.number,
    personName: row.person_name,
    createdBy: row.created_by,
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
  const args = {
    p_token: input.token,
    p_person: input.person,
    p_items: input.items.map((item) => ({
      menu_item_id: item.menu_item_id,
      quantity: item.quantity,
      shared: item.shared ?? false,
    })),
    // The generated type declares p_note as string; create_order normalizes "" to null.
    p_note: input.note ?? "",
  };

  let result = input.requestId
    ? await supabase.rpc("create_order_once", { ...args, p_request_id: input.requestId })
    : await supabase.rpc("create_order", args);

  // Migration 20261225000100 not applied yet: ordering must keep working.
  if (input.requestId && result.error?.code === FUNCTION_NOT_FOUND) {
    logServerWarning("orders.createOrder", "create_order_once is missing: retries may duplicate");
    result = await supabase.rpc("create_order", args);
  }

  const { data, error } = result;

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
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    ready: item.ready,
    shared: item.shared === true,
  };
}

function toTableOrderItem(raw: unknown): TableOrderItemView | null {
  if (typeof raw !== "object" || raw === null) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.name !== "string" || typeof item.quantity !== "number") return null;
  return {
    name: item.name,
    quantity: item.quantity,
    ready: item.ready === true,
    shared: item.shared === true,
  };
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

  const etaMinutes =
    typeof tracking.etaMinutes === "number" && Number.isFinite(tracking.etaMinutes)
      ? Math.max(1, Math.round(tracking.etaMinutes))
      : 12;

  return {
    code: typeof tracking.code === "string" ? tracking.code : null,
    status: tracking.status,
    personName: typeof tracking.personName === "string" ? tracking.personName : "",
    total: typeof tracking.total === "number" ? tracking.total : 0,
    etaMinutes,
    items,
  };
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

function itemsPayload(items: CreateOrderInput["items"]): Array<{
  menu_item_id: string;
  quantity: number;
  shared: boolean;
}> {
  return items.map((item) => ({
    menu_item_id: item.menu_item_id,
    quantity: item.quantity,
    shared: item.shared ?? false,
  }));
}

/**
 * Guest cancellation through the security-definer function: it checks the
 * token's table owns the order and that it is still `new`.
 */
export async function cancelMyOrder(
  supabase: SupabaseClient<Database>,
  input: CancelOrderInput,
): Promise<void> {
  const { error } = await supabase.rpc("cancel_my_order", {
    p_token: input.token,
    p_order_id: input.orderId,
  });

  if (error) {
    throw mapOrderActionError("orders.cancelMyOrder", error.message);
  }
}

/** Staff cancellation, reason required by the SQL function. */
export async function cancelStaffOrder(
  supabase: SupabaseClient<Database>,
  input: StaffCancelOrderInput,
): Promise<void> {
  const { error } = await supabase.rpc("staff_cancel_order", {
    p_id: input.orderId,
    p_reason: input.reason,
  });

  if (error) {
    throw mapOrderActionError("orders.cancelStaffOrder", error.message);
  }
}

/** Staff-assisted order for a table. Prices are computed by Postgres. */
export async function createStaffOrder(
  supabase: SupabaseClient<Database>,
  input: StaffOrderInput,
): Promise<string> {
  const { data, error } = await supabase.rpc("create_order_staff", {
    p_table_id: input.tableId,
    p_person: input.person,
    p_items: itemsPayload(input.items),
    p_note: input.note ?? "",
  });

  if (error) {
    throw mapOrderActionError("orders.createStaffOrder", error.message);
  }

  if (typeof data !== "string" || data.length === 0) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: "create_order_staff returned no order id",
    });
  }

  return data;
}

/** Staff edition before preparation: lines are replaced, totals recomputed. */
export async function updateStaffOrder(
  supabase: SupabaseClient<Database>,
  input: StaffUpdateOrderInput,
): Promise<void> {
  const { error } = await supabase.rpc("staff_update_order", {
    p_id: input.orderId,
    p_person: input.person,
    p_items: itemsPayload(input.items),
    p_note: input.note ?? "",
  });

  if (error) {
    throw mapOrderActionError("orders.updateStaffOrder", error.message);
  }
}

/**
 * Guest view of the token's table. With orderIds, only those active orders
 * (the caller's own) are returned and the total is recomputed; without it,
 * every active order of the table is returned (table_orders SQL function).
 */
export async function getTableOrders(
  supabase: SupabaseClient<Database>,
  token: string,
  orderIds?: readonly string[],
): Promise<TableOrdersView> {
  const { data, error } = await supabase.rpc("table_orders", { p_token: token });

  if (error) {
    throw mapOrderActionError("orders.getTableOrders", error.message);
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: `table_orders returned: ${String(data)}`,
    });
  }

  const payload = data as Record<string, unknown>;
  const rawOrders = Array.isArray(payload.orders) ? payload.orders : [];

  const orders: TableOrderView[] = rawOrders.flatMap((raw) => {
    if (typeof raw !== "object" || raw === null) return [];
    const order = raw as Record<string, unknown>;
    if (
      typeof order.id !== "string" ||
      typeof order.personName !== "string" ||
      typeof order.status !== "string" ||
      !isActiveOrderStatus(order.status)
    ) {
      return [];
    }

    const items = Array.isArray(order.items)
      ? order.items
          .map(toTableOrderItem)
          .filter((item): item is TableOrderItemView => item !== null)
      : [];

    return [
      {
        id: order.id,
        code: typeof order.code === "string" ? order.code : null,
        personName: order.personName,
        status: order.status,
        total: typeof order.total === "number" ? order.total : 0,
        createdAt: typeof order.createdAt === "string" ? order.createdAt : "",
        items,
      },
    ];
  });

  const filtered =
    orderIds === undefined ? orders : orders.filter((order) => orderIds.includes(order.id));
  const total =
    orderIds === undefined
      ? typeof payload.total === "number"
        ? payload.total
        : 0
      : filtered.reduce((sum, order) => sum + order.total, 0);

  return {
    tableNumber: typeof payload.tableNumber === "number" ? payload.tableNumber : 0,
    orders: filtered,
    total,
  };
}
