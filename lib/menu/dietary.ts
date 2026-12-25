import type { MenuCategoryView } from "@/types/app";

export interface AllergenOption {
  code: string;
  name: string;
}

/** Diets present in the menu (vegan, gluten-free…), once each. */
export function dietOptions(categories: MenuCategoryView[]): AllergenOption[] {
  const seen = new Map<string, string>();
  for (const category of categories) {
    for (const item of category.items) {
      for (const tag of item.dietaryTags) {
        if (tag.kind === "diet") seen.set(tag.code, tag.name);
      }
    }
  }
  return [...seen.entries()].map(([code, name]) => ({ code, name }));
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

/**
 * Folds a text for searching: "cafe" finds "Café", "oeuf" finds "Œuf" and the
 * Arabic letter variants people type interchangeably (أ/ا, ة/ه, ى/ي) match.
 */
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

export interface MenuFilterOptions {
  /** Dishes containing any of these allergens are hidden. */
  excludedAllergens?: ReadonlySet<string>;
  /** When set, dishes must carry every selected diet tag. */
  requiredDiets?: ReadonlySet<string>;
  /** Accent-insensitive search: every word must appear in the name or description. */
  search?: string;
}

/**
 * Combines allergen exclusion, diet selection and text search in one pass.
 * Empty categories are dropped so guests never see an empty heading.
 */
export function filterMenuCategories(
  categories: MenuCategoryView[],
  options: MenuFilterOptions = {},
): MenuCategoryView[] {
  const excluded = options.excludedAllergens ?? new Set<string>();
  const diets = options.requiredDiets ?? new Set<string>();
  const terms = normalizeSearch(options.search ?? "").split(" ").filter(Boolean);

  if (excluded.size === 0 && diets.size === 0 && terms.length === 0) return categories;

  return categories
    .map((category) => ({
      ...category,
      items: category.items.filter((item) => {
        if (
          item.dietaryTags.some((tag) => tag.kind === "allergen" && excluded.has(tag.code))
        ) {
          return false;
        }

        for (const required of diets) {
          const hasDiet = item.dietaryTags.some(
            (tag) => tag.kind === "diet" && tag.code === required,
          );
          if (!hasDiet) return false;
        }

        if (terms.length > 0) {
          const haystack = normalizeSearch(`${item.name} ${item.description ?? ""}`);
          if (!terms.every((term) => haystack.includes(term))) return false;
        }

        return true;
      }),
    }))
    .filter((category) => category.items.length > 0);
}
