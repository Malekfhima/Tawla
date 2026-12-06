import { describe, expect, it } from "vitest";
import {
  staffCreateSchema,
  staffDeleteSchema,
  staffRoleUpdateSchema,
} from "@/lib/validators/staff";

const userId = "11111111-1111-4111-8111-111111111111";

describe("staffCreateSchema", () => {
  it("accepts a kitchen or waiter account", () => {
    for (const role of ["kitchen", "waiter", "admin"] as const) {
      const result = staffCreateSchema.safeParse({
        email: "Cuisine@Tawla.MA ",
        password: "motdepasse123",
        role,
      });

      expect(result.success).toBe(true);
      if (result.success) expect(result.data.email).toBe("cuisine@tawla.ma");
    }
  });

  it("rejects an invalid email, a short password or an unknown role", () => {
    expect(
      staffCreateSchema.safeParse({
        email: "pas-un-email",
        password: "motdepasse123",
        role: "kitchen",
      }).success,
    ).toBe(false);

    expect(
      staffCreateSchema.safeParse({
        email: "chef@tawla.ma",
        password: "court",
        role: "kitchen",
      }).success,
    ).toBe(false);

    expect(
      staffCreateSchema.safeParse({
        email: "chef@tawla.ma",
        password: "motdepasse123",
        role: "patron",
      }).success,
    ).toBe(false);
  });
});

describe("staffRoleUpdateSchema / staffDeleteSchema", () => {
  it("requires a uuid target", () => {
    expect(staffRoleUpdateSchema.safeParse({ userId, role: "waiter" }).success).toBe(true);
    expect(staffRoleUpdateSchema.safeParse({ userId: "abc", role: "waiter" }).success).toBe(false);
    expect(staffDeleteSchema.safeParse({ userId }).success).toBe(true);
    expect(staffDeleteSchema.safeParse({}).success).toBe(false);
  });
});
