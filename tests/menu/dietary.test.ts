import { describe, expect, it } from "vitest";
import { allergenOptions, filterCategoriesByAllergens } from "@/lib/menu/dietary";
import type { MenuCategoryView, MenuItemView } from "@/types/app";

function item(
  id: string,
  tags: Array<{ code: string; kind: "allergen" | "diet"; name: string }>,
): MenuItemView {
  return {
    id,
    categoryId: "category",
    name: id,
    description: null,
    price: 3,
    imageUrl: null,
    imageVariants: null,
    imageBlur: null,
    dietaryTags: tags.map((tag) => ({ id: `${id}-${tag.code}`, ...tag })),
    available: true,
    position: 0,
  };
}

const menu: MenuCategoryView[] = [
  {
    id: "c1",
    name: "Entrées",
    position: 0,
    items: [
      item("brik", [{ code: "gluten", kind: "allergen", name: "Gluten" }]),
      item("salade", [{ code: "vegan", kind: "diet", name: "Végan" }]),
    ],
  },
  {
    id: "c2",
    name: "Plats",
    position: 1,
    items: [
      item("couscous", [
        { code: "gluten", kind: "allergen", name: "Gluten" },
        { code: "peanuts", kind: "allergen", name: "Arachides" },
      ]),
      item("poisson", [{ code: "fish", kind: "allergen", name: "Poisson" }]),
    ],
  },
];

describe("allergenOptions", () => {
  it("deduplicates allergens and ignores diets", () => {
    expect(allergenOptions(menu)).toEqual([
      { code: "gluten", name: "Gluten" },
      { code: "peanuts", name: "Arachides" },
      { code: "fish", name: "Poisson" },
    ]);
  });

  it("returns nothing for a menu without tags", () => {
    expect(allergenOptions([])).toEqual([]);
  });
});

describe("filterCategoriesByAllergens", () => {
  it("hides dishes containing a selected allergen", () => {
    const filtered = filterCategoriesByAllergens(menu, new Set(["gluten"]));

    expect(filtered.map((category) => category.id)).toEqual(["c1", "c2"]);
    expect(filtered[0]?.items.map((dish) => dish.id)).toEqual(["salade"]);
    expect(filtered[1]?.items.map((dish) => dish.id)).toEqual(["poisson"]);
  });

  it("drops categories that become empty", () => {
    const filtered = filterCategoriesByAllergens(
      menu,
      new Set(["gluten", "peanuts", "fish"]),
    );
    expect(filtered.map((category) => category.id)).toEqual(["c1"]);
  });

  it("keeps every dish when no filter is selected", () => {
    expect(filterCategoriesByAllergens(menu, new Set())).toBe(menu);
  });

  it("ignores diet tags when filtering", () => {
    const filtered = filterCategoriesByAllergens(menu, new Set(["vegan"]));
    expect(filtered.map((category) => category.id)).toEqual(["c1", "c2"]);
  });
});
