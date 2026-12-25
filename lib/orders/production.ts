import type { ActiveOrderStatus, ActiveOrderView } from "@/types/app";

export interface ProductionLine {
  name: string;
  quantity: number;
  tables: number[];
}

/**
 * What the kitchen still has to cook, all tables together: "5 × Couscous"
 * instead of five tickets to add up by hand. Ticked dishes and ready orders
 * are done, so they are left out.
 */
export function productionSummary(orders: ActiveOrderView[]): ProductionLine[] {
  const lines = new Map<string, ProductionLine>();

  for (const order of orders) {
    if (order.status === "ready") continue;

    for (const item of order.items) {
      if (item.ready) continue;
      const line = lines.get(item.menuItemId) ?? { name: item.name, quantity: 0, tables: [] };
      line.quantity += item.quantity;
      if (!line.tables.includes(order.tableNumber)) line.tables.push(order.tableNumber);
      lines.set(item.menuItemId, line);
    }
  }

  return [...lines.values()]
    .map((line) => ({ ...line, tables: line.tables.sort((a, b) => a - b) }))
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name));
}

/** Kitchen columns, oldest ticket first in each. */
export function ordersByStatus(
  orders: ActiveOrderView[],
): Record<ActiveOrderStatus, ActiveOrderView[]> {
  const columns: Record<ActiveOrderStatus, ActiveOrderView[]> = {
    new: [],
    preparing: [],
    ready: [],
  };
  const sorted = [...orders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  for (const order of sorted) columns[order.status].push(order);
  return columns;
}
