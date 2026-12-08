import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  closeTableSession,
  getCustomerBill,
  getStaffBill,
  listOpenSessions,
  recordPayment,
} from "@/lib/services/billing";

const SESSION_ID = "a3f1c2d4-0000-4000-8000-000000000001";
const ORDER_ID = "b4f1c2d4-0000-4000-8000-000000000002";
const TOKEN = "abcdefghijklmnopqrstuvwx";

function rpcClient(errorMessage: string | null, data: unknown = undefined) {
  const rpc = vi.fn().mockResolvedValue({
    data: errorMessage ? null : data,
    error: errorMessage ? { message: errorMessage, code: "P0001", details: "", hint: "" } : null,
  });

  return { client: { rpc } as unknown as SupabaseClient<Database>, rpc };
}

const billPayload = {
  sessionId: SESSION_ID,
  tableNumber: 3,
  restaurantName: "Tawla",
  currency: "TND",
  openedAt: "2026-12-09T19:00:00.000Z",
  closedAt: null,
  total: 30,
  paid: 10,
  remaining: 20,
  orders: [
    {
      id: ORDER_ID,
      code: "A-12",
      personName: "Amira",
      status: "served",
      total: 20,
      paid: 10,
      items: [{ name: "Café", quantity: 2, shared: false }],
    },
    {
      id: "c5f1c2d4-0000-4000-8000-000000000003",
      personName: "Ghost",
      status: "teleported",
      total: 10,
    },
  ],
  payments: [
    {
      id: "d6f1c2d4-0000-4000-8000-000000000004",
      orderId: ORDER_ID,
      method: "cash",
      amount: 10,
      tip: 0,
      status: "paid",
      createdAt: "2026-12-09T19:30:00.000Z",
    },
    {
      id: "e7f1c2d4-0000-4000-8000-000000000005",
      method: "bitcoin",
      amount: 3,
      status: "paid",
    },
  ],
};

describe("getCustomerBill", () => {
  it("returns null when the table has no session yet", async () => {
    const { client } = rpcClient(null, null);
    expect(await getCustomerBill(client, TOKEN)).toBeNull();
  });

  it("parses totals, per-person lines and payments", async () => {
    const { client, rpc } = rpcClient(null, billPayload);
    const bill = await getCustomerBill(client, TOKEN);

    expect(rpc).toHaveBeenCalledWith("customer_bill", { p_token: TOKEN });
    expect(bill).toMatchObject({
      sessionId: SESSION_ID,
      tableNumber: 3,
      total: 30,
      paid: 10,
      remaining: 20,
    });
    // An unknown order status and an unknown payment method are dropped.
    expect(bill?.orders).toHaveLength(1);
    expect(bill?.orders[0]?.code).toBe("A-12");
    expect(bill?.payments).toHaveLength(1);
    expect(bill?.payments[0]?.method).toBe("cash");
  });

  it("maps a forged token to INVALID_TABLE", async () => {
    const { client } = rpcClient("invalid_table");

    await expect(getCustomerBill(client, "forged-token-000000")).rejects.toMatchObject({
      code: "INVALID_TABLE",
      status: 404,
    });
  });
});

describe("getStaffBill", () => {
  it("rejects a payload without session id", async () => {
    const { client } = rpcClient(null, { total: 10 });

    await expect(getStaffBill(client, SESSION_ID)).rejects.toMatchObject({
      code: "SESSION_NOT_FOUND",
      status: 404,
    });
  });
});

describe("recordPayment", () => {
  it("sends zero tip and no order when they are omitted", async () => {
    const { client, rpc } = rpcClient(null, "payment-id");

    await recordPayment(client, { sessionId: SESSION_ID, method: "cash", amount: 12 });

    expect(rpc).toHaveBeenCalledWith("record_table_payment", {
      p_session_id: SESSION_ID,
      p_method: "cash",
      p_amount: 12,
      p_tip: 0,
      // Optional RPC argument: omitted rather than sent as JSON null.
      p_order_id: undefined,
    });
  });

  it("maps overpayment to a 409", async () => {
    const { client } = rpcClient("amount_exceeds_balance");

    await expect(
      recordPayment(client, { sessionId: SESSION_ID, method: "card", amount: 999 }),
    ).rejects.toMatchObject({ code: "AMOUNT_EXCEEDS_BALANCE", status: 409 });
  });

  it("maps a closed session and an invalid amount", async () => {
    const closed = rpcClient("session_closed");
    await expect(
      recordPayment(closed.client, { sessionId: SESSION_ID, method: "cash", amount: 1 }),
    ).rejects.toMatchObject({ code: "SESSION_CLOSED" });

    const invalid = rpcClient("invalid_amount");
    await expect(
      recordPayment(invalid.client, { sessionId: SESSION_ID, method: "cash", amount: 1 }),
    ).rejects.toMatchObject({ code: "INVALID_AMOUNT" });
  });
});

describe("closeTableSession", () => {
  it("refuses to close an unsettled table", async () => {
    const { client } = rpcClient("session_not_settled");

    await expect(closeTableSession(client, SESSION_ID)).rejects.toMatchObject({
      code: "SESSION_NOT_SETTLED",
      status: 409,
    });
  });

  it("calls the RPC with the session id", async () => {
    const { client, rpc } = rpcClient(null, undefined);
    await closeTableSession(client, SESSION_ID);

    expect(rpc).toHaveBeenCalledWith("close_table_session", { p_session_id: SESSION_ID });
  });
});

describe("listOpenSessions", () => {
  it("maps table numbers and drops orphan rows", async () => {
    const order = vi.fn().mockResolvedValue({
      data: [
        { id: SESSION_ID, table_id: ORDER_ID, opened_at: "2026-12-09T19:00:00Z", tables: { number: 4 } },
        { id: "x", table_id: "y", opened_at: "2026-12-09T19:00:00Z", tables: null },
      ],
      error: null,
    });
    const is = vi.fn(() => ({ order }));
    const select = vi.fn(() => ({ is }));
    const from = vi.fn(() => ({ select }));

    const client = { from } as unknown as SupabaseClient<Database>;
    const sessions = await listOpenSessions(client);

    expect(is).toHaveBeenCalledWith("closed_at", null);
    expect(sessions).toEqual([
      { id: SESSION_ID, tableId: ORDER_ID, tableNumber: 4, openedAt: "2026-12-09T19:00:00Z" },
    ]);
  });
});
