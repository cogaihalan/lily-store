export interface CategoryItem {
  id: number;
  code: string;
  name: string;
  parentId?: number;
  path: string;
  logoUrl?: string;
  description?: string;
  order?: number;
  link?: string;
}

export interface CategoryTreeNode extends CategoryItem {
  children: CategoryTreeNode[];
  depth: number;
}

export interface BrandItem {
  id: number;
  name: string;
  description?: string;
  logo?: string;
  isEnabled?: boolean;
  link?: string;
}

export interface AttributeValue {
  id: number;
  attributeId: number;
  type: string;
  value: string;
  name?: string;
  imageUrl?: string;
  attributeValueOrder?: number;
}

export interface AttributeGroup {
  id: number;
  code: string;
  name: string;
  valueType: string;
  displayType: string;
  isSystem?: boolean;
  values?: AttributeValue[];
  isEnabled?: boolean;
}

export interface PriceRange {
  priceFrom?: number;
  priceTo?: number;
}

export interface MenuFilterData {
  categories: CategoryItem[];
  brands: BrandItem[];
  attributes: AttributeGroup[];
  prices: PriceRange[];
}

export interface MegaMenuSection {
  text: string;
  link: string;
  categoryItems?: CategoryItem[];
  brandItems?: BrandItem[];
}

export interface HomeCategoryItem {
  id: number;
  name: string;
  caption: string;
  imageUrl: string;
  type: "icon1" | "icon2" | string;
  url: string;
  beginAt?: string;
  endAt?: string;
}

export interface Product {
  id: number;
  productCode: string;
  attributeSets: number[];
  name: string;
  categoryId: number;
  categoryIds: number[];
  brandId?: number;
  madeIn?: string;
  salePrice?: number;
  canBeRented?: boolean;
  allowToPurchasing?: boolean;
  originalPrice?: number;
  rentalPrice: number;
  originalRentalPrice?: number;
  depositPrice?: number;
  primaryImageUrl: string;
  imageUrls?: string[];
  isComing?: boolean;
  isHot?: boolean;
  moreInfo?: string;
  moreInfoOutside?: string;
  description?: string;
}

export interface ProductsDataFile {
  total: number;
  items: Product[];
}

export type SortOption = "newest" | "bestseller" | "price-asc" | "price-desc";

export interface PLPFilterState {
  categories: number[];
  brands: number[];
  /** Map of attributeGroupId -> selected attributeValueIds */
  attrs: Record<number, number[]>;
  sort: SortOption;
  page: number;
  q: string;
}

export interface PaginatedProductsResult {
  items: Product[];
  total: number;
  totalPages: number;
  currentPage: number;
}

export type CartMode = "rent" | "buy";

export interface CartItem {
  key: string; // `${productId}-${mode}`
  productId: number;
  productCode: string;
  name: string;
  imageUrl: string;
  mode: CartMode;
  unitPrice: number;
  quantity: number;
}

export interface LiquidationSubmission {
  id: string;
  brand: string;
  liquidationPrice: number;
  originalPrice: number;
  condition: string;
  imagePreviews: string[];
  createdAt: string;
}
