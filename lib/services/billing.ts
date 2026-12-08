import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type {
  BillOrderItemView,
  BillOrderView,
  BillPaymentView,
  BillShareView,
  BillSplitMode,
  BillSplitView,
  BillView,
  OpenTableSessionView,
} from "@/types/app";
import { isOrderStatus, isPaymentMethod } from "@/types/app";
import type { CustomerSplitInput, RecordPaymentInput } from "@/lib/validators/billing";
import { AppError } from "@/lib/errors/app-error";
import { mapOrderActionError } from "@/lib/errors/map-supabase";
import { logServerError } from "@/lib/logger";

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function parseItems(raw: unknown): BillOrderItemView[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const item = entry as Record<string, unknown>;
    if (typeof item.name !== "string" || typeof item.quantity !== "number") return [];
    return [
      {
        name: item.name,
        quantity: item.quantity,
        shared: item.shared === true,
      },
    ];
  });
}

function parseOrders(raw: unknown): BillOrderView[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const order = entry as Record<string, unknown>;
    if (typeof order.id !== "string" || typeof order.status !== "string") return [];
    if (!isOrderStatus(order.status)) return [];

    return [
      {
        id: order.id,
        code: typeof order.code === "string" ? order.code : null,
        personName: asString(order.personName),
        status: order.status,
        total: asNumber(order.total),
        paid: asNumber(order.paid),
        items: parseItems(order.items),
      },
    ];
  });
}

const PAYMENT_STATUSES = ["pending", "paid", "failed"] as const;

function parsePayments(raw: unknown): BillPaymentView[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const payment = entry as Record<string, unknown>;
    const method = String(payment.method);
    const status = String(payment.status);

    if (!isPaymentMethod(method) && method !== "online") return [];
    if (!(PAYMENT_STATUSES as readonly string[]).includes(status)) return [];

    return [
      {
        id: asString(payment.id),
        orderId: typeof payment.orderId === "string" ? payment.orderId : null,
        method: method as BillPaymentView["method"],
        amount: asNumber(payment.amount),
        tip: asNumber(payment.tip),
        status: status as BillPaymentView["status"],
        createdAt: asString(payment.createdAt),
      },
    ];
  });
}

function parseBill(raw: unknown): BillView | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;

  const bill = raw as Record<string, unknown>;
  if (typeof bill.sessionId !== "string") return null;

  return {
    sessionId: bill.sessionId,
    tableNumber: asNumber(bill.tableNumber),
    restaurantName: asString(bill.restaurantName),
    currency: asString(bill.currency, "TND"),
    openedAt: asString(bill.openedAt),
    closedAt: typeof bill.closedAt === "string" ? bill.closedAt : null,
    total: asNumber(bill.total),
    paid: asNumber(bill.paid),
    remaining: asNumber(bill.remaining),
    orders: parseOrders(bill.orders),
    payments: parsePayments(bill.payments),
  };
}

function parseSplit(raw: unknown): BillSplitView {
  const payload = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const mode = String(payload.mode);

  const shares: BillShareView[] = Array.isArray(payload.shares)
    ? payload.shares.flatMap((entry) => {
        if (typeof entry !== "object" || entry === null) return [];
        const share = entry as Record<string, unknown>;
        if (typeof share.label !== "string") return [];
        return [{ label: share.label, amount: asNumber(share.amount) }];
      })
    : [];

  return {
    mode: (mode === "person" || mode === "item" ? mode : "equal") as BillSplitMode,
    total: asNumber(payload.total),
    shares,
  };
}

/** Guest bill of the token's table (null when no session exists yet). */
export async function getCustomerBill(
  supabase: SupabaseClient<Database>,
  token: string,
): Promise<BillView | null> {
  const { data, error } = await supabase.rpc("customer_bill", { p_token: token });

  if (error) {
    throw mapOrderActionError("billing.getCustomerBill", error.message);
  }

  return parseBill(data);
}

/** Staff view of one session. */
export async function getStaffBill(
  supabase: SupabaseClient<Database>,
  sessionId: string,
): Promise<BillView> {
  const { data, error } = await supabase.rpc("staff_table_bill", { p_session_id: sessionId });

  if (error) {
    throw mapOrderActionError("billing.getStaffBill", error.message);
  }

  const bill = parseBill(data);
  if (!bill) {
    throw new AppError("SESSION_NOT_FOUND", {
      internalMessage: `staff_table_bill returned: ${String(data)}`,
    });
  }

  return bill;
}

export async function getCustomerSplit(
  supabase: SupabaseClient<Database>,
  input: CustomerSplitInput,
): Promise<BillSplitView> {
  const { data, error } = await supabase.rpc("bill_split_by_token", {
    p_token: input.token,
    p_mode: input.mode,
    p_parts: input.parts ?? 0,
  });

  if (error) {
    throw mapOrderActionError("billing.getCustomerSplit", error.message);
  }

  return parseSplit(data);
}

export async function getStaffSplit(
  supabase: SupabaseClient<Database>,
  sessionId: string,
  mode: BillSplitMode,
  parts?: number,
): Promise<BillSplitView> {
  const { data, error } = await supabase.rpc("bill_split_by_session", {
    p_session_id: sessionId,
    p_mode: mode,
    p_parts: parts ?? 0,
  });

  if (error) {
    throw mapOrderActionError("billing.getStaffSplit", error.message);
  }

  return parseSplit(data);
}

/** Records a cash/card payment; balance checks happen in Postgres. */
export async function recordPayment(
  supabase: SupabaseClient<Database>,
  input: RecordPaymentInput,
): Promise<string> {
  const { data, error } = await supabase.rpc("record_table_payment", {
    p_session_id: input.sessionId,
    p_method: input.method,
    p_amount: input.amount,
    p_tip: input.tip ?? 0,
    p_order_id: input.orderId ?? undefined,
  });

  if (error) {
    throw mapOrderActionError("billing.recordPayment", error.message);
  }

  if (typeof data !== "string" || data.length === 0) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: "record_table_payment returned no payment id",
    });
  }

  return data;
}

export async function closeTableSession(
  supabase: SupabaseClient<Database>,
  sessionId: string,
): Promise<void> {
  const { error } = await supabase.rpc("close_table_session", { p_session_id: sessionId });

  if (error) {
    throw mapOrderActionError("billing.closeTableSession", error.message);
  }
}

/** Sessions the floor staff still has to settle (RLS: staff only). */
export async function listOpenSessions(
  supabase: SupabaseClient<Database>,
): Promise<OpenTableSessionView[]> {
  const { data, error } = await supabase
    .from("table_sessions")
    .select("id, table_id, opened_at, tables(number)")
    .is("closed_at", null)
    .order("opened_at", { ascending: true });

  if (error) {
    logServerError("billing.listOpenSessions", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return (data as unknown as Array<{
    id: string;
    table_id: string;
    opened_at: string;
    tables: { number: number } | null;
  }>)
    .filter((row) => row.tables !== null)
    .map((row) => ({
      id: row.id,
      tableId: row.table_id,
      tableNumber: row.tables?.number ?? 0,
      openedAt: row.opened_at,
    }));
}
