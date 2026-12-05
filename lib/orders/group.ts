import type { ActiveOrderView } from "@/types/app";

export interface TableOrderGroup {
  tableId: string;
  tableNumber: number;
  orders: ActiveOrderView[];
  total: number;
  oldestWaitingMinutes: number;
}

/** Groups active orders by table for the kitchen / waiter board. */
export function groupOrdersByTable(orders: ActiveOrderView[]): TableOrderGroup[] {
  const groups = new Map<string, TableOrderGroup>();

  for (const order of orders) {
    const existing = groups.get(order.tableId);

    if (existing) {
      existing.orders.push(order);
      existing.total += order.total;
      existing.oldestWaitingMinutes = Math.max(
        existing.oldestWaitingMinutes,
        order.waitingMinutes,
      );
      continue;
    }

    groups.set(order.tableId, {
      tableId: order.tableId,
      tableNumber: order.tableNumber,
      orders: [order],
      total: order.total,
      oldestWaitingMinutes: order.waitingMinutes,
    });
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      orders: [...group.orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }))
    .sort((a, b) => a.tableNumber - b.tableNumber);
}

export function formatMoney(amount: number, currency = "TND"): string {
  return `${amount.toFixed(2)} ${currency}`;
}
