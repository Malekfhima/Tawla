import { describe, expect, it } from "vitest";
import { orderRatingSchema } from "@/lib/validators/order";

describe("order rating validation", () => {
  it("accepts ratings from 1 to 5", () => {
    for (const rating of [1, 2, 3, 4, 5]) {
      expect(orderRatingSchema.safeParse({ rating }).success).toBe(true);
    }
  });

  it("rejects ratings outside 1..5, decimals, and strings", () => {
    for (const rating of [0, 6, -1, 4.5, "5"]) {
      expect(orderRatingSchema.safeParse({ rating }).success).toBe(false);
    }
  });

  it("sanitizes the comment and treats an empty comment as absent", () => {
    const parsed = orderRatingSchema.safeParse({
      rating: 5,
      comment: "  Très   bon\nservice  ",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.comment).toBe("Très bon service");
    }

    const empty = orderRatingSchema.safeParse({ rating: 4, comment: "   " });
    expect(empty.success).toBe(true);
    if (empty.success) {
      expect(empty.data.comment).toBeUndefined();
    }
  });

  it("caps the comment at 300 characters", () => {
    expect(orderRatingSchema.safeParse({ rating: 3, comment: "a".repeat(300) }).success).toBe(true);
    expect(orderRatingSchema.safeParse({ rating: 3, comment: "a".repeat(301) }).success).toBe(false);
  });

  it("rejects unknown keys", () => {
    expect(
      orderRatingSchema.safeParse({ rating: 5, staffNote: "forged" }).success,
    ).toBe(false);
  });
});
