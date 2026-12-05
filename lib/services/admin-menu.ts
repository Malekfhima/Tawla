import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { Tables } from "@/types/app";
import type { CategoryInput, MenuItemInput } from "@/lib/validators/menu";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { getPrimaryRestaurant, type Restaurant } from "@/lib/services/restaurant";

export type CategoryRow = Tables<"categories">;
export type MenuItemRow = Tables<"menu_items">;
export type AdminCategory = CategoryRow & { items: MenuItemRow[] };

export interface AdminMenu {
  restaurant: Restaurant;
  categories: AdminCategory[];
}

export async function listAdminMenu(supabase: SupabaseClient<Database>): Promise<AdminMenu> {
  const restaurant = await getPrimaryRestaurant(supabase);

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("position", { ascending: true });

  if (categoriesError) {
    logServerError("admin-menu.list.categories", categoriesError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: categoriesError.message });
  }

  const categoryIds = categories.map((category) => category.id);

  let items: MenuItemRow[] = [];
  if (categoryIds.length > 0) {
    const { data, error } = await supabase
      .from("menu_items")
      .select("*")
      .in("category_id", categoryIds)
      .order("position", { ascending: true });

    if (error) {
      logServerError("admin-menu.list.items", error);
      throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
    }
    items = data;
  }

  return {
    restaurant,
    categories: categories.map((category) => ({
      ...category,
      items: items.filter((item) => item.category_id === category.id),
    })),
  };
}

async function nextCategoryPosition(
  supabase: SupabaseClient<Database>,
  restaurantId: string,
): Promise<number> {
  const { data, error } = await supabase
    .from("categories")
    .select("position")
    .eq("restaurant_id", restaurantId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  return data ? data.position + 1 : 0;
}

async function nextItemPosition(
  supabase: SupabaseClient<Database>,
  categoryId: string,
): Promise<number> {
  const { data, error } = await supabase
    .from("menu_items")
    .select("position")
    .eq("category_id", categoryId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  return data ? data.position + 1 : 0;
}

export async function createCategory(
  supabase: SupabaseClient<Database>,
  restaurantId: string,
  input: CategoryInput,
): Promise<string> {
  const position = await nextCategoryPosition(supabase, restaurantId);
  const { data, error } = await supabase
    .from("categories")
    .insert({ ...input, restaurant_id: restaurantId, position })
    .select("id")
    .single();

  if (error) {
    logServerError("admin-menu.createCategory", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return data.id;
}

export async function updateCategory(
  supabase: SupabaseClient<Database>,
  categoryId: string,
  input: CategoryInput,
): Promise<void> {
  const { error } = await supabase.from("categories").update(input).eq("id", categoryId);

  if (error) {
    logServerError("admin-menu.updateCategory", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }
}

/** Swaps positions with the previous (-1) or next (+1) category. */
export async function moveCategory(
  supabase: SupabaseClient<Database>,
  categoryId: string,
  direction: -1 | 1,
): Promise<void> {
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, position")
    .order("position", { ascending: true });

  if (error) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  const index = categories.findIndex((category) => category.id === categoryId);
  const target = index + direction;
  const current = categories[index];
  const other = categories[target];

  if (index === -1 || !current || !other) return;

  const { error: swapError } = await supabase
    .from("categories")
    .update({ position: other.position })
    .eq("id", current.id);

  if (swapError) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: swapError.message });
  }

  const { error: swapOtherError } = await supabase
    .from("categories")
    .update({ position: current.position })
    .eq("id", other.id);

  if (swapOtherError) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: swapOtherError.message });
  }
}

export async function createMenuItem(
  supabase: SupabaseClient<Database>,
  input: MenuItemInput,
  imageUrl: string | null,
): Promise<string> {
  const position = await nextItemPosition(supabase, input.category_id);
  const { data, error } = await supabase
    .from("menu_items")
    .insert({ ...input, position, image_url: imageUrl, available: true })
    .select("id")
    .single();

  if (error) {
    logServerError("admin-menu.createMenuItem", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return data.id;
}

export async function updateMenuItem(
  supabase: SupabaseClient<Database>,
  itemId: string,
  input: MenuItemInput,
  imageUrl?: string,
): Promise<void> {
  const { error } = await supabase
    .from("menu_items")
    .update({
      ...input,
      ...(imageUrl ? { image_url: imageUrl } : {}),
    })
    .eq("id", itemId);

  if (error) {
    logServerError("admin-menu.updateMenuItem", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }
}

/** `available = false` covers both temporary sold-out and hiding from guests. */
export async function setMenuItemAvailable(
  supabase: SupabaseClient<Database>,
  itemId: string,
  available: boolean,
): Promise<void> {
  const { error } = await supabase
    .from("menu_items")
    .update({ available })
    .eq("id", itemId);

  if (error) {
    logServerError("admin-menu.setMenuItemAvailable", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }
}

export async function moveMenuItem(
  supabase: SupabaseClient<Database>,
  itemId: string,
  direction: -1 | 1,
): Promise<void> {
  const { data: item, error: itemError } = await supabase
    .from("menu_items")
    .select("id, category_id")
    .eq("id", itemId)
    .maybeSingle();

  if (itemError) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: itemError.message });
  }
  if (!item) throw new AppError("INVALID_INPUT", { internalMessage: "Menu item not found" });

  const { data: items, error } = await supabase
    .from("menu_items")
    .select("id, position")
    .eq("category_id", item.category_id)
    .order("position", { ascending: true });

  if (error) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  const index = items.findIndex((candidate) => candidate.id === itemId);
  const target = index + direction;
  const current = items[index];
  const other = items[target];

  if (index === -1 || !current || !other) return;

  const { error: firstError } = await supabase
    .from("menu_items")
    .update({ position: other.position })
    .eq("id", current.id);
  if (firstError) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: firstError.message });
  }

  const { error: secondError } = await supabase
    .from("menu_items")
    .update({ position: current.position })
    .eq("id", other.id);
  if (secondError) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: secondError.message });
  }
}
