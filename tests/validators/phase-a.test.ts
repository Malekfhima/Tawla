import { describe, expect, it } from "vitest";
import {
  cancelOrderSchema,
  createOrderSchema,
  orderLineSchema,
  staffCancelOrderSchema,
  staffOrderSchema,
  staffUpdateOrderSchema,
} from "@/lib/validators/order";
import {
  cancelServiceRequestSchema,
  serviceRequestSchema,
} from "@/lib/validators/service-request";

const ITEM_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const ORDER_ID = "a3f1c2d4-0000-4000-8000-000000000001";
const TABLE_ID = "b4f1c2d4-0000-4000-8000-000000000002";
const TOKEN = "abcdefghijklmnopqrstuvwx";

describe("order lines", () => {
  it("accepts the optional shared flag", () => {
    const parsed = orderLineSchema.parse({
      menu_item_id: ITEM_ID,
      quantity: 2,
      shared: true,
    });
    expect(parsed.shared).toBe(true);
  });

  it("still rejects a price sent by the browser", () => {
    const result = orderLineSchema.safeParse({
      menu_item_id: ITEM_ID,
      quantity: 1,
      price: 0.5,
    });
    expect(result.success).toBe(false);
  });

  it("keeps the whole order strict (no status, no total)", () => {
    const result = createOrderSchema.safeParse({
      token: TOKEN,
      person: "Amira",
      items: [{ menu_item_id: ITEM_ID, quantity: 1, shared: false }],
      total: 0,
    });
    expect(result.success).toBe(false);
  });
});

describe("guest cancellation", () => {
  it("requires both the table token and the order id", () => {
    expect(cancelOrderSchema.safeParse({ token: TOKEN, orderId: ORDER_ID }).success).toBe(true);
    expect(cancelOrderSchema.safeParse({ orderId: ORDER_ID }).success).toBe(false);
    expect(cancelOrderSchema.safeParse({ token: TOKEN, orderId: "not-a-uuid" }).success).toBe(
      false,
    );
  });
});

describe("staff cancellation", () => {
  it("trims the reason and requires at least 3 characters", () => {
    const parsed = staffCancelOrderSchema.parse({ orderId: ORDER_ID, reason: "  client parti  " });
    expect(parsed.reason).toBe("client parti");

    expect(
      staffCancelOrderSchema.safeParse({ orderId: ORDER_ID, reason: "  x " }).success,
    ).toBe(false);
  });

  it("caps the reason at 200 characters", () => {
    expect(
      staffCancelOrderSchema.safeParse({ orderId: ORDER_ID, reason: "a".repeat(201) }).success,
    ).toBe(false);
  });
});

describe("staff-assisted order", () => {
  it("requires a valid table, a first name and at least one dish", () => {
    const valid = {
      tableId: TABLE_ID,
      person: "Amira",
      items: [{ menu_item_id: ITEM_ID, quantity: 1 }],
    };

    expect(staffOrderSchema.safeParse(valid).success).toBe(true);
    expect(staffOrderSchema.safeParse({ ...valid, tableId: "4" }).success).toBe(false);
    expect(staffOrderSchema.safeParse({ ...valid, person: " " }).success).toBe(false);
    expect(staffOrderSchema.safeParse({ ...valid, items: [] }).success).toBe(false);
  });

  it("refuses more than 30 lines", () => {
    const items = Array.from({ length: 31 }, () => ({
      menu_item_id: ITEM_ID,
      quantity: 1,
    }));

    expect(
      staffOrderSchema.safeParse({ tableId: TABLE_ID, person: "Amira", items }).success,
    ).toBe(false);
  });

  it("requires the order id when editing", () => {
    const base = {
      tableId: TABLE_ID,
      person: "Amira",
      items: [{ menu_item_id: ITEM_ID, quantity: 1 }],
    };

    expect(staffUpdateOrderSchema.safeParse(base).success).toBe(false);
    expect(staffUpdateOrderSchema.safeParse({ ...base, orderId: ORDER_ID }).success).toBe(true);
  });
});

describe("service requests", () => {
  it("accepts a payment method only on a bill request", () => {
    expect(
      serviceRequestSchema.safeParse({ token: TOKEN, type: "bill", paymentMethod: "cash" }).success,
    ).toBe(true);

    expect(
      serviceRequestSchema.safeParse({ token: TOKEN, type: "waiter", paymentMethod: "card" })
        .success,
    ).toBe(false);
  });

  it("rejects an unknown payment method instead of sending it to Postgres", () => {
    expect(
      serviceRequestSchema.safeParse({ token: TOKEN, type: "bill", paymentMethod: "bitcoin" })
        .success,
    ).toBe(false);
  });

  it("scopes cancellation to a token and a request id", () => {
    expect(
      cancelServiceRequestSchema.safeParse({ token: TOKEN, requestId: ORDER_ID }).success,
    ).toBe(true);
    expect(cancelServiceRequestSchema.safeParse({ token: TOKEN }).success).toBe(false);
  });
});
