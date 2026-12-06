import { z } from "zod";
import { SERVICE_REQUEST_TYPES } from "@/types/app";
import { orderIdSchema, tokenSchema } from "@/lib/validators/order";

/**
 * Guest input for POST /api/service-requests. The browser only sends its
 * table token and one known type: no table id, no status, no timestamp.
 */
export const serviceRequestSchema = z
  .strictObject({
    token: tokenSchema,
    type: z.enum(SERVICE_REQUEST_TYPES, "Type de demande invalide."),
  })
  .strict();

export type ServiceRequestInput = z.infer<typeof serviceRequestSchema>;

export const handleServiceRequestSchema = z
  .strictObject({
    requestId: orderIdSchema,
  })
  .strict();

export type HandleServiceRequestInput = z.infer<typeof handleServiceRequestSchema>;
