import type { OrderStatus, StaffRole } from "@/types/app";

/** The two operational spaces. Administration lives under /admin. */
export type StaffSpace = "kitchen" | "service";

export const SPACE_LABEL: Record<StaffSpace, string> = {
  kitchen: "Cuisine",
  service: "Service",
};

/** Landing page for each role, used after login and in the proxy. */
export function staffHomePath(role: StaffRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "kitchen":
      return "/staff/cuisine";
    case "waiter":
      return "/staff/serveur";
  }
}

export function canAccessSpace(role: StaffRole, space: StaffSpace): boolean {
  switch (space) {
    case "kitchen":
      return role === "kitchen" || role === "admin";
    case "service":
      return role === "waiter" || role === "admin";
  }
}

/**
 * Only relative, same-origin targets are considered, and each role is confined
 * to its own area so a login link cannot bounce a waiter into the admin panel.
 */
export function canAccessPath(role: StaffRole, path: string): boolean {
  const clean = path.split("?")[0] ?? path;

  if (clean.startsWith("/admin")) return role === "admin";
  if (clean.startsWith("/staff/cuisine")) return canAccessSpace(role, "kitchen");
  if (clean.startsWith("/staff/serveur")) return canAccessSpace(role, "service");

  return true;
}

/**
 * Order statuses a role is allowed to set.
 *  - kitchen: starts preparing and marks ready, never serves or cancels;
 *  - waiter: serves and cancels, never touches kitchen preparation;
 *  - admin: everything.
 */
export function allowedTargetStatuses(role: StaffRole): readonly OrderStatus[] {
  switch (role) {
    case "kitchen":
      return ["preparing", "ready"];
    case "waiter":
      return ["served", "cancelled"];
    case "admin":
      return ["preparing", "ready", "served", "cancelled"];
  }
}

export function canSetOrderStatus(role: StaffRole, status: OrderStatus): boolean {
  return allowedTargetStatuses(role).includes(status);
}

/** Per-dish "ready" ticks belong to the kitchen. */
export function canMarkItemsReady(role: StaffRole): boolean {
  return role === "kitchen" || role === "admin";
}

/** Table calls (waiter, bill, water) are answered by the floor staff. */
export function canHandleServiceRequests(role: StaffRole): boolean {
  return role === "waiter" || role === "admin";
}

/** Cash/card collection, table closing and loyalty redemption: floor staff. */
export function canHandlePayments(role: StaffRole): boolean {
  return role === "waiter" || role === "admin";
}
