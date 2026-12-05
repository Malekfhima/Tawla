export type Language = 'fr' | 'ar' | 'en';

export type Workspace = 'client' | 'kitchen' | 'admin';

export type ClientScreen =
  | 'welcome'
  | 'menu'
  | 'detail'
  | 'cart'
  | 'tracking'
  | 'table'
  | 'specials'
  | 'flow';

export type AdminTab = 'dashboard' | 'menu' | 'qr';
export type KitchenView = 'board' | 'history';

export type DishCategory = 'entrees' | 'plats' | 'cafes' | 'desserts';
export type DishAvailability = 'available' | 'out_of_stock' | 'hidden';
export type SpiceLevel = 'doux' | 'moyen' | 'fort';
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'served';

export interface LocalizedText {
  fr: string;
  ar: string;
  en: string;
}

export interface DishSupplement {
  id: string;
  name: LocalizedText;
  price: number; // in DT (e.g., 2.5)
}

export interface Dish {
  id: string;
  category: DishCategory;
  name: LocalizedText;
  description: LocalizedText;
  price: number; // in DT (e.g., 6.5)
  image: string;
  badge?: 'popular' | 'gluten_free' | 'spicy' | 'vegetarian';
  allergens?: LocalizedText;
  hasSpiceOption?: boolean;
  supplements?: DishSupplement[];
  availability: DishAvailability;
  orderCount: number;
}

export interface CartItem {
  cartItemId: string;
  dishId: string;
  quantity: number;
  spiceLevel?: SpiceLevel;
  supplementIds: string[];
  note?: string;
}

export interface OrderItemSnapshot {
  dishId: string;
  name: LocalizedText;
  quantity: number;
  unitPrice: number;
  spiceLevel?: SpiceLevel;
  supplementsText?: LocalizedText;
  note?: string;
}

export interface Order {
  id: string; // e.g., "#T4-08"
  tableNumber: number;
  guestName: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  generalNote?: string;
  total: number;
  createdAt: number; // timestamp ms
  receivedTimeLabel: string; // e.g., "19:42"
  readyTimeLabel?: string;
  servedTimeLabel?: string;
  durationMinutes?: number;
}

export interface TableInfo {
  number: number;
  zone: 'Terrasse' | 'Salle intérieure' | 'Mezzanine';
}

export interface WaiterCall {
  id: string;
  tableNumber: number;
  guestName: string;
  createdAt: number;
  resolved: boolean;
}
