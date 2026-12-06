import { describe, expect, it } from "vitest";
import {
  allowedTargetStatuses,
  canAccessPath,
  canAccessSpace,
  canHandleServiceRequests,
  canMarkItemsReady,
  canSetOrderStatus,
  staffHomePath,
} from "@/lib/auth/permissions";
import type { StaffRole } from "@/types/app";

const ROLES: StaffRole[] = ["admin", "kitchen", "waiter"];

describe("staffHomePath", () => {
  it("sends each role to its own space", () => {
    expect(staffHomePath("admin")).toBe("/admin");
    expect(staffHomePath("kitchen")).toBe("/staff/cuisine");
    expect(staffHomePath("waiter")).toBe("/staff/serveur");
  });
});

describe("space access", () => {
  it("keeps kitchen and waiter apart while the admin can open both", () => {
    expect(canAccessSpace("kitchen", "kitchen")).toBe(true);
    expect(canAccessSpace("kitchen", "service")).toBe(false);
    expect(canAccessSpace("waiter", "service")).toBe(true);
    expect(canAccessSpace("waiter", "kitchen")).toBe(false);

    for (const space of ["kitchen", "service"] as const) {
      expect(canAccessSpace("admin", space)).toBe(true);
    }
  });

  it("confines paths by role", () => {
    expect(canAccessPath("kitchen", "/staff/cuisine")).toBe(true);
    expect(canAccessPath("kitchen", "/staff/serveur")).toBe(false);
    expect(canAccessPath("waiter", "/staff/serveur")).toBe(true);
    expect(canAccessPath("waiter", "/staff/cuisine")).toBe(false);
    expect(canAccessPath("waiter", "/admin/personnel")).toBe(false);
    expect(canAccessPath("admin", "/admin/personnel")).toBe(true);
    expect(canAccessPath("admin", "/staff/cuisine")).toBe(true);
  });

  it("ignores query strings when checking the target path", () => {
    expect(canAccessPath("waiter", "/staff/serveur?tab=ready")).toBe(true);
  });
});

describe("order permissions", () => {
  it("lets the kitchen prepare and hand over, never serve", () => {
    expect(allowedTargetStatuses("kitchen")).toEqual(["preparing", "ready"]);
    expect(canSetOrderStatus("kitchen", "served")).toBe(false);
    expect(canSetOrderStatus("kitchen", "cancelled")).toBe(false);
  });

  it("lets the waiter serve and cancel, never touch preparation", () => {
    expect(canSetOrderStatus("waiter", "served")).toBe(true);
    expect(canSetOrderStatus("waiter", "cancelled")).toBe(true);
    expect(canSetOrderStatus("waiter", "preparing")).toBe(false);
  });

  it("keeps per-dish ticks and table calls on the right side", () => {
    for (const role of ROLES) {
      expect(canMarkItemsReady(role)).toBe(role !== "waiter");
      expect(canHandleServiceRequests(role)).toBe(role !== "kitchen");
    }
  });
});
