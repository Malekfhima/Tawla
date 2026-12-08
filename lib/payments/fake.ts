import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  PaymentIntent,
  PaymentIntentInput,
  PaymentProvider,
  PaymentWebhookEvent,
} from "@/lib/payments/provider";

const MAX_CLOCK_SKEW_SECONDS = 300;

function isStatus(value: unknown): value is PaymentWebhookEvent["status"] {
  return value === "pending" || value === "paid" || value === "failed";
}

/**
 * Local provider for development and tests. It never touches a network and
 * only verifies webhooks carrying `x-payment-timestamp` +
 * `x-payment-signature` = HMAC-SHA256(`${timestamp}.${rawBody}`, secret).
 */
export function createFakePaymentProvider(secret: string | null): PaymentProvider {
  return {
    name: "fake",

    async createIntent(input: PaymentIntentInput): Promise<PaymentIntent> {
      return {
        // Deterministic and idempotent for a given session.
        providerRef: `fake_${input.sessionId}`,
        status: "pending",
        redirectUrl: null,
      };
    },

    verifyWebhook(rawBody: string, headers: Headers): PaymentWebhookEvent | null {
      if (!secret) return null;

      const timestamp = headers.get("x-payment-timestamp");
      const signature = headers.get("x-payment-signature");
      if (!timestamp || !signature) return null;

      const timestampSeconds = Number(timestamp);
      if (!Number.isFinite(timestampSeconds)) return null;

      const nowSeconds = Math.floor(Date.now() / 1000);
      if (Math.abs(nowSeconds - timestampSeconds) > MAX_CLOCK_SKEW_SECONDS) return null;

      const expected = createHmac("sha256", secret)
        .update(`${timestamp}.${rawBody}`, "utf8")
        .digest("hex");

      const provided = signature.trim().toLowerCase();
      if (provided.length !== expected.length) return null;

      const valid = timingSafeEqual(Buffer.from(provided, "utf8"), Buffer.from(expected, "utf8"));
      if (!valid) return null;

      let payload: unknown;
      try {
        payload = JSON.parse(rawBody);
      } catch {
        return null;
      }

      if (typeof payload !== "object" || payload === null) return null;
      const event = payload as Record<string, unknown>;

      if (typeof event.providerRef !== "string" || event.providerRef.length === 0) return null;
      if (!isStatus(event.status)) return null;
      if (typeof event.amount !== "number" || !Number.isFinite(event.amount)) return null;
      if (event.amount < 0) return null;

      return {
        providerRef: event.providerRef,
        status: event.status,
        amount: event.amount,
      };
    },
  };
}
