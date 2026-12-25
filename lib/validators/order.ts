import { z } from "zod";
import { ORDER_STATUSES } from "@/types/app";
import { loyaltyOptInSchema } from "@/lib/validators/loyalty";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]+$/;

export const tokenSchema = z
  .string()
  .trim()
  .min(10, "Jeton de table invalide.")
  .max(128, "Jeton de table invalide.")
  .regex(TOKEN_PATTERN, "Jeton de table invalide.");

export const orderIdSchema = z.uuid("Identifiant de commande invalide.");

export const orderStatusSchema = z.enum(ORDER_STATUSES);

/** "Mes commandes" request: the token plus the caller's own order ids (required). */
export const tableOrdersQuerySchema = z
  .strictObject({
    token: tokenSchema,
    orderIds: z.array(orderIdSchema).max(20),
  })
  .strict();

export type TableOrdersQuery = z.infer<typeof tableOrdersQuerySchema>;

/** Removes control characters and collapses whitespace. */
export function sanitizePersonName(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeNote(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export const personNameSchema = z
  .string()
  .max(200, "Prénom trop long.")
  .transform(sanitizePersonName)
  .pipe(
    z
      .string()
      .min(1, "Le prénom est obligatoire.")
      .max(40, "Le prénom ne doit pas dépasser 40 caractères."),
  );

export const orderLineSchema = z
  .strictObject({
    menu_item_id: z.uuid("Identifiant de plat invalide."),
    quantity: z
      .number("Quantité invalide.")
      .int("La quantité doit être un entier.")
      .min(1, "La quantité minimale est 1.")
      .max(20, "La quantité maximale est 20."),
    /** "For the table" line, shared by everyone at the table. */
    shared: z.boolean("Option de partage invalide.").optional(),
  })
  .strict();

export const orderNoteSchema = z.preprocess(
  (value) => (value === null || value === "" ? undefined : value),
  z
    .string()
    .max(200, "La note ne doit pas dépasser 200 caractères.")
    .transform(sanitizeNote)
    .optional(),
);

/**
 * Strict input for POST /api/orders. Unknown keys (especially any price)
 * are rejected by `strictObject`.
 */
export const createOrderSchema = z
  .strictObject({
    token: tokenSchema,
    person: personNameSchema,
    items: z
      .array(orderLineSchema)
      .min(1, "Ajoutez au moins un article.")
      .max(30, "Maximum 30 lignes par commande."),
    note: orderNoteSchema,
    /** Random id per order attempt: a retry with the same id never duplicates. */
    requestId: z.uuid("Identifiant d'envoi invalide.").optional(),
    /** Optional loyalty opt-in: explicit consent, hashed before storage. */
    loyalty: loyaltyOptInSchema.optional(),
  })
  .strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderRatingCommentSchema = z.preprocess(
  (value) => (value === null || value === "" ? undefined : value),
  z
    .string()
    .max(300, "Le commentaire ne doit pas dépasser 300 caractères.")
    .transform(sanitizeNote)
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
);

export const orderRatingSchema = z
  .strictObject({
    rating: z
      .number("Choisissez une note entre 1 et 5 étoiles.")
      .int("La note doit être un entier.")
      .min(1, "La note minimale est 1 étoile.")
      .max(5, "La note maximale est 5 étoiles."),
    comment: orderRatingCommentSchema,
  })
  .strict();

export type OrderRatingInput = z.infer<typeof orderRatingSchema>;

export const updateOrderStatusSchema = z
  .strictObject({
    orderId: orderIdSchema,
    status: orderStatusSchema,
  })
  .strict();

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const updateOrderItemReadySchema = z
  .strictObject({
    orderItemId: orderIdSchema,
    ready: z.boolean("État de préparation invalide."),
  })
  .strict();

export type UpdateOrderItemReadyInput = z.infer<typeof updateOrderItemReadySchema>;

/** Guest cancellation: the token proves which table the order must belong to. */
export const cancelOrderSchema = z
  .strictObject({
    token: tokenSchema,
    orderId: orderIdSchema,
  })
  .strict();

export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;

export const staffCancelOrderSchema = z
  .strictObject({
    orderId: orderIdSchema,
    reason: z
      .string("Indiquez un motif d'annulation.")
      .max(400, "Le motif est trop long.")
      .transform(sanitizeNote)
      .pipe(
        z
          .string()
          .min(3, "Le motif doit contenir au moins 3 caractères.")
          .max(200, "Le motif ne doit pas dépasser 200 caractères."),
      ),
  })
  .strict();

export type StaffCancelOrderInput = z.infer<typeof staffCancelOrderSchema>;

/** Staff-assisted order: prices are still computed by Postgres. */
export const staffOrderSchema = z
  .strictObject({
    tableId: z.uuid("Table invalide."),
    person: personNameSchema,
    items: z
      .array(orderLineSchema)
      .min(1, "Ajoutez au moins un article.")
      .max(30, "Maximum 30 lignes par commande."),
    note: orderNoteSchema,
  })
  .strict();

export type StaffOrderInput = z.infer<typeof staffOrderSchema>;

export const staffUpdateOrderSchema = staffOrderSchema
  .extend({ orderId: orderIdSchema })
  .strict();

export type StaffUpdateOrderInput = z.infer<typeof staffUpdateOrderSchema>;
