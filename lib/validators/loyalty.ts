import { z } from "zod";
import { normalizePhone } from "@/lib/loyalty/phone";

export const phoneSchema = z
  .string("Indiquez un numéro de téléphone.")
  .max(20, "Numéro de téléphone trop long.")
  .refine((value) => normalizePhone(value) !== null, {
    message: "Numéro de téléphone invalide (8 à 15 chiffres).",
  });

/**
 * Explicit, optional opt-in. `consent: true` is required: there is no silent
 * enrollment, and the browser only sends the phone number once.
 */
export const loyaltyOptInSchema = z
  .strictObject({
    phone: phoneSchema,
    consent: z.literal(true, "Le consentement est nécessaire pour la fidélité."),
  })
  .strict();

export type LoyaltyOptInInput = z.infer<typeof loyaltyOptInSchema>;

export const loyaltyAdminSchema = z
  .strictObject({
    phone: phoneSchema,
  })
  .strict();

export type LoyaltyAdminInput = z.infer<typeof loyaltyAdminSchema>;

export const loyaltySettingsSchema = z
  .strictObject({
    loyaltyRewardThreshold: z.coerce
      .number("Seuil invalide.")
      .int("Le seuil doit être un entier.")
      .min(2, "Le seuil minimal est 2.")
      .max(50, "Le seuil maximal est 50."),
    retentionDays: z.coerce
      .number("Durée invalide.")
      .int("La durée doit être un entier.")
      .min(7, "La conservation minimale est 7 jours.")
      .max(3650, "La conservation maximale est 3650 jours."),
    waitWarnMinutes: z.coerce
      .number("Seuil orange invalide.")
      .int("Le seuil orange doit être un entier.")
      .min(1, "Le seuil orange minimal est 1 minute.")
      .max(120, "Le seuil orange maximal est 120 minutes.")
      .default(8),
    waitLateMinutes: z.coerce
      .number("Seuil rouge invalide.")
      .int("Le seuil rouge doit être un entier.")
      .min(1, "Le seuil rouge minimal est 1 minute.")
      .max(240, "Le seuil rouge maximal est 240 minutes.")
      .default(15),
  })
  .strict()
  .refine((value) => value.waitLateMinutes >= value.waitWarnMinutes, {
    message: "Le seuil rouge doit être supérieur ou égal au seuil orange.",
    path: ["waitLateMinutes"],
  });

export type LoyaltySettingsInput = z.infer<typeof loyaltySettingsSchema>;
