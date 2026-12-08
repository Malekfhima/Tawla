export type PaymentIntentStatus = "pending" | "paid" | "failed";

export interface PaymentIntentInput {
  /** Local session being paid, used as the idempotency key. */
  sessionId: string;
  amount: number;
  tip: number;
  /** Absolute URL the gateway sends the guest back to. */
  returnUrl: string;
}

export interface PaymentIntent {
  providerRef: string;
  status: PaymentIntentStatus;
  redirectUrl: string | null;
}

export interface PaymentWebhookEvent {
  providerRef: string;
  status: PaymentIntentStatus;
  amount: number;
}

/**
 * Gateway boundary. A real integration (Konnect, Flouci, …) must be added only
 * after checking its current conditions: signature scheme, fees, settlement,
 * required KYC and webhook retries. No key is ever hardcoded here: secrets come
 * from server-only environment variables.
 */
export interface PaymentProvider {
  readonly name: string;
  createIntent(input: PaymentIntentInput): Promise<PaymentIntent>;
  /**
   * Returns the parsed event only when the signature is valid AND fresh.
   * A null result must abort the caller: no write without verification.
   */
  verifyWebhook(rawBody: string, headers: Headers): PaymentWebhookEvent | null;
}
