import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { listTableNumbers, listTables } from "@/lib/services/tables";

const RESTAURANT_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

/**
 * Minimal PostgREST stub: `tables` filters by restaurant, `restaurants` returns
 * the single configured row. Results are awaitable and chainable.
 */
function client(rows: Array<Record<string, unknown>>) {
  function builder(result: { data: unknown; error: unknown }) {
    const chain = {
      eq: () => chain,
      order: () => chain,
      limit: () => chain,
      maybeSingle: async () => ({ data: Array.isArray(result.data) ? result.data[0] : null, error: result.error }),
      then: (resolve: (value: unknown) => unknown) => resolve(result),
    };
    return chain;
  }

  const from = vi.fn((table: string) => {
    if (table === "restaurants") {
      return {
        select: () => builder({ data: [{ id: RESTAURANT_ID }], error: null }),
      };
    }
    return {
      select: () => builder({ data: rows, error: null }),
    };
  });

  return { from } as unknown as SupabaseClient<Database>;
}

describe("table reads before the Phase D migration", () => {
  it("defaults active to true when the column is missing", async () => {
    const supabase = client([
      { id: "t1", number: 1, token: "tok-1" },
      { id: "t2", number: 2, token: "tok-2" },
    ]);

    await expect(listTableNumbers(supabase)).resolves.toEqual([
      { id: "t1", number: 1, active: true },
      { id: "t2", number: 2, active: true },
    ]);
  });

  it("keeps the stored value once the column exists", async () => {
    const supabase = client([
      { id: "t1", number: 1, token: "tok-1", active: false },
    ]);

    const [table] = await listTables(supabase);
    expect(table).toMatchObject({ id: "t1", active: false, qrPath: "/admin/tables/t1/qr" });
  });
});
