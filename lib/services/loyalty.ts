import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { LoyaltyEarnResult } from "@/types/app";
import { getLoyaltyPepper } from "@/lib/env";
import { hashPhoneInput } from "@/lib/loyalty/phone";
import { AppError } from "@/lib/errors/app-error";
import { mapOrderActionError } from "@/lib/errors/map-supabase";
import { logServerWarning } from "@/lib/logger";

export interface LoyaltyExportTransaction {
  kind: "earn" | "redeem" | "adjust";
  delta: number;
  createdAt: string;
}

export interface LoyaltyExportView {
  firstName: string;
  stamps: number;
  rewardsAvailable: number;
  createdAt: string;
  lastActivityAt: string;
  transactions: LoyaltyExportTransaction[];
}

export interface EarnLoyaltyInput {
  token: string;
  orderId: string;
  phone: string;
  firstName: string;
}

function pepperOrNull(scope: string): string | null {
  const pepper = getLoyaltyPepper();
  if (!pepper) {
    logServerWarning(
      scope,
      "LOYALTY_HASH_PEPPER is not configured: loyalty is disabled",
    );
    return null;
  }
  return pepper;
}

function requireHash(phone: string, pepper: string, scope: string): string {
  const hash = hashPhoneInput(phone, pepper);
  if (!hash) {
    throw new AppError("INVALID_PHONE", { internalMessage: `${scope}: unusable phone input` });
  }
  return hash;
}

/**
 * Credits one stamp to the order's hashed phone. Best effort by design: the
 * order is already saved, so a loyalty failure must never lose it.
 */
export async function earnLoyalty(
  supabase: SupabaseClient<Database>,
  input: EarnLoyaltyInput,
): Promise<LoyaltyEarnResult | null> {
  const pepper = pepperOrNull("loyalty.earn");
  if (!pepper) return null;

  const phoneHash = requireHash(input.phone, pepper, "loyalty.earn");

  const { data, error } = await supabase.rpc("loyalty_earn", {
    p_token: input.token,
    p_order_id: input.orderId,
    p_phone_hash: phoneHash,
    p_first_name: input.firstName,
  });

  if (error) {
    throw mapOrderActionError("loyalty.earn", error.message);
  }

  const payload = (typeof data === "object" && data !== null ? data : {}) as Record<
    string,
    unknown
  >;

  return {
    stamps: typeof payload.stamps === "number" ? payload.stamps : 0,
    threshold: typeof payload.threshold === "number" ? payload.threshold : 10,
    rewardsAvailable:
      typeof payload.rewardsAvailable === "number" ? payload.rewardsAvailable : 0,
  };
}

/** Staff redemption: one free item. */
export async function redeemLoyaltyReward(
  supabase: SupabaseClient<Database>,
  phone: string,
): Promise<{ rewardsAvailable: number }> {
  const pepper = pepperOrNull("loyalty.redeem");
  if (!pepper) throw new AppError("LOYALTY_UNAVAILABLE");

  const { data, error } = await supabase.rpc("loyalty_redeem", {
    p_phone_hash: requireHash(phone, pepper, "loyalty.redeem"),
  });

  if (error) {
    throw mapOrderActionError("loyalty.redeem", error.message);
  }

  const payload = (typeof data === "object" && data !== null ? data : {}) as Record<
    string,
    unknown
  >;

  return {
    rewardsAvailable:
      typeof payload.rewardsAvailable === "number" ? payload.rewardsAvailable : 0,
  };
}

/** Data export for a loyalty number (staff request). */
export async function exportLoyaltyData(
  supabase: SupabaseClient<Database>,
  phone: string,
): Promise<LoyaltyExportView> {
  const pepper = pepperOrNull("loyalty.export");
  if (!pepper) throw new AppError("LOYALTY_UNAVAILABLE");

  const { data, error } = await supabase.rpc("loyalty_export", {
    p_phone_hash: requireHash(phone, pepper, "loyalty.export"),
  });

  if (error) {
    throw mapOrderActionError("loyalty.export", error.message);
  }

  const payload = (typeof data === "object" && data !== null ? data : {}) as Record<
    string,
    unknown
  >;

  const transactions = Array.isArray(payload.transactions)
    ? payload.transactions.flatMap((entry) => {
        if (typeof entry !== "object" || entry === null) return [];
        const row = entry as Record<string, unknown>;
        if (typeof row.kind !== "string" || typeof row.delta !== "number") return [];
        if (row.kind !== "earn" && row.kind !== "redeem" && row.kind !== "adjust") return [];
        return [
          {
            kind: row.kind,
            delta: row.delta,
            createdAt: typeof row.createdAt === "string" ? row.createdAt : "",
          } satisfies LoyaltyExportTransaction,
        ];
      })
    : [];

  return {
    firstName: typeof payload.firstName === "string" ? payload.firstName : "",
    stamps: typeof payload.stamps === "number" ? payload.stamps : 0,
    rewardsAvailable:
      typeof payload.rewardsAvailable === "number" ? payload.rewardsAvailable : 0,
    createdAt: typeof payload.createdAt === "string" ? payload.createdAt : "",
    lastActivityAt: typeof payload.lastActivityAt === "string" ? payload.lastActivityAt : "",
    transactions,
  };
}

/** Right to erasure: removes the account and its transactions. */
export async function deleteLoyaltyData(
  supabase: SupabaseClient<Database>,
  phone: string,
): Promise<boolean> {
  const pepper = pepperOrNull("loyalty.delete");
  if (!pepper) throw new AppError("LOYALTY_UNAVAILABLE");

  const { data, error } = await supabase.rpc("loyalty_delete", {
    p_phone_hash: requireHash(phone, pepper, "loyalty.delete"),
  });

  if (error) {
    throw mapOrderActionError("loyalty.delete", error.message);
  }

  return data === true;
}
