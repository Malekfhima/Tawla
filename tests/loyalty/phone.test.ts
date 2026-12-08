import { describe, expect, it } from "vitest";
import { hashPhone, hashPhoneInput, normalizePhone } from "@/lib/loyalty/phone";

const PEPPER = "x".repeat(48);

describe("normalizePhone", () => {
  it("keeps a plain international number", () => {
    expect(normalizePhone("+216 12 345 678")).toBe("+21612345678");
  });

  it("accepts a local number without prefix", () => {
    expect(normalizePhone("12-345-678")).toBe("12345678");
  });

  it("turns a 00 prefix into +", () => {
    expect(normalizePhone("0021612345678")).toBe("+21612345678");
  });

  it("rejects letters, too short or too long numbers", () => {
    expect(normalizePhone("call me")).toBeNull();
    expect(normalizePhone("+216 12")).toBeNull();
    expect(normalizePhone("+1234567890123456")).toBeNull();
    expect(normalizePhone("   ")).toBeNull();
  });
});

describe("hashPhone", () => {
  it("is deterministic and never contains the raw number", () => {
    const hash = hashPhone("+21612345678", PEPPER);

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(hashPhone("+21612345678", PEPPER));
    expect(hash).not.toContain("216");
  });

  it("changes when the pepper changes", () => {
    expect(hashPhone("+21612345678", PEPPER)).not.toBe(
      hashPhone("+21612345678", "y".repeat(48)),
    );
  });

  it("returns null for an unusable input", () => {
    expect(hashPhoneInput("nope", PEPPER)).toBeNull();
  });

  it("matches the SQL hash format accepted by loyalty_earn", () => {
    // The database column requires ^[a-f0-9]{32,128}$.
    expect(hashPhoneInput("+21612345678", PEPPER)).toMatch(/^[a-f0-9]{32,128}$/);
  });
});
