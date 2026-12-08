import { z } from "zod";

export const localizedNameSchema = z
  .string()
  .trim()
  .min(1, "Le nom est obligatoire.")
  .max(80, "Le nom ne doit pas dépasser 80 caractères.");

const descriptionSchema = z.preprocess(
  (value) => (value === null || value === undefined ? "" : value),
  z
    .string()
    .trim()
    .max(500, "La description ne doit pas dépasser 500 caractères.")
    .transform((value) => (value === "" ? null : value)),
);

export const priceSchema = z
  .coerce.number("Prix invalide.")
  .finite("Prix invalide.")
  .min(0, "Le prix ne peut pas être négatif.")
  .max(10000, "Le prix est trop élevé.")
  .transform((value) => Math.round(value * 1000) / 1000);

export const positionSchema = z.coerce
  .number("Position invalide.")
  .int("La position doit être un entier.")
  .min(0, "La position ne peut pas être négative.")
  .max(10000);

export const categoryInputSchema = z
  .strictObject({
    name_fr: localizedNameSchema,
    name_ar: localizedNameSchema,
    name_en: localizedNameSchema,
  })
  .strict();

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const menuItemInputSchema = z
  .strictObject({
    category_id: z.uuid("Catégorie invalide."),
    name_fr: localizedNameSchema,
    name_ar: localizedNameSchema,
    name_en: localizedNameSchema,
    description_fr: descriptionSchema,
    price: priceSchema,
    tag_ids: z.array(z.uuid("Allergène invalide.")).max(20).default([]),
  })
  .strict();

export type MenuItemInput = z.infer<typeof menuItemInputSchema>;

export const availabilitySchema = z.boolean();

export const reorderSchema = z
  .strictObject({
    ids: z.array(z.uuid("Identifiant invalide.")).min(1).max(200),
  })
  .strict();

export const tableNumberSchema = z.coerce
  .number("Numéro de table invalide.")
  .int("Le numéro de table doit être un entier.")
  .min(1, "Le numéro de table doit être supérieur à 0.")
  .max(999, "Le numéro de table est trop grand.");
