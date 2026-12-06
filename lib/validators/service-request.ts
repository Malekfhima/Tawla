import { z } from "zod";
import { PAYMENT_METHODS, SERVICE_REQUEST_TYPES } from "@/types/app";
import { orderIdSchema, tokenSchema } from "@/lib/validators/order";

/**
 * Guest input for POST /api/service-requests. The browser only sends its
 * table token, one known type and — for the bill — a payment preference:
 * no table id, no status, no timestamp.
 */
export const serviceRequestSchema = z
  .strictObject({
    token: tokenSchema,
    type: z.enum(SERVICE_REQUEST_TYPES, "Type de demande invalide."),
    paymentMethod: z.enum(PAYMENT_METHODS, "Mode de paiement invalide.").optional(),
  })
  .strict()
  .refine(
    (value) => value.paymentMethod === undefined || value.type === "bill",
    { message: "Le mode de paiement ne concerne que l'addition.", path: ["paymentMethod"] },
  );

export const cancelServiceRequestSchema = z
  .strictObject({
    token: tokenSchema,
    requestId: orderIdSchema,
  })
  .strict();

export type CancelServiceRequestInput = z.infer<typeof cancelServiceRequestSchema>;

export type ServiceRequestInput = z.infer<typeof serviceRequestSchema>;

export const handleServiceRequestSchema = z
  .strictObject({
    requestId: orderIdSchema,
  })
  .strict();

export type HandleServiceRequestInput = z.infer<typeof handleServiceRequestSchema>;
