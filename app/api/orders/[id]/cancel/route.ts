import { createClient } from "@/lib/supabase/server";
import { cancelMyOrder } from "@/lib/services/orders";
import { cancelOrderSchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// A guest may retry a few times, but not spam the cancellation endpoint.
const limiter = createRateLimiter({ limit: 15, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Guest cancellation. The body only carries the table token: ownership and the
 * `new` status are checked by cancel_my_order() in Postgres.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        internalMessage: "Order cancellation rate limit exceeded",
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = cancelOrderSchema.safeParse({
      orderId: id,
      token: typeof body === "object" && body !== null ? (body as { token?: unknown }).token : undefined,
    });

    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    await cancelMyOrder(supabase, parsed.data);

    return jsonOk({ id: parsed.data.orderId, status: "cancelled" });
  } catch (error) {
    return jsonError(error, language, "api.orders.cancel.POST");
  }
}
