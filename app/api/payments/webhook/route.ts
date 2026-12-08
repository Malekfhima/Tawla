import { getPaymentProvider } from "@/lib/payments";
import { createServiceClient, isServiceClientConfigured } from "@/lib/supabase/service";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";
import { logServerWarning } from "@/lib/logger";
import type { PaymentIntentStatus } from "@/lib/payments/provider";

export const dynamic = "force-dynamic";

/**
 * Gateway webhook. The signature is verified over the RAW body before any
 * database write; an unsigned or stale request is rejected with 401.
 */
export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    const provider = getPaymentProvider();
    if (!provider) {
      logServerWarning("payments.webhook.disabled", "No payment provider configured");
      throw new AppError("INTERNAL_ERROR", {
        internalMessage: "Payment provider disabled",
      });
    }

    // The raw text is what the signature covers: never parse before checking.
    const rawBody = await request.text();
    const event = provider.verifyWebhook(rawBody, request.headers);

    if (!event) {
      throw new AppError("INVALID_SIGNATURE", {
        internalMessage: "Webhook signature missing, stale or invalid",
      });
    }

    if (!isServiceClientConfigured()) {
      throw new AppError("SERVICE_KEY_MISSING");
    }

    const supabase = createServiceClient();

    const { data: payment, error: readError } = await supabase
      .from("payments")
      .select("id, amount, status")
      .eq("provider_ref", event.providerRef)
      .maybeSingle();

    if (readError) {
      throw new AppError("INTERNAL_ERROR", { internalMessage: readError.message });
    }

    // Unknown reference: acknowledge so the gateway stops retrying, write nothing.
    if (!payment) {
      return jsonOk({ received: true, applied: false });
    }

    // Amount tampering is refused: the stored amount stays authoritative.
    if (Math.abs(Number(payment.amount) - event.amount) > 0.0005) {
      logServerWarning("payments.webhook.amount_mismatch", "Webhook amount mismatch", {
        providerRef: event.providerRef,
      });
      throw new AppError("INVALID_INPUT", {
        internalMessage: "Webhook amount does not match the recorded payment",
      });
    }

    // pending → paid/failed only, and never backwards: idempotent retries.
    const next: PaymentIntentStatus = event.status;
    if (payment.status !== "pending" || next === "pending") {
      return jsonOk({ received: true, applied: false });
    }

    const { error: updateError } = await supabase
      .from("payments")
      .update({
        status: next,
        paid_at: next === "paid" ? new Date().toISOString() : null,
      })
      .eq("id", payment.id)
      .eq("status", "pending");

    if (updateError) {
      throw new AppError("INTERNAL_ERROR", { internalMessage: updateError.message });
    }

    return jsonOk({ received: true, applied: true });
  } catch (error) {
    return jsonError(error, language, "api.payments.webhook.POST");
  }
}
