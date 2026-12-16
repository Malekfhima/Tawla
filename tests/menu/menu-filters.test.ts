import { describe, expect, it } from "vitest";
import { dietOptions, filterMenuCategories } from "@/lib/menu/dietary";
import type { MenuCategoryView, MenuItemView } from "@/types/app";

function item(
  id: string,
  tags: Array<{ code: string; kind: "allergen" | "diet"; name: string }>,
  description: string | null = null,
): MenuItemView {
  return {
    id,
    categoryId: "category",
    name: id,
    description,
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
      item("brik", [{ code: "gluten", kind: "allergen", name: "Gluten" }], "Croustillante"),
      item("salade", [{ code: "vegan", kind: "diet", name: "Végan" }], "Fraîche"),
    ],
  },
  {
    id: "c2",
    name: "Plats",
    position: 1,
    items: [
      item(
        "couscous",
        [
          { code: "gluten", kind: "allergen", name: "Gluten" },
          { code: "vegan", kind: "diet", name: "Végan" },
        ],
        "Semoule fine",
      ),
      item("poisson", [{ code: "fish", kind: "allergen", name: "Poisson" }], "Grillé"),
    ],
  },
];

describe("dietOptions", () => {
  it("lists diets once and ignores allergens", () => {
    expect(dietOptions(menu)).toEqual([{ code: "vegan", name: "Végan" }]);
  });

  it("returns nothing without diet tags", () => {
    expect(dietOptions([])).toEqual([]);
  });
});

describe("filterMenuCategories", () => {
  it("returns the same reference when nothing is filtered", () => {
    expect(filterMenuCategories(menu, {})).toBe(menu);
  });

  it("hides dishes containing an excluded allergen", () => {
    const filtered = filterMenuCategories(menu, {
      excludedAllergens: new Set(["gluten"]),
    });
    expect(filtered.map((category) => category.id)).toEqual(["c1", "c2"]);
    expect(filtered[0]?.items.map((dish) => dish.id)).toEqual(["salade"]);
    expect(filtered[1]?.items.map((dish) => dish.id)).toEqual(["poisson"]);
  });

  it("keeps only dishes carrying every selected diet", () => {
    const filtered = filterMenuCategories(menu, { requiredDiets: new Set(["vegan"]) });
    expect(filtered.map((category) => category.id)).toEqual(["c1", "c2"]);
    expect(filtered.flatMap((category) => category.items.map((dish) => dish.id))).toEqual([
      "salade",
      "couscous",
    ]);
  });

  it("requires all selected diets together", () => {
    const filtered = filterMenuCategories(menu, {
      requiredDiets: new Set(["vegan", "gluten"]),
    });
    expect(filtered.flatMap((category) => category.items.map((dish) => dish.id))).toEqual([]);
  });

  it("searches the dish name case-insensitively", () => {
    const filtered = filterMenuCategories(menu, { search: "  BRIK " });
    expect(filtered.flatMap((category) => category.items.map((dish) => dish.id))).toEqual([
      "brik",
    ]);
  });

  it("searches the description too", () => {
    const filtered = filterMenuCategories(menu, { search: "semoule" });
    expect(filtered.flatMap((category) => category.items.map((dish) => dish.id))).toEqual([
      "couscous",
    ]);
  });

  it("combines allergen, diet and search filters", () => {
    const filtered = filterMenuCategories(menu, {
      excludedAllergens: new Set(["gluten"]),
      requiredDiets: new Set(["vegan"]),
      search: "salade",
    });
    expect(filtered.map((category) => category.id)).toEqual(["c1"]);
    expect(filtered[0]?.items.map((dish) => dish.id)).toEqual(["salade"]);
  });

  it("drops categories that become empty", () => {
    const filtered = filterMenuCategories(menu, { search: "introuvable" });
    expect(filtered).toEqual([]);
  });
});
