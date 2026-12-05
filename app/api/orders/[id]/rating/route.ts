import { createClient } from "@/lib/supabase/server";
import { submitOrderRating } from "@/lib/services/orders";
import { orderIdSchema, orderRatingSchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";
import { logServerWarning } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Public rating endpoint: 10 attempts / minute / IP.
const limiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      logServerWarning("api.orders.rating.rate_limited", "Order rating rate limit hit");
      throw new AppError("RATE_LIMITED", {
        internalMessage: "In-memory rating rate limit exceeded",
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const { id } = await context.params;
    const parsedId = orderIdSchema.safeParse(id);
    if (!parsedId.success) {
      throw new AppError("ORDER_NOT_FOUND", {
        internalMessage: "Invalid order id format",
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = orderRatingSchema.safeParse(body);
    if (!parsed.success) {
      const isRatingError = parsed.error.issues.some((issue) => issue.path.includes("rating"));
      throw new AppError(isRatingError ? "INVALID_RATING" : "INVALID_INPUT", {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    await submitOrderRating(supabase, parsedId.data, parsed.data);

    return jsonOk({ ok: true }, 201);
  } catch (error) {
    return jsonError(error, language, "api.orders.rating.POST");
  }
}
