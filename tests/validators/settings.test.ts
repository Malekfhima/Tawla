import { describe, expect, it } from "vitest";
import { loyaltySettingsSchema } from "@/lib/validators/loyalty";

const base = {
  loyaltyRewardThreshold: 8,
  retentionDays: 90,
};

describe("loyaltySettingsSchema waiting thresholds", () => {
  it("defaults to 8 / 15 minutes", () => {
    const parsed = loyaltySettingsSchema.parse(base);
    expect(parsed.waitWarnMinutes).toBe(8);
    expect(parsed.waitLateMinutes).toBe(15);
  });

  it("accepts custom ordered thresholds", () => {
    const parsed = loyaltySettingsSchema.parse({
      ...base,
      waitWarnMinutes: 5,
      waitLateMinutes: 12,
    });
    expect(parsed.waitWarnMinutes).toBe(5);
    expect(parsed.waitLateMinutes).toBe(12);
  });

  it("rejects a red threshold below the orange one", () => {
    expect(
      loyaltySettingsSchema.safeParse({ ...base, waitWarnMinutes: 10, waitLateMinutes: 6 })
        .success,
    ).toBe(false);
  });

  it("rejects out-of-range thresholds", () => {
    expect(loyaltySettingsSchema.safeParse({ ...base, waitWarnMinutes: 0 }).success).toBe(false);
    expect(loyaltySettingsSchema.safeParse({ ...base, waitLateMinutes: 241 }).success).toBe(false);
  });

  it("rejects unknown keys", () => {
    expect(
      loyaltySettingsSchema.safeParse({ ...base, waitWarnMinutes: 5, hidden: true }).success,
    ).toBe(false);
  });
});
