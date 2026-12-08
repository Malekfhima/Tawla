import { createClient } from "@/lib/supabase/server";
import { getCustomerBill } from "@/lib/services/billing";
import { customerBillSchema } from "@/lib/validators/billing";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ limit: 40, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Guest bill for the token's table: totals, per-person lines, payments.
 * No table id is accepted, so a QR code cannot read another table's bill.
 */
export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        internalMessage: "Bill rate limit exceeded",
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = customerBillSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("INVALID_TABLE", { internalMessage: "Invalid bill request" });
    }

    const supabase = await createClient();
    const bill = await getCustomerBill(supabase, parsed.data.token);

    return jsonOk({ bill });
  } catch (error) {
    return jsonError(error, language, "api.table.bill.POST");
  }
}
