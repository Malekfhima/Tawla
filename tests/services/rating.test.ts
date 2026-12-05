import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { submitOrderRating } from "@/lib/services/orders";
import type { OrderRatingInput } from "@/lib/validators/order";

const orderId = "a3f1c2d4-0000-4000-8000-000000000001";
const input: OrderRatingInput = { rating: 5, comment: "Excellent service" };

function clientReturning(errorMessage: string | null) {
  const rpc = vi.fn().mockResolvedValue({
    data: null,
    error: errorMessage
      ? { message: errorMessage, code: "P0001", details: "", hint: "" }
      : null,
  });

  return {
    client: { rpc } as unknown as SupabaseClient<Database>,
    rpc,
  };
}

describe("submitOrderRating", () => {
  const cases = [
    { sql: "order_not_found", code: "ORDER_NOT_FOUND", status: 404 },
    { sql: "order_not_served", code: "ORDER_NOT_SERVED", status: 409 },
    { sql: "already_rated", code: "ALREADY_RATED", status: 409 },
    { sql: "invalid_rating", code: "INVALID_RATING", status: 400 },
    { sql: "invalid_comment", code: "INVALID_INPUT", status: 400 },
  ] as const;

  for (const { sql, code, status } of cases) {
    it(`maps ${sql} to ${code} (${status})`, async () => {
      const { client } = clientReturning(sql);

      await expect(submitOrderRating(client, orderId, input)).rejects.toMatchObject({
        code,
        status,
      });
    });
  }

  it("maps unknown database errors to a generic 500", async () => {
    const { client } = clientReturning("permission denied for table order_ratings");

    await expect(submitOrderRating(client, orderId, input)).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: 500,
    });
  });

  it("sends the order id, rating, and comment to the RPC", async () => {
    const { client, rpc } = clientReturning(null);

    await submitOrderRating(client, orderId, input);

    expect(rpc).toHaveBeenCalledWith("submit_order_rating", {
      p_order_id: orderId,
      p_rating: 5,
      p_comment: "Excellent service",
    });
  });

  it("sends an empty comment when none is provided", async () => {
    const { client, rpc } = clientReturning(null);

    await submitOrderRating(client, orderId, { rating: 4 });

    expect(rpc).toHaveBeenCalledWith(
      "submit_order_rating",
      expect.objectContaining({ p_comment: "" }),
    );
  });
});
