import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { RestaurantSettings } from "@/types/app";
import type { LoyaltySettingsInput } from "@/lib/validators/loyalty";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export interface RestaurantSettingsRow extends RestaurantSettings {
  id: string;
}

type RestaurantSettingsRowRaw = {
  id: string;
  loyalty_reward_threshold?: number | null;
  retention_days?: number | null;
  wait_warn_minutes?: number | null;
  wait_late_minutes?: number | null;
};

/**
 * Defaults keep the admin page usable while a migration is still pending
 * (e.g. before `wait_warn_minutes` exists in the database).
 */
export function parseRestaurantSettings(
  data: RestaurantSettingsRowRaw,
): RestaurantSettingsRow {
  return {
    id: data.id,
    loyaltyRewardThreshold: data.loyalty_reward_threshold ?? 8,
    retentionDays: data.retention_days ?? 90,
    waitWarnMinutes: data.wait_warn_minutes ?? 8,
    waitLateMinutes: data.wait_late_minutes ?? 15,
  };
}

/** Restaurant-wide knobs (loyalty threshold, retention). Admin editable. */
export async function getRestaurantSettings(
  supabase: SupabaseClient<Database>,
): Promise<RestaurantSettingsRow> {
  // `select *` tolerates a pending migration: unknown columns are simply absent.
  const { data, error } = await supabase
    .from("restaurants")
    .select("*")
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    logServerError("settings.get", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!data) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: "No restaurant row: run the baseline migration",
    });
  }

  return parseRestaurantSettings(data);
}

export async function updateRestaurantSettings(
  supabase: SupabaseClient<Database>,
  settings: LoyaltySettingsInput,
): Promise<void> {
  const current = await getRestaurantSettings(supabase);

  const { error } = await supabase
    .from("restaurants")
    .update({
      loyalty_reward_threshold: settings.loyaltyRewardThreshold,
      retention_days: settings.retentionDays,
      wait_warn_minutes: settings.waitWarnMinutes,
      wait_late_minutes: settings.waitLateMinutes,
    })
    .eq("id", current.id);

  if (error) {
    logServerError("settings.update", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }
}
