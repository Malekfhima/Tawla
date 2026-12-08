import { getPaymentProviderName, getPaymentWebhookSecret } from "@/lib/env";
import { createFakePaymentProvider } from "@/lib/payments/fake";
import type { PaymentProvider } from "@/lib/payments/provider";

/**
 * Provider selected by `PAYMENT_PROVIDER`. Only `fake` is implemented: online
 * payment is prepared, not enabled (the guest UI offers cash and card only).
 */
export function getPaymentProvider(): PaymentProvider | null {
  if (getPaymentProviderName() === "fake") {
    return createFakePaymentProvider(getPaymentWebhookSecret());
  }

  return null;
}
