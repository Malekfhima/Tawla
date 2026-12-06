import type { Database } from "@/types/database";

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export const ORDER_STATUSES = ["new", "preparing", "ready", "served", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_ORDER_STATUSES = ["new", "preparing", "ready"] as const;
export type ActiveOrderStatus = (typeof ACTIVE_ORDER_STATUSES)[number];

export const STAFF_ROLES = ["admin", "kitchen", "waiter"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const LANGUAGES = ["fr", "ar", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function isStaffRole(value: string): value is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(value);
}

export function isActiveOrderStatus(value: string): value is ActiveOrderStatus {
  return (ACTIVE_ORDER_STATUSES as readonly string[]).includes(value);
}

export interface MenuImageVariants {
  thumb: string;
  card: string;
  full: string;
}

export interface MenuItemView {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  imageVariants: MenuImageVariants | null;
  imageBlur: string | null;
  available: boolean;
  position: number;
}

export interface MenuCategoryView {
  id: string;
  name: string;
  position: number;
  items: MenuItemView[];
}

export interface MenuView {
  restaurant: {
    id: string;
    name: string;
    currency: string;
  };
  table: {
    id: string;
    number: number;
  };
  language: Language;
  categories: MenuCategoryView[];
}

export const SERVICE_REQUEST_TYPES = ["waiter", "bill", "water", "other"] as const;
export type ServiceRequestType = (typeof SERVICE_REQUEST_TYPES)[number];

export function isServiceRequestType(value: string): value is ServiceRequestType {
  return (SERVICE_REQUEST_TYPES as readonly string[]).includes(value);
}

export const PAYMENT_METHODS = ["cash", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

export interface ServiceRequestView {
  id: string;
  tableId: string;
  tableNumber: number;
  type: ServiceRequestType;
  paymentMethod: PaymentMethod | null;
  createdAt: string;
}

export interface TableOrderItemView {
  name: string;
  quantity: number;
  ready: boolean;
  shared: boolean;
}

export interface TableOrderView {
  id: string;
  code: string | null;
  personName: string;
  status: ActiveOrderStatus;
  total: number;
  createdAt: string;
  items: TableOrderItemView[];
}

export interface TableOrdersView {
  tableNumber: number;
  orders: TableOrderView[];
  total: number;
}

export interface OrderLineView {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  ready: boolean;
}

export interface TrackingItemView {
  id: string;
  name: string;
  quantity: number;
  ready: boolean;
  shared: boolean;
}

export interface OrderTrackingView {
  code: string | null;
  status: OrderStatus;
  personName: string;
  total: number;
  etaMinutes: number;
  items: TrackingItemView[];
}

export interface ActiveOrderView {
  id: string;
  code: string | null;
  tableId: string;
  tableNumber: number;
  personName: string;
  createdBy: string | null;
  status: ActiveOrderStatus;
  total: number;
  note: string | null;
  createdAt: string;
  readyAt: string | null;
  items: OrderLineView[];
  waitingMinutes: number;
}

export interface TableWithStats {
  id: string;
  number: number;
  token: string;
  qrPath: string;
}

export interface DailyStats {
  dayLabel: string;
  salesTotal: number;
  orderCount: number;
  topDishes: Array<{ name: string; quantity: number }>;
  averagePreparationMinutes: number | null;
  currency: string;
}
