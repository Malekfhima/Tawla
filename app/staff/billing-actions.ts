"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/auth/session";
import {
  closeSessionSchema,
  recordPaymentSchema,
  splitSchema,
} from "@/lib/validators/billing";
import { loyaltyAdminSchema } from "@/lib/validators/loyalty";
import {
  closeTableSession,
  getStaffSplit,
  recordPayment,
} from "@/lib/services/billing";
import { redeemLoyaltyReward } from "@/lib/services/loyalty";
import { canHandlePayments } from "@/lib/auth/permissions";
import { AppError } from "@/lib/errors/app-error";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import type { BillSplitView } from "@/types/app";

async function requireServiceSession() {
  const { user, role } = await getStaffSession();
  if (!user) throw new AppError("UNAUTHORIZED");
  if (!role) throw new AppError("FORBIDDEN");
  if (!canHandlePayments(role)) throw new AppError("FORBIDDEN");
  return { user, role };
}

function revalidateBilling(): void {
  revalidatePath("/staff/serveur");
  revalidatePath("/staff/serveur/addition");
}

export async function recordPaymentAction(input: {
  sessionId: string;
  method: string;
  amount: number;
  tip?: number;
  orderId?: string;
}): Promise<ActionResult> {
  const parsed = recordPaymentSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_AMOUNT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.recordPaymentAction",
    );
  }

  try {
    await requireServiceSession();
    const supabase = await createClient();
    await recordPayment(supabase, parsed.data);
    revalidateBilling();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.recordPaymentAction");
  }
}

export async function closeSessionAction(input: {
  sessionId: string;
}): Promise<ActionResult> {
  const parsed = closeSessionSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(new AppError("INVALID_INPUT"), "staff.closeSessionAction");
  }

  try {
    await requireServiceSession();
    const supabase = await createClient();
    await closeTableSession(supabase, parsed.data.sessionId);
    revalidateBilling();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.closeSessionAction");
  }
}

export async function fetchSplitAction(input: {
  sessionId: string;
  mode: string;
  parts?: number;
}): Promise<ActionResult<BillSplitView>> {
  const parsed = splitSchema.safeParse({
    mode: input.mode,
    parts: input.parts,
  });

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_SPLIT_MODE", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.fetchSplitAction",
    );
  }

  try {
    await requireServiceSession();
    const supabase = await createClient();
    const split = await getStaffSplit(
      supabase,
      input.sessionId,
      parsed.data.mode,
      parsed.data.parts,
    );
    return actionOk(split);
  } catch (error) {
    return actionError(error, "staff.fetchSplitAction");
  }
}

/** Staff validated the free item; the account loses one reward. */
export async function redeemRewardAction(input: {
  phone: string;
}): Promise<ActionResult<{ rewardsAvailable: number }>> {
  const parsed = loyaltyAdminSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_PHONE", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.redeemRewardAction",
    );
  }

  try {
    await requireServiceSession();
    const supabase = await createClient();
    return actionOk(await redeemLoyaltyReward(supabase, parsed.data.phone));
  } catch (error) {
    return actionError(error, "staff.redeemRewardAction");
  }
}
