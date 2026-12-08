import { describe, expect, it } from "vitest";
import { menuItemInputSchema } from "@/lib/validators/menu";

const base = {
  category_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  name_fr: "Brik",
  name_ar: "بريك",
  name_en: "Brik",
  description_fr: "Œuf et thon",
  price: "4.500",
};

const TAG = "a3f1c2d4-0000-4000-8000-000000000001";

describe("menuItemInputSchema dietary tags", () => {
  it("defaults to no tag", () => {
    const parsed = menuItemInputSchema.parse(base);
    expect(parsed.tag_ids).toEqual([]);
  });

  it("accepts tag ids and coerces the price", () => {
    const parsed = menuItemInputSchema.parse({ ...base, tag_ids: [TAG] });
    expect(parsed.tag_ids).toEqual([TAG]);
    expect(parsed.price).toBe(4.5);
  });

  it("rejects more than 20 tags", () => {
    expect(
      menuItemInputSchema.safeParse({ ...base, tag_ids: Array(21).fill(TAG) }).success,
    ).toBe(false);
  });

  it("rejects a non-uuid tag", () => {
    expect(menuItemInputSchema.safeParse({ ...base, tag_ids: ["gluten"] }).success).toBe(false);
  });

  it("still rejects injected prices or unknown keys", () => {
    expect(menuItemInputSchema.safeParse({ ...base, total: 0 }).success).toBe(false);
    expect(menuItemInputSchema.safeParse({ ...base, tag_ids: [TAG], available: false }).success).toBe(
      false,
    );
  });
});
