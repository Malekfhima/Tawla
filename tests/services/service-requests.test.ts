import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  createServiceRequest,
  handleServiceRequest,
  listOpenServiceRequests,
} from "@/lib/services/service-requests";
import type { ServiceRequestInput } from "@/lib/validators/service-request";

const requestId = "a3f1c2d4-0000-4000-8000-000000000001";
const input: ServiceRequestInput = {
  token: "abcdefghijklmnopqrstuvwx",
  type: "bill",
};

function rpcClient(errorMessage: string | null, data: unknown = requestId) {
  const rpc = vi.fn().mockResolvedValue({
    data: errorMessage ? null : data,
    error: errorMessage
      ? { message: errorMessage, code: "P0001", details: "", hint: "" }
      : null,
  });

  return { client: { rpc } as unknown as SupabaseClient<Database>, rpc };
}

function listClient(rows: unknown[], errorMessage: string | null = null) {
  const order = vi.fn().mockResolvedValue({
    data: rows,
    error: errorMessage ? { message: errorMessage } : null,
  });
  const eq = vi.fn(() => ({ order }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));

  return { client: { from } as unknown as SupabaseClient<Database>, from, eq };
}

describe("createServiceRequest", () => {
  const cases = [
    { sql: "invalid_table", code: "INVALID_TABLE", status: 404 },
    { sql: "invalid_service_type", code: "INVALID_SERVICE_TYPE", status: 400 },
    { sql: "service_rate_limited", code: "SERVICE_RATE_LIMITED", status: 429 },
  ] as const;

  for (const { sql, code, status } of cases) {
    it(`maps ${sql} to ${code} (${status}) with fr/ar/en messages`, async () => {
      const { client } = rpcClient(sql);

      try {
        await createServiceRequest(client, input);
        expect.unreachable("createServiceRequest should have thrown");
      } catch (error) {
        expect(error).toMatchObject({ code, status });
        const appError = error as { messages: Record<string, string> };
        expect(appError.messages.fr).toBeTruthy();
        expect(appError.messages.ar).toBeTruthy();
        expect(appError.messages.en).toBeTruthy();
        expect(appError.messages.fr).not.toContain(sql);
      }
    });
  }

  it("sets Retry-After when the per-table limit is reached", async () => {
    const { client } = rpcClient("service_rate_limited");

    await expect(createServiceRequest(client, input)).rejects.toMatchObject({
      retryAfterSeconds: 600,
    });
  });

  it("maps unknown database errors to a generic 500", async () => {
    const { client } = rpcClient("permission denied for function request_service");

    await expect(createServiceRequest(client, input)).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: 500,
    });
  });

  it("only sends the token and the type to Postgres", async () => {
    const { client, rpc } = rpcClient(null);

    const id = await createServiceRequest(client, input);

    expect(id).toBe(requestId);
    expect(rpc).toHaveBeenCalledWith("request_service", {
      p_token: "abcdefghijklmnopqrstuvwx",
      p_type: "bill",
    });
  });

  it("fails safely when the RPC returns no id", async () => {
    const { client } = rpcClient(null, null);

    await expect(createServiceRequest(client, input)).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
    });
  });
});

describe("listOpenServiceRequests", () => {
  it("maps rows with their table number, oldest first", async () => {
    const { client, eq } = listClient([
      {
        id: requestId,
        table_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
        type: "water",
        created_at: "2026-12-07T10:00:00.000Z",
        tables: { number: 4 },
      },
    ]);

    const requests = await listOpenServiceRequests(client);

    expect(requests).toEqual([
      {
        id: requestId,
        tableId: "0f8fad5b-d9cb-469f-a165-70867728950e",
        tableNumber: 4,
        type: "water",
        paymentMethod: null,
        createdAt: "2026-12-07T10:00:00.000Z",
      },
    ]);
    expect(eq).toHaveBeenCalledWith("status", "open");
  });

  it("drops rows with an unknown type or a missing table relation", async () => {
    const { client } = listClient([
      {
        id: requestId,
        table_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
        type: "refund",
        created_at: "2026-12-07T10:00:00.000Z",
        tables: { number: 4 },
      },
      {
        id: "b3f1c2d4-0000-4000-8000-000000000002",
        table_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
        type: "waiter",
        created_at: "2026-12-07T10:00:00.000Z",
        tables: null,
      },
    ]);

    expect(await listOpenServiceRequests(client)).toEqual([]);
  });

  it("turns a database error into a generic 500", async () => {
    const { client } = listClient([], "permission denied for table service_requests");

    await expect(listOpenServiceRequests(client)).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: 500,
    });
  });
});

describe("handleServiceRequest", () => {
  it("calls the RPC with the request id", async () => {
    const { client, rpc } = rpcClient(null, undefined);

    await handleServiceRequest(client, requestId);

    expect(rpc).toHaveBeenCalledWith("handle_service_request", { p_id: requestId });
  });

  const cases = [
    { sql: "not_staff", code: "FORBIDDEN", status: 403 },
    { sql: "service_request_not_found", code: "SERVICE_REQUEST_NOT_FOUND", status: 404 },
  ] as const;

  for (const { sql, code, status } of cases) {
    it(`maps ${sql} to ${code} (${status})`, async () => {
      const { client } = rpcClient(sql);

      await expect(handleServiceRequest(client, requestId)).rejects.toMatchObject({
        code,
        status,
      });
    });
  }
});
