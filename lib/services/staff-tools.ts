import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { mapOrderActionError } from "@/lib/errors/map-supabase";

/** One-gesture sold-out (or back in stock) from the floor. Staff RPC only. */
export async function setMenuItemAvailable(
  supabase: SupabaseClient<Database>,
  itemId: string,
  available: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("set_menu_item_available", {
    p_item_id: itemId,
    p_available: available,
  });

  if (error) {
    throw mapOrderActionError("staff-tools.setMenuItemAvailable", error.message);
  }
}

/** Opens or closes a table; orders are refused while a table is closed. */
export async function setTableActive(
  supabase: SupabaseClient<Database>,
  tableId: string,
  active: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("set_table_active", {
    p_table_id: tableId,
    p_active: active,
  });

  if (error) {
    throw mapOrderActionError("staff-tools.setTableActive", error.message);
  }
}
