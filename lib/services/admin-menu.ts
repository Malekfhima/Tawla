import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { MenuImageVariants, Tables } from "@/types/app";
import type { CategoryInput, MenuItemInput } from "@/lib/validators/menu";
import { AppError } from "@/lib/errors/app-error";
import { logServerError, logServerWarning } from "@/lib/logger";
import { getPrimaryRestaurant, type Restaurant } from "@/lib/services/restaurant";

export type CategoryRow = Tables<"categories">;
export type MenuItemRow = Tables<"menu_items">;
export type DietaryTagRow = Tables<"dietary_tags">;
export type AdminMenuItem = MenuItemRow & { tagIds: string[] };

/** PostgREST (PGRST205) and PostgreSQL (42P01) missing-table codes. */
function isMissingTable(code: string | undefined): boolean {
  return code === "PGRST205" || code === "42P01";
}
export type AdminCategory = CategoryRow & { items: AdminMenuItem[] };

/** Result of the server-side upload, ready to persist on menu_items. */
export interface MenuImagePayload {
  url: string;
  variants: MenuImageVariants;
  blur: string;
}

function imageColumns(image: MenuImagePayload | null) {
  return {
    image_url: image?.url ?? null,
    image_variants: image ? { ...image.variants } : null,
    image_blur: image?.blur ?? null,
  };
}

export interface AdminMenu {
  restaurant: Restaurant;
  categories: AdminCategory[];
  tags: DietaryTagRow[];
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

  // C1 migration may still be pending: the menu must stay editable without it.
  const tagsResult = await supabase
    .from("dietary_tags")
    .select("*")
    .order("position", { ascending: true });

  let tags: DietaryTagRow[] = [];
  if (tagsResult.error) {
    if (isMissingTable(tagsResult.error.code)) {
      logServerWarning("admin-menu.list.tags", "Dietary tags table missing (migration pending)");
    } else {
      logServerError("admin-menu.list.tags", tagsResult.error);
      throw new AppError("INTERNAL_ERROR", { internalMessage: tagsResult.error.message });
    }
  } else {
    tags = tagsResult.data;
  }

  const tagIdsByItem = new Map<string, string[]>();
  const itemIds = items.map((item) => item.id);
  if (itemIds.length > 0 && tags.length > 0) {
    const { data: links, error: linksError } = await supabase
      .from("menu_item_tags")
      .select("menu_item_id, tag_id")
      .in("menu_item_id", itemIds);

    if (linksError) {
      logServerError("admin-menu.list.itemTags", linksError);
      throw new AppError("INTERNAL_ERROR", { internalMessage: linksError.message });
    }

    for (const link of links) {
      const list = tagIdsByItem.get(link.menu_item_id) ?? [];
      list.push(link.tag_id);
      tagIdsByItem.set(link.menu_item_id, list);
    }
  }

  return {
    restaurant,
    tags,
    categories: categories.map((category) => ({
      ...category,
      items: items
        .filter((item) => item.category_id === category.id)
        .map((item) => ({ ...item, tagIds: tagIdsByItem.get(item.id) ?? [] })),
    })),
  };
}

/** Replaces a dish's allergen/diet assignments (admin RLS on menu_item_tags). */
async function setMenuItemTags(
  supabase: SupabaseClient<Database>,
  itemId: string,
  tagIds: string[],
): Promise<void> {
  const unique = [...new Set(tagIds)];
  // No tag selected: nothing to write. Also keeps item creation working while
  // the dietary_tags migration is still pending.
  if (unique.length === 0) return;

  const { error: deleteError } = await supabase
    .from("menu_item_tags")
    .delete()
    .eq("menu_item_id", itemId);

  if (deleteError) {
    logServerError("admin-menu.setMenuItemTags.clear", deleteError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: deleteError.message });
  }

  const { error: insertError } = await supabase
    .from("menu_item_tags")
    .insert(unique.map((tagId) => ({ menu_item_id: itemId, tag_id: tagId })));

  if (insertError) {
    logServerError("admin-menu.setMenuItemTags.insert", insertError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: insertError.message });
  }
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
  image: MenuImagePayload | null,
): Promise<string> {
  const position = await nextItemPosition(supabase, input.category_id);
  const { tag_ids: tagIds, ...fields } = input;
  const { data, error } = await supabase
    .from("menu_items")
    .insert({ ...fields, position, ...imageColumns(image), available: true })
    .select("id")
    .single();

  if (error) {
    logServerError("admin-menu.createMenuItem", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  await setMenuItemTags(supabase, data.id, tagIds);
  return data.id;
}

/**
 * `image` omitted keeps the current picture, `null` removes it, a payload
 * replaces it (the caller deletes the previous files).
 */
export async function updateMenuItem(
  supabase: SupabaseClient<Database>,
  itemId: string,
  input: MenuItemInput,
  image?: MenuImagePayload | null,
): Promise<void> {
  const { tag_ids: tagIds, ...fields } = input;
  const { error } = await supabase
    .from("menu_items")
    .update({
      ...fields,
      ...(image === undefined ? {} : imageColumns(image)),
    })
    .eq("id", itemId);

  if (error) {
    logServerError("admin-menu.updateMenuItem", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  await setMenuItemTags(supabase, itemId, tagIds);
}

/** Existing image URLs of an item, used before replacing or clearing them. */
export async function getMenuItemImageUrls(
  supabase: SupabaseClient<Database>,
  itemId: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("menu_items")
    .select("image_url, image_variants")
    .eq("id", itemId)
    .maybeSingle();

  if (error) {
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!data) return [];

  const variants = data.image_variants;
  const urls = new Set<string>();
  if (data.image_url) urls.add(data.image_url);

  if (variants && typeof variants === "object" && !Array.isArray(variants)) {
    for (const value of Object.values(variants)) {
      if (typeof value === "string") urls.add(value);
    }
  }

  return [...urls];
}

/** Removes the picture reference; the caller deletes the stored files. */
export async function clearMenuItemImage(
  supabase: SupabaseClient<Database>,
  itemId: string,
): Promise<void> {
  const { error } = await supabase
    .from("menu_items")
    .update(imageColumns(null))
    .eq("id", itemId);

  if (error) {
    logServerError("admin-menu.clearMenuItemImage", error);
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
