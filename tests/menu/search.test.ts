import { describe, expect, it } from "vitest";
import { filterMenuCategories, normalizeSearch } from "@/lib/menu/dietary";
import type { MenuCategoryView, MenuItemView } from "@/types/app";

function dish(name: string, description: string | null = null): MenuItemView {
  return {
    id: name,
    categoryId: "c",
    name,
    description,
    price: 1,
    imageUrl: null,
    imageVariants: null,
    imageBlur: null,
    dietaryTags: [],
    available: true,
    position: 0,
  };
}

const MENU: MenuCategoryView[] = [
  {
    id: "c",
    name: "Carte",
    position: 0,
    items: [
      dish("Café crème"),
      dish("Brik à l'œuf", "Thon, câpres et persil"),
      dish("Salade méchouia", "Piments grillés, thon"),
      dish("قهوة"),
      dish("بريك أصلي"),
    ],
  },
];

const find = (search: string) =>
  filterMenuCategories(MENU, { search }).flatMap((c) => c.items.map((i) => i.name));

describe("menu search", () => {
  it("ignores accents and ligatures", () => {
    expect(find("cafe")).toEqual(["Café crème"]);
    expect(find("OEUF")).toEqual(["Brik à l'œuf"]);
    expect(find("mechouia")).toEqual(["Salade méchouia"]);
  });

  it("matches words in any order, across name and description", () => {
    expect(find("thon brik")).toEqual(["Brik à l'œuf"]);
    expect(find("thon")).toHaveLength(2);
  });

  it("treats interchangeable Arabic letters as equal", () => {
    expect(find("قهوه")).toEqual(["قهوة"]);
    expect(find("اصلي")).toEqual(["بريك أصلي"]);
  });

  it("keeps the whole menu for a blank search", () => {
    expect(normalizeSearch("  ")).toBe("");
    expect(find("   ")).toHaveLength(5);
  });
});
