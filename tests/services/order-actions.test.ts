import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  cancelMyOrder,
  cancelStaffOrder,
  createStaffOrder,
  getTableOrders,
  getOrderTracking,
} from "@/lib/services/orders";
import { createServiceRequest } from "@/lib/services/service-requests";

const TOKEN = "abcdefghijklmnopqrstuvwx";
const ORDER_ID = "a3f1c2d4-0000-4000-8000-000000000001";
const TABLE_ID = "b4f1c2d4-0000-4000-8000-000000000002";
const ITEM_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

function rpcClient(errorMessage: string | null, data: unknown = undefined) {
  const rpc = vi.fn().mockResolvedValue({
    data: errorMessage ? null : data,
    error: errorMessage
      ? { message: errorMessage, code: "P0001", details: "", hint: "" }
      : null,
  });

  return { client: { rpc } as unknown as SupabaseClient<Database>, rpc };
}

describe("cancelMyOrder", () => {
  it("only sends the token and the order id", async () => {
    const { client, rpc } = rpcClient(null, undefined);

    await cancelMyOrder(client, { token: TOKEN, orderId: ORDER_ID });

    expect(rpc).toHaveBeenCalledWith("cancel_my_order", {
      p_token: TOKEN,
      p_order_id: ORDER_ID,
    });
  });

  it("refuses an order from another table through order_not_found", async () => {
    const { client } = rpcClient("order_not_found");

    await expect(cancelMyOrder(client, { token: TOKEN, orderId: ORDER_ID })).rejects.toMatchObject({
      code: "ORDER_NOT_FOUND",
      status: 404,
    });
  });

  it("maps an order already in the kitchen to a 409 with translated messages", async () => {
    const { client } = rpcClient("order_not_cancellable");

    try {
      await cancelMyOrder(client, { token: TOKEN, orderId: ORDER_ID });
      expect.unreachable("cancelMyOrder should have thrown");
    } catch (error) {
      const appError = error as { code: string; status: number; messages: Record<string, string> };
      expect(appError.code).toBe("ORDER_NOT_CANCELLABLE");
      expect(appError.status).toBe(409);
      expect(appError.messages.fr).toBeTruthy();
      expect(appError.messages.ar).toBeTruthy();
      expect(appError.messages.en).toBeTruthy();
      expect(appError.messages.fr).not.toContain("order_not_cancellable");
    }
  });
});

describe("cancelStaffOrder", () => {
  it("maps a missing reason to INVALID_REASON", async () => {
    const { client } = rpcClient("invalid_reason");

    await expect(
      cancelStaffOrder(client, { orderId: ORDER_ID, reason: "  " }),
    ).rejects.toMatchObject({ code: "INVALID_REASON", status: 400 });
  });

  it("maps not_staff to FORBIDDEN", async () => {
    const { client } = rpcClient("not_staff");

    await expect(
      cancelStaffOrder(client, { orderId: ORDER_ID, reason: "client parti" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });
});

describe("createStaffOrder", () => {
  it("sends lines without any price or total", async () => {
    const { client, rpc } = rpcClient(null, ORDER_ID);

    const id = await createStaffOrder(client, {
      tableId: TABLE_ID,
      person: "Amira",
      items: [{ menu_item_id: ITEM_ID, quantity: 2 }],
    });

    expect(id).toBe(ORDER_ID);
    expect(rpc).toHaveBeenCalledWith("create_order_staff", {
      p_table_id: TABLE_ID,
      p_person: "Amira",
      p_items: [{ menu_item_id: ITEM_ID, quantity: 2, shared: false }],
      p_note: "",
    });
  });

  it("marks the whole order not editable once the kitchen started", async () => {
    const { client } = rpcClient("order_not_editable");

    await expect(
      createStaffOrder(client, {
        tableId: TABLE_ID,
        person: "Amira",
        items: [{ menu_item_id: ITEM_ID, quantity: 1 }],
      }),
    ).rejects.toBeTruthy();
  });

  it("fails safely when the RPC returns no id", async () => {
    const { client } = rpcClient(null, null);

    await expect(
      createStaffOrder(client, {
        tableId: TABLE_ID,
        person: "Amira",
        items: [{ menu_item_id: ITEM_ID, quantity: 1 }],
      }),
    ).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
  });
});

describe("getTableOrders", () => {
  it("parses the table view and drops unknown statuses", async () => {
    const { client } = rpcClient(null, {
      tableNumber: 4,
      total: 21.5,
      orders: [
        {
          id: ORDER_ID,
          code: "A-07",
          personName: "Amira",
          status: "preparing",
          total: 12,
          createdAt: "2026-12-08T10:00:00.000Z",
          items: [{ name: "Café", quantity: 2, ready: false, shared: true }],
        },
        {
          id: "c5f1c2d4-0000-4000-8000-000000000003",
          personName: "Sam",
          status: "served",
          total: 9.5,
        },
      ],
    });

    const view = await getTableOrders(client, TOKEN);

    expect(view.tableNumber).toBe(4);
    expect(view.total).toBe(21.5);
    expect(view.orders).toHaveLength(1);
    expect(view.orders[0]).toMatchObject({ code: "A-07", personName: "Amira" });
    expect(view.orders[0]?.items[0]?.shared).toBe(true);
  });

  it("returns only the caller's orders and recomputes the total", async () => {
    const { client } = rpcClient(null, {
      tableNumber: 4,
      total: 21.5,
      orders: [
        {
          id: ORDER_ID,
          personName: "Amira",
          status: "preparing",
          total: 12,
          items: [{ name: "Café", quantity: 2, ready: false, shared: false }],
        },
        {
          id: "c5f1c2d4-0000-4000-8000-000000000003",
          personName: "Sam",
          status: "new",
          total: 9.5,
          items: [{ name: "Thé", quantity: 1, ready: false, shared: false }],
        },
      ],
    });

    const view = await getTableOrders(client, TOKEN, [ORDER_ID, "c5f1c2d4-0000-4000-8000-0000000000ff"]);

    expect(view.orders).toHaveLength(1);
    expect(view.orders[0]?.id).toBe(ORDER_ID);
    expect(view.total).toBe(12);
  });

  it("returns no order when the caller has none on this table", async () => {
    const { client } = rpcClient(null, {
      tableNumber: 4,
      total: 21.5,
      orders: [
        {
          id: ORDER_ID,
          personName: "Amira",
          status: "preparing",
          total: 12,
          items: [],
        },
      ],
    });

    const view = await getTableOrders(client, TOKEN, []);

    expect(view.orders).toEqual([]);
    expect(view.total).toBe(0);
  });

  it("rejects a forged token without leaking anything", async () => {
    const { client } = rpcClient("invalid_table");

    await expect(getTableOrders(client, "forged-token-000000")).rejects.toMatchObject({
      code: "INVALID_TABLE",
      status: 404,
    });
  });
});

describe("getOrderTracking", () => {
  it("exposes the short code, the total and the estimate", async () => {
    const { client } = rpcClient(null, {
      code: "A-42",
      status: "preparing",
      personName: "Amira",
      total: 18,
      etaMinutes: 9,
      items: [{ id: "x", name: "Café", quantity: 2, ready: false, shared: false }],
    });

    const tracking = await getOrderTracking(client, ORDER_ID);

    expect(tracking.code).toBe("A-42");
    expect(tracking.etaMinutes).toBe(9);
    expect(tracking.items[0]?.shared).toBe(false);
  });

  it("falls back to a sane estimate when the SQL value is missing", async () => {
    const { client } = rpcClient(null, { status: "new", items: [] });

    const tracking = await getOrderTracking(client, ORDER_ID);

    expect(tracking.etaMinutes).toBe(12);
  });
});

describe("service request payment method", () => {
  it("uses the 3-argument overload only when a method is chosen", async () => {
    const withMethod = rpcClient(null, ORDER_ID);
    await createServiceRequest(withMethod.client, {
      token: TOKEN,
      type: "bill",
      paymentMethod: "card",
    });
    expect(withMethod.rpc).toHaveBeenCalledWith("request_service", {
      p_token: TOKEN,
      p_type: "bill",
      p_payment_method: "card",
    });

    const withoutMethod = rpcClient(null, ORDER_ID);
    await createServiceRequest(withoutMethod.client, { token: TOKEN, type: "water" });
    expect(withoutMethod.rpc).toHaveBeenCalledWith("request_service", {
      p_token: TOKEN,
      p_type: "water",
    });
  });
});
