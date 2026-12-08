import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { Tables } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export type Restaurant = Pick<Tables<"restaurants">, "id" | "name" | "currency">;

/**
 * Single-tenant app: the staff table has no restaurant_id, so we operate on
 * the first restaurant row. Multi-tenant support would add staff.restaurant_id.
 */
export async function getPrimaryRestaurant(
  supabase: SupabaseClient<Database>,
): Promise<Restaurant> {
  const { data, error } = await supabase
    .from("restaurants")
    .select("id, name, currency")
    .order("name", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    logServerError("restaurant.getPrimary", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!data) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: "No restaurant configured in the database",
    });
  }

  return data;
}
