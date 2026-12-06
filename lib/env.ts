import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

let cached: PublicEnv | null = null;

/**
 * Validates public configuration lazily so `next build` on a machine without
 * secrets can still compile pages that do not touch Supabase.
 */
export function getPublicEnv(): PublicEnv {
  if (cached) return cached;

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(
      `Configuration Supabase invalide. Vérifiez .env.local : ${parsed.error.issues
        .map((issue) => issue.path.join("."))
        .join(", ")}`,
    );
  }

  cached = parsed.data;
  return cached;
}

/**
 * Public origin used to build QR code URLs. Server-only: read from `SITE_URL`
 * (no `NEXT_PUBLIC_` prefix) so the value is never inlined into the client
 * bundle. Only used by the QR route handler.
 */
export function getSiteUrl(): string {
  const parsed = z.url().safeParse(process.env.SITE_URL);

  if (!parsed.success) {
    throw new Error(
      "Configuration manquante : SITE_URL doit être une URL absolue (variable serveur, sans préfixe NEXT_PUBLIC_).",
    );
  }

  return parsed.data.replace(/\/+$/, "");
}

/** False until the two public variables are present and valid. */
export function isPublicEnvConfigured(): boolean {
  try {
    getPublicEnv();
    return true;
  } catch {
    return false;
  }
}
