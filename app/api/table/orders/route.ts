import { createClient } from "@/lib/supabase/server";
import { getTableOrders } from "@/lib/services/orders";
import { tableOrdersQuerySchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Polled by every phone at the table, so allow a comfortable window.
const limiter = createRateLimiter({ limit: 40, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * "My orders" view. The token decides which table is read and orderIds lists
 * the caller's own orders (stored on their phone): the server returns no
 * other guest's order, and a QR code cannot list another table's orders.
 */
export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        internalMessage: "Table orders rate limit exceeded",
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const query = tableOrdersQuerySchema.safeParse(body);

    if (!query.success) {
      throw new AppError("INVALID_TABLE", { internalMessage: "Invalid table orders query" });
    }

    const supabase = await createClient();
    const view = await getTableOrders(supabase, query.data.token, query.data.orderIds);

    return jsonOk(view);
  } catch (error) {
    return jsonError(error, language, "api.table.orders.POST");
  }
}
