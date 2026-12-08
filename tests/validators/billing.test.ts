import { describe, expect, it } from "vitest";
import {
  closeSessionSchema,
  customerSplitSchema,
  recordPaymentSchema,
  splitSchema,
} from "@/lib/validators/billing";
import { loyaltyAdminSchema, loyaltySettingsSchema } from "@/lib/validators/loyalty";
import { createOrderSchema } from "@/lib/validators/order";

const SESSION_ID = "a3f1c2d4-0000-4000-8000-000000000001";
const ORDER_ID = "b4f1c2d4-0000-4000-8000-000000000002";
const ITEM_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const TOKEN = "abcdefghijklmnopqrstuvwx";

describe("recordPaymentSchema", () => {
  it("accepts a cash payment with a tip", () => {
    expect(
      recordPaymentSchema.safeParse({
        sessionId: SESSION_ID,
        method: "cash",
        amount: 12.5,
        tip: 1,
      }).success,
    ).toBe(true);
  });

  it("rejects online (provider) and unknown methods from staff", () => {
    for (const method of ["online", "bitcoin"]) {
      expect(
        recordPaymentSchema.safeParse({ sessionId: SESSION_ID, method, amount: 5 }).success,
      ).toBe(false);
    }
  });

  it("rejects zero, negative or huge amounts", () => {
    for (const amount of [0, -3, 10001]) {
      expect(
        recordPaymentSchema.safeParse({ sessionId: SESSION_ID, method: "card", amount }).success,
      ).toBe(false);
    }
  });

  it("rejects a negative tip and unknown keys", () => {
    expect(
      recordPaymentSchema.safeParse({
        sessionId: SESSION_ID,
        method: "card",
        amount: 5,
        tip: -1,
      }).success,
    ).toBe(false);

    expect(
      recordPaymentSchema.safeParse({
        sessionId: SESSION_ID,
        method: "card",
        amount: 5,
        status: "paid",
      }).success,
    ).toBe(false);
  });

  it("accepts an optional order id scoped to one person", () => {
    const parsed = recordPaymentSchema.parse({
      sessionId: SESSION_ID,
      method: "cash",
      amount: 8,
      orderId: ORDER_ID,
    });
    expect(parsed.orderId).toBe(ORDER_ID);
  });
});

describe("splitSchema", () => {
  it("requires parts for an equal split", () => {
    expect(splitSchema.safeParse({ mode: "equal" }).success).toBe(false);
    expect(splitSchema.safeParse({ mode: "equal", parts: 4 }).success).toBe(true);
  });

  it("allows per-person and per-dish without parts", () => {
    expect(splitSchema.safeParse({ mode: "person" }).success).toBe(true);
    expect(splitSchema.safeParse({ mode: "item" }).success).toBe(true);
  });

  it("caps the number of shares", () => {
    expect(splitSchema.safeParse({ mode: "equal", parts: 51 }).success).toBe(false);
    expect(splitSchema.safeParse({ mode: "equal", parts: 1 }).success).toBe(false);
    expect(splitSchema.safeParse({ mode: "equal", parts: 2.5 }).success).toBe(false);
  });
});

describe("customer bill requests", () => {
  it("requires a table token and nothing else", () => {
    expect(customerSplitSchema.safeParse({ token: TOKEN, mode: "person" }).success).toBe(true);
    expect(customerSplitSchema.safeParse({ token: TOKEN, mode: "person", sessionId: SESSION_ID }).success).toBe(
      false,
    );
  });

  it("requires a session id to close a table", () => {
    expect(closeSessionSchema.safeParse({ sessionId: SESSION_ID }).success).toBe(true);
    expect(closeSessionSchema.safeParse({}).success).toBe(false);
  });
});

describe("loyalty inputs", () => {
  it("refuses enrollment without explicit consent", () => {
    const base = { phone: "+21612345678" };
    expect(
      createOrderSchema.safeParse({
        token: TOKEN,
        person: "Amira",
        items: [{ menu_item_id: ITEM_ID, quantity: 1 }],
        loyalty: base,
      }).success,
    ).toBe(false);

    expect(
      createOrderSchema.safeParse({
        token: TOKEN,
        person: "Amira",
        items: [{ menu_item_id: ITEM_ID, quantity: 1 }],
        loyalty: { ...base, consent: true },
      }).success,
    ).toBe(true);
  });

  it("rejects an unusable phone", () => {
    expect(loyaltyAdminSchema.safeParse({ phone: "123" }).success).toBe(false);
    expect(loyaltyAdminSchema.safeParse({ phone: "+216 12 345 678" }).success).toBe(true);
  });

  it("bounds the threshold and retention settings", () => {
    expect(
      loyaltySettingsSchema.safeParse({ loyaltyRewardThreshold: 8, retentionDays: 90 }).success,
    ).toBe(true);
    expect(
      loyaltySettingsSchema.safeParse({ loyaltyRewardThreshold: 1, retentionDays: 90 }).success,
    ).toBe(false);
    expect(
      loyaltySettingsSchema.safeParse({ loyaltyRewardThreshold: 8, retentionDays: 3 }).success,
    ).toBe(false);
  });
});
