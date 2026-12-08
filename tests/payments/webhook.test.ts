import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createFakePaymentProvider } from "@/lib/payments/fake";

const SECRET = "s".repeat(40);

function sign(body: string, timestamp: string, secret = SECRET): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`, "utf8").digest("hex");
}

function headers(timestamp: string, signature: string | null): Headers {
  const result = new Headers();
  result.set("x-payment-timestamp", timestamp);
  if (signature !== null) result.set("x-payment-signature", signature);
  return result;
}

const body = JSON.stringify({
  providerRef: "fake_session-1",
  status: "paid",
  amount: 24.5,
});

describe("fake payment provider", () => {
  it("creates a deterministic pending intent without any key", async () => {
    const provider = createFakePaymentProvider(SECRET);
    const intent = await provider.createIntent({
      sessionId: "session-1",
      amount: 24.5,
      tip: 1,
      returnUrl: "https://example.test/return",
    });

    expect(intent).toEqual({
      providerRef: "fake_session-1",
      status: "pending",
      redirectUrl: null,
    });
  });

  it("accepts a fresh, correctly signed webhook", () => {
    const provider = createFakePaymentProvider(SECRET);
    const ts = String(Math.floor(Date.now() / 1000));

    expect(provider.verifyWebhook(body, headers(ts, sign(body, ts)))).toEqual({
      providerRef: "fake_session-1",
      status: "paid",
      amount: 24.5,
    });
  });

  it("rejects a tampered body (signature no longer matches)", () => {
    const provider = createFakePaymentProvider(SECRET);
    const ts = String(Math.floor(Date.now() / 1000));
    const tampered = body.replace("24.5", "0.1");

    expect(provider.verifyWebhook(tampered, headers(ts, sign(body, ts)))).toBeNull();
  });

  it("rejects a missing signature", () => {
    const provider = createFakePaymentProvider(SECRET);
    const ts = String(Math.floor(Date.now() / 1000));

    expect(provider.verifyWebhook(body, headers(ts, null))).toBeNull();
  });

  it("rejects a stale timestamp (replay)", () => {
    const provider = createFakePaymentProvider(SECRET);
    const ts = String(Math.floor(Date.now() / 1000) - 3600);

    expect(provider.verifyWebhook(body, headers(ts, sign(body, ts)))).toBeNull();
  });

  it("fails closed when no webhook secret is configured", () => {
    const provider = createFakePaymentProvider(null);
    const ts = String(Math.floor(Date.now() / 1000));

    expect(provider.verifyWebhook(body, headers(ts, sign(body, ts)))).toBeNull();
  });

  it("rejects a validly signed payload with an unknown status", () => {
    const provider = createFakePaymentProvider(SECRET);
    const ts = String(Math.floor(Date.now() / 1000));
    const invalid = JSON.stringify({ providerRef: "x", status: "refund", amount: 1 });

    expect(provider.verifyWebhook(invalid, headers(ts, sign(invalid, ts)))).toBeNull();
  });
});
