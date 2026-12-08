import { describe, expect, it } from "vitest";
import {
  parseRestaurantSettings,
  type RestaurantSettingsRow,
} from "@/lib/services/settings";

describe("parseRestaurantSettings", () => {
  it("keeps the stored values", () => {
    const row = parseRestaurantSettings({
      id: "r1",
      loyalty_reward_threshold: 6,
      retention_days: 30,
      wait_warn_minutes: 5,
      wait_late_minutes: 12,
    });

    expect(row).toEqual<RestaurantSettingsRow>({
      id: "r1",
      loyaltyRewardThreshold: 6,
      retentionDays: 30,
      waitWarnMinutes: 5,
      waitLateMinutes: 12,
    });
  });

  it("falls back to defaults when Phase D columns are missing", () => {
    const row = parseRestaurantSettings({
      id: "r1",
      loyalty_reward_threshold: 8,
      retention_days: 90,
    });

    expect(row.waitWarnMinutes).toBe(8);
    expect(row.waitLateMinutes).toBe(15);
  });

  it("tolerates null columns", () => {
    const row = parseRestaurantSettings({
      id: "r1",
      loyalty_reward_threshold: null,
      retention_days: null,
      wait_warn_minutes: null,
      wait_late_minutes: null,
    });

    expect(row).toMatchObject({
      loyaltyRewardThreshold: 8,
      retentionDays: 90,
      waitWarnMinutes: 8,
      waitLateMinutes: 15,
    });
  });
});
