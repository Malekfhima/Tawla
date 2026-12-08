import { z } from "zod";
import { tokenSchema } from "@/lib/validators/order";

export const paymentMethodSchema = z.enum(["cash", "card"], "Mode de paiement invalide.");

/**
 * Staff payment. Amount and tip are decimal currency units; the database
 * re-checks the remaining balance and refuses overpayment.
 */
export const recordPaymentSchema = z
  .strictObject({
    sessionId: z.uuid("Addition invalide."),
    method: paymentMethodSchema,
    amount: z
      .number("Montant invalide.")
      .finite()
      .positive("Le montant doit être supérieur à 0.")
      .max(10000, "Montant trop élevé."),
    tip: z.number("Pourboire invalide.").finite().min(0, "Pourboire invalide.").max(1000).optional(),
    orderId: z.uuid("Commande invalide.").optional(),
  })
  .strict();

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

export const closeSessionSchema = z
  .strictObject({
    sessionId: z.uuid("Addition invalide."),
  })
  .strict();

export type CloseSessionInput = z.infer<typeof closeSessionSchema>;

export const billSplitModeSchema = z.enum(["equal", "person", "item"], "Mode de partage inconnu.");

export const splitSchema = z
  .strictObject({
    mode: billSplitModeSchema,
    parts: z
      .number("Nombre de parts invalide.")
      .int("Le nombre de parts doit être un entier.")
      .min(2, "Indiquez au moins 2 parts.")
      .max(50, "Maximum 50 parts.")
      .optional(),
  })
  .strict()
  .refine((value) => value.mode !== "equal" || value.parts !== undefined, {
    message: "Indiquez le nombre de parts pour un partage égal.",
    path: ["parts"],
  });

export type SplitInput = z.infer<typeof splitSchema>;

export const customerBillSchema = z
  .strictObject({
    token: tokenSchema,
  })
  .strict();

export const customerSplitSchema = splitSchema
  .extend({ token: tokenSchema })
  .strict();

export type CustomerSplitInput = z.infer<typeof customerSplitSchema>;
