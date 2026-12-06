import { createClient } from "@/lib/supabase/server";
import { getTableOrders } from "@/lib/services/orders";
import { tokenSchema } from "@/lib/validators/order";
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
 * "My table" view. The token alone decides which table is read: there is no
 * table id in the request, so one QR code cannot list another table's orders.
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

    const token = tokenSchema.safeParse(
      typeof body === "object" && body !== null ? (body as { token?: unknown }).token : undefined,
    );

    if (!token.success) {
      throw new AppError("INVALID_TABLE", { internalMessage: "Invalid table token" });
    }

    const supabase = await createClient();
    const view = await getTableOrders(supabase, token.data);

    return jsonOk(view);
  } catch (error) {
    return jsonError(error, language, "api.table.orders.POST");
  }
}
