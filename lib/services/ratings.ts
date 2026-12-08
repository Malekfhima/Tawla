import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export interface RatingView {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  orderCode: string | null;
  personName: string;
  tableNumber: number;
}

type RatingRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  orders: {
    code: string | null;
    person_name: string;
    tables: { number: number } | null;
  } | null;
};

/** Latest guest ratings, staff-only through RLS. Low notes stay private. */
export async function listRecentRatings(
  supabase: SupabaseClient<Database>,
  limit = 100,
): Promise<RatingView[]> {
  const { data, error } = await supabase
    .from("order_ratings")
    .select("id, rating, comment, created_at, orders(code, person_name, tables(number))")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    logServerError("ratings.list", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return (data as unknown as RatingRow[])
    .filter((row) => row.orders !== null)
    .map((row) => ({
      id: row.id,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.created_at,
      orderCode: row.orders?.code ?? null,
      personName: row.orders?.person_name ?? "—",
      tableNumber: row.orders?.tables?.number ?? 0,
    }));
}
