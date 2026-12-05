import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { Language, MenuCategoryView, MenuItemView, MenuView } from "@/types/app";
import { tokenSchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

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
      "id, category_id, name_fr, name_ar, name_en, description_fr, price, image_url, available, position",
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
