import { describe, expect, it } from "vitest";
import {
  canTransition,
  assertTransition,
  nextStatus,
} from "@/lib/orders/transitions";
import type { OrderStatus } from "@/types/app";

const ALL: OrderStatus[] = ["new", "preparing", "ready", "served", "cancelled"];

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served", "cancelled"],
  served: [],
  cancelled: [],
};

describe("order status transitions", () => {
  for (const from of ALL) {
    for (const to of ALL) {
      const allowed = ALLOWED[from].includes(to);

      it(`${from} -> ${to} is ${allowed ? "allowed" : "rejected"}`, () => {
        expect(canTransition(from, to)).toBe(allowed);

        if (allowed) {
          expect(() => assertTransition(from, to)).not.toThrow();
        } else {
          expect(() => assertTransition(from, to)).toThrow(
            expect.objectContaining({ code: "INVALID_STATUS_TRANSITION", status: 409 }),
          );
        }
      });
    }
  }

  it("cannot cancel a served order", () => {
    expect(canTransition("served", "cancelled")).toBe(false);
  });

  it("cannot resurrect a cancelled order", () => {
    expect(canTransition("cancelled", "new")).toBe(false);
    expect(canTransition("cancelled", "preparing")).toBe(false);
  });

  it("exposes the primary next step", () => {
    expect(nextStatus("new")).toBe("preparing");
    expect(nextStatus("preparing")).toBe("ready");
    expect(nextStatus("ready")).toBe("served");
    expect(nextStatus("served")).toBeNull();
    expect(nextStatus("cancelled")).toBeNull();
  });
});
