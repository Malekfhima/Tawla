import { describe, expect, it } from "vitest";
import {
  createOrderSchema,
  personNameSchema,
  sanitizePersonName,
  tokenSchema,
} from "@/lib/validators/order";

const menuItemId = "0f8fad5b-d9cb-469f-a165-70867728950e";
const otherItemId = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

function validPayload() {
  return {
    token: "abcdefghijklmnopqrstuvwx",
    person: "Amira",
    items: [{ menu_item_id: menuItemId, quantity: 2 }],
    note: "Sans oignons",
  };
}

describe("order input validation", () => {
  it("accepts a valid order", () => {
    const parsed = createOrderSchema.safeParse(validPayload());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.items).toHaveLength(1);
      expect(parsed.data.note).toBe("Sans oignons");
    }
  });

  it("sanitizes the first name and collapses whitespace", () => {
    expect(sanitizePersonName("  A\u0000mira   Ben  ")).toBe("Amira Ben");
  });

  it("rejects an empty name after sanitizing", () => {
    expect(personNameSchema.safeParse("   \u0007  ").success).toBe(false);
  });

  it("rejects a name longer than 40 characters", () => {
    expect(personNameSchema.safeParse("a".repeat(41)).success).toBe(false);
    expect(personNameSchema.safeParse("a".repeat(40)).success).toBe(true);
  });

  it("rejects invalid table tokens", () => {
    expect(tokenSchema.safeParse("short").success).toBe(false);
    expect(tokenSchema.safeParse("bad token with spaces").success).toBe(false);
    expect(tokenSchema.safeParse("../etc/passwd").success).toBe(false);
  });

  it("rejects more than 30 lines", () => {
    const payload = validPayload();
    payload.items = Array.from({ length: 31 }, (_, index) => ({
      menu_item_id: index % 2 === 0 ? menuItemId : otherItemId,
      quantity: 1,
    }));
    expect(createOrderSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects quantities outside 1..20", () => {
    for (const quantity of [0, -1, 21, 1.5]) {
      expect(
        createOrderSchema.safeParse({
          ...validPayload(),
          items: [{ menu_item_id: menuItemId, quantity }],
        }).success,
      ).toBe(false);
    }

    for (const quantity of [1, 20]) {
      expect(
        createOrderSchema.safeParse({
          ...validPayload(),
          items: [{ menu_item_id: menuItemId, quantity }],
        }).success,
      ).toBe(true);
    }
  });

  it("rejects a note longer than 200 characters", () => {
    expect(
      createOrderSchema.safeParse({ ...validPayload(), note: "a".repeat(201) }).success,
    ).toBe(false);
  });

  it("never accepts a price from the browser", () => {
    expect(
      createOrderSchema.safeParse({
        ...validPayload(),
        total: 1,
      }).success,
    ).toBe(false);

    expect(
      createOrderSchema.safeParse({
        ...validPayload(),
        items: [{ menu_item_id: menuItemId, quantity: 1, unit_price: 0.001 }],
      }).success,
    ).toBe(false);
  });

  it("rejects an order with no items", () => {
    expect(createOrderSchema.safeParse({ ...validPayload(), items: [] }).success).toBe(false);
  });
});
