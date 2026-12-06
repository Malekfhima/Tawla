import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type {
  Language,
  MenuCategoryView,
  MenuImageVariants,
  MenuItemView,
  MenuView,
} from "@/types/app";
import { tokenSchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

function toImageVariants(value: unknown): MenuImageVariants | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (
    typeof raw.thumb !== "string" ||
    typeof raw.card !== "string" ||
    typeof raw.full !== "string"
  ) {
    return null;
  }
  return { thumb: raw.thumb, card: raw.card, full: raw.full };
}

/**
 * Public read: resolves a table token and returns only available items,
 * ordered by position. RLS grants anonymous SELECT on the menu.
 */
export async function getMenuByToken(
  supabase: SupabaseClient<Database>,
  rawToken: string,
  language: Language,
): Promise<MenuView | null> {
  const token = tokenSchema.safeParse(rawToken);
  if (!token.success) return null;

  // RPC rather than a public SELECT on tables: tokens must not be listable.
  const { data: tables, error: tableError } = await supabase.rpc("get_table_by_token", {
    p_token: token.data,
  });

  if (tableError) {
    logServerError("menu.getMenuByToken.table", tableError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: tableError.message });
  }

  const table = tables[0];
  if (!table) return null;

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, name_fr, name_ar, name_en, position")
    .eq("restaurant_id", table.restaurant_id)
    .order("position", { ascending: true });

  if (categoriesError) {
    logServerError("menu.getMenuByToken.categories", categoriesError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: categoriesError.message });
  }

  const categoryIds = categories.map((category) => category.id);
  if (categoryIds.length === 0) {
    return {
      restaurant: {
        id: table.restaurant_id,
        name: table.restaurant_name,
        currency: table.currency,
      },
      table: { id: table.id, number: table.number },
      language,
      categories: [],
    };
  }

  const { data: items, error: itemsError } = await supabase
    .from("menu_items")
    .select(
      "id, category_id, name_fr, name_ar, name_en, description_fr, price, image_url, image_variants, image_blur, available, position",
    )
    .in("category_id", categoryIds)
    .eq("available", true)
    .order("position", { ascending: true });

  if (itemsError) {
    logServerError("menu.getMenuByToken.items", itemsError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: itemsError.message });
  }

  const itemsByCategory = new Map<string, MenuItemView[]>();

  for (const item of items) {
    const view: MenuItemView = {
      id: item.id,
      categoryId: item.category_id,
      name: item[`name_${language}`],
      description: item.description_fr,
      price: Number(item.price),
      imageUrl: item.image_url,
      imageVariants: toImageVariants(item.image_variants),
      imageBlur: item.image_blur,
      available: item.available,
      position: item.position,
    };

    const list = itemsByCategory.get(item.category_id) ?? [];
    list.push(view);
    itemsByCategory.set(item.category_id, list);
  }

  const mappedCategories: MenuCategoryView[] = categories
    .map((category) => ({
      id: category.id,
      name: category[`name_${language}`],
      position: category.position,
      items: itemsByCategory.get(category.id) ?? [],
    }))
    .filter((category) => category.items.length > 0);

  return {
    restaurant: {
      id: table.restaurant_id,
      name: table.restaurant_name,
      currency: table.currency,
    },
    table: { id: table.id, number: table.number },
    language,
    categories: mappedCategories,
  };
}

export interface StaffMenuItemView {
  id: string;
  name: string;
  price: number;
}

export interface StaffMenuCategoryView {
  id: string;
  name: string;
  items: StaffMenuItemView[];
}

/**
 * Compact menu for the waiter's order form. Only available items are listed:
 * an order created in the staff space must be cookable right away.
 */
export async function getStaffMenu(
  supabase: SupabaseClient<Database>,
): Promise<StaffMenuCategoryView[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name_fr, position, menu_items(id, name_fr, price, available, position)")
    .order("position", { ascending: true });

  if (error) {
    logServerError("menu.getStaffMenu", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return data
    .map((category) => ({
      id: category.id,
      name: category.name_fr,
      items: (category.menu_items ?? [])
        .filter((item) => item.available)
        .sort((a, b) => a.position - b.position)
        .map((item) => ({
          id: item.id,
          name: item.name_fr,
          price: Number(item.price),
        })),
    }))
    .filter((category) => category.items.length > 0);
}
