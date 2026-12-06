import { z } from "zod";
import { emailSchema, passwordSchema } from "@/lib/validators/auth";

export const staffRoleSchema = z.enum(["admin", "kitchen", "waiter"], {
  message: "Rôle invalide.",
});

export const staffCreateSchema = z
  .strictObject({
    email: emailSchema,
    password: passwordSchema,
    role: staffRoleSchema,
  })
  .strict();

export type StaffCreateInput = z.infer<typeof staffCreateSchema>;

export const staffRoleUpdateSchema = z
  .strictObject({
    userId: z.uuid("Compte invalide."),
    role: staffRoleSchema,
  })
  .strict();

export const staffDeleteSchema = z
  .strictObject({
    userId: z.uuid("Compte invalide."),
  })
  .strict();
