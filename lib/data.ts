import homeCategoriesRaw from "@/data/home-categories.json";
import megaMenuRaw from "@/data/mega-menu.json";
import menuFilterRaw from "@/data/menu-filter.json";
import { buildCategoryTree, buildDescendantMap } from "@/lib/category-tree";
import type {
  AttributeGroup,
  AttributeValue,
  BrandItem,
  CategoryItem,
  HomeCategoryItem,
  MegaMenuSection,
  MenuFilterData,
} from "@/types/store";

export const homeCategories = homeCategoriesRaw as HomeCategoryItem[];
export const megaMenuData = megaMenuRaw as MegaMenuSection[];
export const menuFilterData = menuFilterRaw as MenuFilterData;

export const filterCategories: CategoryItem[] = menuFilterData.categories;
export const categoryTree = buildCategoryTree(filterCategories);
export const categoryDescendantMap = buildDescendantMap(filterCategories);

export const categoryById = new Map<number, CategoryItem>(
  filterCategories.map((c) => [c.id, { ...c, name: c.name.trim() }])
);

export const filterBrands: BrandItem[] = [...menuFilterData.brands]
  .map((b) => ({ ...b, name: b.name.trim() }))
  .sort((a, b) => a.name.localeCompare(b.name, "vi"));

export const brandById = new Map<number, BrandItem>(
  filterBrands.map((b) => [b.id, b])
);

// Key attributes displayed in sidebar filter (excluding empty or internal ones)
const SIDEBAR_ATTR_IDS = new Set([4, 5, 1, 2]);

export const allAttributeGroups: AttributeGroup[] = menuFilterData.attributes.filter(
  (g) => Array.isArray(g.values) && g.values.length > 0
);

export const sidebarAttributeGroups: AttributeGroup[] = allAttributeGroups
  .filter((g) => SIDEBAR_ATTR_IDS.has(g.id))
  .sort((a, b) => {
    const order = [4, 5, 1, 2];
    return order.indexOf(a.id) - order.indexOf(b.id);
  });

export const attributeGroupById = new Map<number, AttributeGroup>(
  allAttributeGroups.map((g) => [g.id, g])
);

export const attributeValueById = new Map<
  number,
  AttributeValue & { groupName: string }
>();

for (const group of allAttributeGroups) {
  for (const val of group.values ?? []) {
    attributeValueById.set(val.id, {
      ...val,
      groupName: group.name,
    });
  }
}

export function getAttributeValueLabel(val: AttributeValue): string {
  if (val.name && val.name.trim()) return val.name.trim();
  return val.value;
}
