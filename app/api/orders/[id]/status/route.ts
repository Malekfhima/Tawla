import { createClient } from "@/lib/supabase/server";
import { getOrderTracking } from "@/lib/services/orders";
import { orderIdSchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";
import { logServerWarning } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Public polling endpoint: 60 requests / minute / IP.
const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      logServerWarning("api.orders.status.rate_limited", "Order status rate limit hit");
      throw new AppError("RATE_LIMITED", {
        internalMessage: "In-memory status rate limit exceeded",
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

    const supabase = await createClient();
    const tracking = await getOrderTracking(supabase, parsedId.data);

    return jsonOk({
      id: parsedId.data,
      code: tracking.code,
      status: tracking.status,
      personName: tracking.personName,
      total: tracking.total,
      etaMinutes: tracking.etaMinutes,
      items: tracking.items,
    });
  } catch (error) {
    return jsonError(error, language, "api.orders.status.GET");
  }
}
