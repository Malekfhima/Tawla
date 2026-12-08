"use server";

import { revalidatePath } from "next/cache";
import { requireAdminClient } from "@/lib/services/admin-guard";
import { updateRestaurantSettings } from "@/lib/services/settings";
import {
  deleteLoyaltyData,
  exportLoyaltyData,
} from "@/lib/services/loyalty";
import { createServiceClient, isServiceClientConfigured } from "@/lib/supabase/service";
import { loyaltyAdminSchema, loyaltySettingsSchema } from "@/lib/validators/loyalty";
import { AppError } from "@/lib/errors/app-error";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";

export async function updateSettingsAction(input: {
  loyaltyRewardThreshold: number;
  retentionDays: number;
  waitWarnMinutes: number;
  waitLateMinutes: number;
}): Promise<ActionResult> {
  const parsed = loyaltySettingsSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "admin.updateSettingsAction",
    );
  }

  try {
    const { supabase } = await requireAdminClient();
    await updateRestaurantSettings(supabase, parsed.data);
    revalidatePath("/admin/reglages");
    revalidatePath("/confidentialite");
    revalidatePath("/t");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.updateSettingsAction");
  }
}

/** Right of access: returns the JSON payload for the admin to hand over. */
export async function exportLoyaltyAction(input: {
  phone: string;
}): Promise<ActionResult<{ json: string }>> {
  const parsed = loyaltyAdminSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(new AppError("INVALID_PHONE"), "admin.exportLoyaltyAction");
  }

  try {
    const { supabase } = await requireAdminClient();
    const data = await exportLoyaltyData(supabase, parsed.data.phone);
    return actionOk({ json: JSON.stringify(data, null, 2) });
  } catch (error) {
    return actionError(error, "admin.exportLoyaltyAction");
  }
}

/** Right to erasure for a loyalty number. */
export async function deleteLoyaltyAction(input: {
  phone: string;
}): Promise<ActionResult<{ deleted: boolean }>> {
  const parsed = loyaltyAdminSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(new AppError("INVALID_PHONE"), "admin.deleteLoyaltyAction");
  }

  try {
    const { supabase } = await requireAdminClient();
    const deleted = await deleteLoyaltyData(supabase, parsed.data.phone);
    return actionOk({ deleted });
  } catch (error) {
    return actionError(error, "admin.deleteLoyaltyAction");
  }
}

/**
 * Manual retention run. Uses the server key because the function is not
 * executable by browser sessions; the nightly pg_cron job calls it on its own.
 */
export async function purgeDataAction(): Promise<ActionResult<{ summary: string }>> {
  try {
    await requireAdminClient();

    if (!isServiceClientConfigured()) {
      throw new AppError("SERVICE_KEY_MISSING");
    }

    const service = createServiceClient();
    const { data, error } = await service.rpc("purge_stale_data");

    if (error) {
      throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
    }

    return actionOk({ summary: JSON.stringify(data) });
  } catch (error) {
    return actionError(error, "admin.purgeDataAction");
  }
}
