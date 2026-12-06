import { createClient } from "@/lib/supabase/server";
import {
  cancelServiceRequest,
  createServiceRequest,
} from "@/lib/services/service-requests";
import {
  cancelServiceRequestSchema,
  serviceRequestSchema,
} from "@/lib/validators/service-request";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { createRateLimiter } from "@/lib/rate-limit";
import { logServerWarning } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Public endpoint: 10 attempts / minute / IP. The authoritative limit
// (5 requests / 10 minutes / table) is enforced by the SQL function.
const limiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const limit = limiter.check(clientIp(request));
    if (!limit.allowed) {
      logServerWarning("api.serviceRequests.rate_limited", "Service request rate limit hit");
      throw new AppError("RATE_LIMITED", {
        internalMessage: "In-memory service request rate limit exceeded",
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = serviceRequestSchema.safeParse(body);
    if (!parsed.success) {
      const isTypeError = parsed.error.issues.some((issue) => issue.path.includes("type"));
      throw new AppError(isTypeError ? "INVALID_SERVICE_TYPE" : "INVALID_INPUT", {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    const requestId = await createServiceRequest(supabase, parsed.data);

    return jsonOk(
      {
        id: requestId,
        type: parsed.data.type,
        paymentMethod: parsed.data.paymentMethod ?? null,
        status: "open",
      },
      201,
    );
  } catch (error) {
    return jsonError(error, language, "api.serviceRequests.POST");
  }
}

/** A guest withdraws a call it just sent (e.g. tapped the wrong button). */
export async function DELETE(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = cancelServiceRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    await cancelServiceRequest(supabase, parsed.data);

    return jsonOk({ id: parsed.data.requestId, status: "cancelled" });
  } catch (error) {
    return jsonError(error, language, "api.serviceRequests.DELETE");
  }
}
