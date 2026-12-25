import type { OrderStatus } from "@/types/app";

/**
 * Minutes left before the order should be ready. The server gives the average
 * preparation time; the guest needs what remains of it.
 *  - null: nothing to wait for (ready, served, cancelled);
 *  - 0: the estimate is used up, say "any moment now" rather than a false number.
 */
export function remainingMinutes(
  status: OrderStatus,
  estimateMinutes: number,
  placedAt: number | null,
  now: number,
): number | null {
  if (status !== "new" && status !== "preparing") return null;
  if (placedAt === null) return Math.max(0, estimateMinutes);

  const elapsed = Math.max(0, (now - placedAt) / 60_000);
  return Math.max(0, Math.ceil(estimateMinutes - elapsed));
}
