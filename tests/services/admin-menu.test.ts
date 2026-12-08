import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { listAdminMenu, updateMenuItem } from "@/lib/services/admin-menu";

const RESTAURANT_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const ITEM_ID = "a3f1c2d4-0000-4000-8000-000000000009";

function chain(result: { data: unknown; error: unknown }) {
  const builder = {
    eq: () => builder,
    in: () => builder,
    order: () => builder,
    limit: () => builder,
    maybeSingle: async () => ({ data: Array.isArray(result.data) ? result.data[0] : result.data, error: result.error }),
    then: (resolve: (value: unknown) => unknown) => resolve(result),
  };
  return builder;
}

/**
 * `dietary_tags` answers with a PostgREST "missing table" error to simulate a
 * database where the C1 migration has not run yet.
 */
function client(options: { tagsMissing: boolean; updates?: string[] }) {
  const from = vi.fn((table: string) => {
    if (table === "restaurants") {
      return { select: () => chain({ data: [{ id: RESTAURANT_ID, name: "Tawla", currency: "TND" }], error: null }) };
    }
    if (table === "categories") {
      return {
        select: () =>
          chain({
            data: [{ id: "cat-1", restaurant_id: RESTAURANT_ID, name_fr: "Boissons", position: 0 }],
            error: null,
          }),
      };
    }
    if (table === "menu_items") {
      return {
        select: () =>
          chain({
            data: [
              {
                id: ITEM_ID,
                category_id: "cat-1",
                name_fr: "Thé",
                name_ar: "شاي",
                name_en: "Tea",
                description_fr: null,
                price: 1.5,
                image_url: null,
                image_variants: null,
                image_blur: null,
                available: true,
                position: 0,
              },
            ],
            error: null,
          }),
        update: () => ({
          eq: () => chain({ data: null, error: null }),
        }),
      };
    }
    if (table === "dietary_tags") {
      return {
        select: () =>
          chain(
            options.tagsMissing
              ? {
                  data: null,
                  error: {
                    code: "PGRST205",
                    message: "Could not find the table 'public.dietary_tags' in the schema cache",
                  },
                }
              : { data: [], error: null },
          ),
      };
    }
    if (table === "menu_item_tags") {
      options.updates?.push("menu_item_tags");
      return {
        select: () => chain({ data: [], error: null }),
        delete: () => ({ eq: () => chain({ data: null, error: null }) }),
        insert: () => chain({ data: null, error: null }),
      };
    }
    throw new Error(`unexpected table ${table}`);
  });

  return { from } as unknown as SupabaseClient<Database>;
}

describe("listAdminMenu before the C1 migration", () => {
  it("still lists the menu when dietary_tags is missing", async () => {
    const menu = await listAdminMenu(client({ tagsMissing: true }));

    expect(menu.tags).toEqual([]);
    expect(menu.categories[0]?.items[0]).toMatchObject({ id: ITEM_ID, tagIds: [] });
  });
});

describe("updateMenuItem without tags", () => {
  it("does not touch menu_item_tags when no tag is selected", async () => {
    const updates: string[] = [];

    await updateMenuItem(
      client({ tagsMissing: true, updates }),
      ITEM_ID,
      {
        category_id: "cat-1",
        name_fr: "Thé",
        name_ar: "شاي",
        name_en: "Tea",
        description_fr: null,
        price: 1.5,
        tag_ids: [],
      },
      undefined,
    );

    expect(updates).toEqual([]);
  });
});