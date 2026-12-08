import type { ZodError } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createOrder } from "@/lib/services/orders";
import { createOrderSchema } from "@/lib/validators/order";
import { earnLoyalty } from "@/lib/services/loyalty";
import type { LoyaltyEarnResult } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { logServerWarning } from "@/lib/logger";

export const dynamic = "force-dynamic";

function errorCodeForValidation(error: ZodError): "INVALID_QUANTITY" | "INVALID_NAME" | "INVALID_ITEMS" | "INVALID_INPUT" {
  const path = error.issues[0]?.path.join(".") ?? "";

  if (path.includes("quantity")) return "INVALID_QUANTITY";
  if (path.includes("person")) return "INVALID_NAME";
  if (path === "items" || path.startsWith("items.")) return "INVALID_ITEMS";
  return "INVALID_INPUT";
}

export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(errorCodeForValidation(parsed.error), {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    const orderId = await createOrder(supabase, parsed.data);

    // Loyalty is best effort: the order is already saved, so a failure here
    // must never turn a successful order into an error for the guest.
    let loyalty: LoyaltyEarnResult | null = null;
    if (parsed.data.loyalty) {
      try {
        loyalty = await earnLoyalty(supabase, {
          token: parsed.data.token,
          orderId,
          phone: parsed.data.loyalty.phone,
          firstName: parsed.data.person,
        });
      } catch (loyaltyError) {
        logServerWarning("api.orders.loyalty", "Loyalty credit failed after order", {
          message: loyaltyError instanceof Error ? loyaltyError.message : String(loyaltyError),
        });
      }
    }

    return jsonOk({ orderId, status: "new", loyalty }, 201);
  } catch (error) {
    return jsonError(error, language, "api.orders.POST");
  }
}
