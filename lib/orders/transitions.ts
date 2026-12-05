import { AppError } from "@/lib/errors/app-error";
import type { OrderStatus } from "@/types/app";

/**
 * Allowed status transitions:
 *   new -> preparing -> ready -> served
 *   new/preparing/ready -> cancelled (cancellation is impossible once served)
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served", "cancelled"],
  served: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) {
    throw new AppError("INVALID_STATUS_TRANSITION", {
      internalMessage: `Invalid order transition: ${from} -> ${to}`,
    });
  }
}

/** Primary next step shown on the kitchen board. */
export function nextStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case "new":
      return "preparing";
    case "preparing":
      return "ready";
    case "ready":
      return "served";
    default:
      return null;
  }
}
