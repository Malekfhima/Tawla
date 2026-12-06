import { describe, expect, it } from "vitest";
import {
  handleServiceRequestSchema,
  serviceRequestSchema,
} from "@/lib/validators/service-request";

const token = "abcdefghijklmnopqrstuvwx";

describe("serviceRequestSchema", () => {
  it("accepts the three guest request types", () => {
    for (const type of ["waiter", "bill", "water"] as const) {
      expect(serviceRequestSchema.safeParse({ token, type }).success).toBe(true);
    }
  });

  it("rejects an unknown type", () => {
    const result = serviceRequestSchema.safeParse({ token, type: "refund" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing or malformed token", () => {
    expect(serviceRequestSchema.safeParse({ type: "waiter" }).success).toBe(false);
    expect(serviceRequestSchema.safeParse({ token: "short", type: "waiter" }).success).toBe(
      false,
    );
    expect(
      serviceRequestSchema.safeParse({ token: "not a token!", type: "waiter" }).success,
    ).toBe(false);
  });

  it("rejects table ids, statuses or any extra key from the browser", () => {
    const result = serviceRequestSchema.safeParse({
      token,
      type: "waiter",
      table_id: "0f8fad5b-d9cb-469f-a165-70867728950e",
      status: "done",
    });

    expect(result.success).toBe(false);
  });
});

describe("handleServiceRequestSchema", () => {
  it("accepts an order-style uuid", () => {
    expect(
      handleServiceRequestSchema.safeParse({
        requestId: "a3f1c2d4-0000-4000-8000-000000000001",
      }).success,
    ).toBe(true);
  });

  it("rejects a non-uuid or an extra field", () => {
    expect(handleServiceRequestSchema.safeParse({ requestId: "42" }).success).toBe(false);
    expect(
      handleServiceRequestSchema.safeParse({
        requestId: "a3f1c2d4-0000-4000-8000-000000000001",
        handled_by: "someone",
      }).success,
    ).toBe(false);
  });
});
