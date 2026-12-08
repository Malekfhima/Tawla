import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { TableWithStats } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { getPrimaryRestaurant } from "@/lib/services/restaurant";

const TOKEN_BYTES = 24; // 32 base64url characters

export function generateTableToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export async function listTables(
  supabase: SupabaseClient<Database>,
): Promise<TableWithStats[]> {
  const restaurant = await getPrimaryRestaurant(supabase);

  // `select *` tolerates a pending migration (tables.active).
  const { data, error } = await supabase
    .from("tables")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("number", { ascending: true });

  if (error) {
    logServerError("tables.list", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return data.map((table) => ({
    ...table,
    active: (table as { active?: boolean }).active ?? true,
    qrPath: `/admin/tables/${table.id}/qr`,
  }));
}

export async function createTable(
  supabase: SupabaseClient<Database>,
  number: number,
): Promise<void> {
  const restaurant = await getPrimaryRestaurant(supabase);

  const { error } = await supabase.from("tables").insert({
    restaurant_id: restaurant.id,
    number,
    token: generateTableToken(),
  });

  if (error) {
    if (error.code === "23505") {
      throw new AppError("DUPLICATE_TABLE", { internalMessage: error.message });
    }
    logServerError("tables.create", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }
}

/** Rotating the token immediately invalidates every previously printed QR code. */
export async function regenerateTableToken(
  supabase: SupabaseClient<Database>,
  tableId: string,
): Promise<string> {
  const token = generateTableToken();
  const { data, error } = await supabase
    .from("tables")
    .update({ token })
    .eq("id", tableId)
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError("tables.regenerateToken", error, { tableId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!data) {
    throw new AppError("TABLE_NOT_FOUND", { internalMessage: `Table not found: ${tableId}` });
  }

  return token;
}


export interface QRTable {
  id: string;
  number: number;
  token: string;
  restaurantName: string;
}

export async function getTableForQr(
  supabase: SupabaseClient<Database>,
  tableId: string,
): Promise<QRTable | null> {
  const { data, error } = await supabase
    .from("tables")
    .select("id, number, token, restaurants(name)")
    .eq("id", tableId)
    .maybeSingle();

  if (error) {
    logServerError("tables.getTableForQr", error, { tableId });
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!data || !data.restaurants) return null;

  return {
    id: data.id,
    number: data.number,
    token: data.token,
    restaurantName: data.restaurants.name,
  };
}

export interface TableNumberView {
  id: string;
  number: number;
  active: boolean;
}

/** Numbers only: the QR token never travels to the floor staff screens. */
export async function listTableNumbers(
  supabase: SupabaseClient<Database>,
): Promise<TableNumberView[]> {
  const restaurant = await getPrimaryRestaurant(supabase);

  const { data, error } = await supabase
    .from("tables")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("number", { ascending: true });

  if (error) {
    logServerError("tables.listNumbers", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return data.map((table) => ({
    id: table.id,
    number: table.number,
    active: (table as { active?: boolean }).active ?? true,
  }));
}
