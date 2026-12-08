import type { MenuCategoryView } from "@/types/app";

export interface AllergenOption {
  code: string;
  name: string;
}

/** Allergens present in the menu, once each, in first-seen order. */
export function allergenOptions(categories: MenuCategoryView[]): AllergenOption[] {
  const seen = new Map<string, string>();
  for (const category of categories) {
    for (const item of category.items) {
      for (const tag of item.dietaryTags) {
        if (tag.kind === "allergen") seen.set(tag.code, tag.name);
      }
    }
  }
  return [...seen.entries()].map(([code, name]) => ({ code, name }));
}

/**
 * Hides dishes containing any selected allergen. Empty categories disappear so
 * the guest never scrolls through empty headings.
 */
export function filterCategoriesByAllergens(
  categories: MenuCategoryView[],
  excluded: ReadonlySet<string>,
): MenuCategoryView[] {
  if (excluded.size === 0) return categories;

  return categories
    .map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          !item.dietaryTags.some(
            (tag) => tag.kind === "allergen" && excluded.has(tag.code),
          ),
      ),
    }))
    .filter((category) => category.items.length > 0);
}
