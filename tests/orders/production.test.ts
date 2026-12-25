import { describe, expect, it } from "vitest";
import { ordersByStatus, productionSummary } from "@/lib/orders/production";
import type { ActiveOrderStatus, ActiveOrderView } from "@/types/app";

function order(
  id: string,
  tableNumber: number,
  status: ActiveOrderStatus,
  createdAt: string,
  items: Array<[menuItemId: string, quantity: number, ready?: boolean]>,
): ActiveOrderView {
  return {
    id,
    code: null,
    tableId: `t${tableNumber}`,
    tableNumber,
    personName: "Amira",
    createdBy: null,
    status,
    total: 0,
    note: null,
    createdAt,
    readyAt: null,
    waitingMinutes: 0,
    items: items.map(([menuItemId, quantity, ready = false], index) => ({
      id: `${id}-${index}`,
      menuItemId,
      name: menuItemId,
      unitPrice: 1,
      quantity,
      ready,
    })),
  };
}

const ORDERS = [
  order("b", 7, "new", "2026-12-25T12:05:00Z", [["couscous", 2], ["brik", 1]]),
  order("a", 3, "new", "2026-12-25T12:01:00Z", [["couscous", 1]]),
  order("c", 3, "preparing", "2026-12-25T12:00:00Z", [["couscous", 2], ["brik", 4, true]]),
  order("d", 9, "ready", "2026-12-25T11:50:00Z", [["couscous", 5]]),
];

describe("productionSummary", () => {
  it("adds up what is left to cook across tables, largest first", () => {
    expect(productionSummary(ORDERS)).toEqual([
      { name: "couscous", quantity: 5, tables: [3, 7] },
      { name: "brik", quantity: 1, tables: [7] },
    ]);
  });

  it("is empty when everything is ticked or ready", () => {
    expect(productionSummary([ORDERS[3]!])).toEqual([]);
  });
});

describe("ordersByStatus", () => {
  it("fills one column per status, oldest first", () => {
    const columns = ordersByStatus(ORDERS);
    expect(columns.new.map((o) => o.id)).toEqual(["a", "b"]);
    expect(columns.preparing.map((o) => o.id)).toEqual(["c"]);
    expect(columns.ready.map((o) => o.id)).toEqual(["d"]);
  });
});
