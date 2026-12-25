import { describe, expect, it } from "vitest";
import { remainingMinutes } from "@/lib/orders/eta";

const T0 = 1_800_000_000_000;
const min = (n: number) => T0 + n * 60_000;

describe("remainingMinutes", () => {
  it("counts down from the estimate", () => {
    expect(remainingMinutes("new", 12, T0, T0)).toBe(12);
    expect(remainingMinutes("preparing", 12, T0, min(5))).toBe(7);
    expect(remainingMinutes("preparing", 12, T0, min(11.5))).toBe(1);
  });

  it("never goes negative once the estimate is used up", () => {
    expect(remainingMinutes("preparing", 12, T0, min(30))).toBe(0);
  });

  it("has nothing to announce once the order is ready, served or cancelled", () => {
    for (const status of ["ready", "served", "cancelled"] as const) {
      expect(remainingMinutes(status, 12, T0, T0)).toBeNull();
    }
  });

  it("falls back to the raw estimate when the send time is unknown", () => {
    expect(remainingMinutes("new", 12, null, min(5))).toBe(12);
  });

  it("ignores a phone clock that went backwards", () => {
    expect(remainingMinutes("new", 12, T0, min(-10))).toBe(12);
  });
});
