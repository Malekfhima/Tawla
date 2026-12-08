import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  setMenuItemAvailable,
  setTableActive,
} from "@/lib/services/staff-tools";

const ITEM_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const TABLE_ID = "a3f1c2d4-0000-4000-8000-000000000001";

function client(result: { error: { message: string } | null } = { error: null }) {
  const rpc = vi.fn().mockResolvedValue({ data: null, error: result.error });
  return { client: { rpc } as unknown as SupabaseClient<Database>, rpc };
}

describe("setMenuItemAvailable", () => {
  it("calls the staff RPC with the item and target state", async () => {
    const { client: fake, rpc } = client();
    await setMenuItemAvailable(fake, ITEM_ID, false);
    expect(rpc).toHaveBeenCalledWith("set_menu_item_available", {
      p_item_id: ITEM_ID,
      p_available: false,
    });
  });

  it("refuses an anonymous caller through not_staff", async () => {
    const { client: fake } = client({ error: { message: "not_staff" } });
    await expect(setMenuItemAvailable(fake, ITEM_ID, false)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("maps a forged item id without leaking SQL", async () => {
    const { client: fake } = client({ error: { message: "invalid_item" } });
    await expect(setMenuItemAvailable(fake, ITEM_ID, false)).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });
});

describe("setTableActive", () => {
  it("calls the staff RPC", async () => {
    const { client: fake, rpc } = client();
    await setTableActive(fake, TABLE_ID, true);
    expect(rpc).toHaveBeenCalledWith("set_table_active", {
      p_table_id: TABLE_ID,
      p_active: true,
    });
  });

  it("maps a forged table id", async () => {
    const { client: fake } = client({ error: { message: "invalid_table" } });
    await expect(setTableActive(fake, TABLE_ID, false)).rejects.toMatchObject({
      code: "INVALID_TABLE",
    });
  });
});
