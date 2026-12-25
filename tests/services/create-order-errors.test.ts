import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createOrder } from "@/lib/services/orders";
import type { CreateOrderInput } from "@/lib/validators/order";

const input: CreateOrderInput = {
  token: "abcdefghijklmnopqrstuvwx",
  person: "Amira",
  items: [
    {
      menu_item_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
      quantity: 2,
    },
  ],
  note: "Sans oignons",
};

function clientReturning(errorMessage: string | null, orderId = "order-uuid") {
  const rpc = vi.fn().mockResolvedValue({
    data: errorMessage ? null : orderId,
    error: errorMessage
      ? { message: errorMessage, code: "P0001", details: "", hint: "" }
      : null,
  });

  return {
    client: { rpc } as unknown as SupabaseClient<Database>,
    rpc,
  };
}

describe("createOrder SQL error mapping", () => {
  const cases = [
    { sql: "invalid_table", code: "INVALID_TABLE", status: 404 },
    { sql: "invalid_name", code: "INVALID_NAME", status: 400 },
    { sql: "invalid_items", code: "INVALID_ITEMS", status: 400 },
    { sql: "invalid_quantity", code: "INVALID_QUANTITY", status: 400 },
    { sql: "item_unavailable", code: "ITEM_UNAVAILABLE", status: 409 },
    { sql: "rate_limited", code: "RATE_LIMITED", status: 429 },
  ] as const;

  for (const { sql, code, status } of cases) {
    it(`maps ${sql} to ${code} (${status}) with fr/ar/en messages`, async () => {
      const { client } = clientReturning(sql);

      try {
        await createOrder(client, input);
        expect.unreachable("createOrder should have thrown");
      } catch (error) {
        expect(error).toMatchObject({ code, status });
        const appError = error as { messages: Record<string, string>; message: string };
        expect(appError.messages.fr).toBeTruthy();
        expect(appError.messages.ar).toBeTruthy();
        expect(appError.messages.en).toBeTruthy();
        // Internal SQL detail is kept for logs, never surfaced as a localized message.
        expect(appError.messages.fr).not.toContain(sql);
      }
    });
  }

  it("maps unknown database errors to a generic 500", async () => {
    const { client } = clientReturning("permission denied for table orders");

    await expect(createOrder(client, input)).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: 500,
    });
  });

  it("returns the created order id and only sends id + quantity to Postgres", async () => {
    const { client, rpc } = clientReturning(null, "a3f1c2d4-0000-4000-8000-000000000001");

    const orderId = await createOrder(client, input);

    expect(orderId).toBe("a3f1c2d4-0000-4000-8000-000000000001");
    expect(rpc).toHaveBeenCalledWith("create_order", {
      p_token: input.token,
      p_person: "Amira",
      p_items: [
        {
          menu_item_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
          quantity: 2,
          shared: false,
        },
      ],
      p_note: "Sans oignons",
    });

    const sentItems = rpc.mock.calls[0]?.[1]?.p_items as Array<Record<string, unknown>>;
    expect(sentItems[0]).not.toHaveProperty("unit_price");
    expect(sentItems[0]).not.toHaveProperty("price");
    expect(sentItems[0]).not.toHaveProperty("total");
  });

  it("sends an empty note when none is provided", async () => {
    const { client, rpc } = clientReturning(null);

    await createOrder(client, { ...input, note: undefined });

    expect(rpc).toHaveBeenCalledWith(
      "create_order",
      expect.objectContaining({ p_note: "" }),
    );
  });
});

describe("createOrder retries", () => {
  const requestId = "7b2d5f0e-3c1a-4d8e-9f60-1a2b3c4d5e6f";

  it("sends the request id so a retry returns the same order", async () => {
    const { client, rpc } = clientReturning(null);

    await expect(createOrder(client, { ...input, requestId })).resolves.toBe("order-uuid");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith(
      "create_order_once",
      expect.objectContaining({ p_request_id: requestId }),
    );
  });

  it("still orders when the idempotency migration is not applied", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: "not found", code: "PGRST202" } })
      .mockResolvedValueOnce({ data: "order-uuid", error: null });
    const client = { rpc } as unknown as SupabaseClient<Database>;

    await expect(createOrder(client, { ...input, requestId })).resolves.toBe("order-uuid");
    expect(rpc.mock.calls.map((call) => call[0])).toEqual(["create_order_once", "create_order"]);
  });

  it("does not send a second time on a real error", async () => {
    const { client, rpc } = clientReturning("rate_limited");

    await expect(createOrder(client, { ...input, requestId })).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
