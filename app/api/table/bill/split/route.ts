import { createClient } from "@/lib/supabase/server";
import { getCustomerSplit } from "@/lib/services/billing";
import { customerSplitSchema } from "@/lib/validators/billing";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ limit: 30, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Split proposal: equal (with N parts), per person or per dish. The sum of the
 * shares always equals the table total, rounding included, because the split is
 * computed in Postgres.
 */
export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        internalMessage: "Split rate limit exceeded",
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = customerSplitSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    const split = await getCustomerSplit(supabase, parsed.data);

    return jsonOk(split);
  } catch (error) {
    return jsonError(error, language, "api.table.bill.split.POST");
  }
}
