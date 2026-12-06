import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { AppError } from "@/lib/errors/app-error";
import type { Database } from "@/types/database";

/**
 * Service-role key. SERVER ONLY: it bypasses RLS, so this module must never be
 * imported from a Client Component. Used exclusively by the admin staff
 * management to create and delete auth users, which the publishable key
 * cannot do.
 */
function getServiceKey(): string | null {
  return (
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    null
  );
}

export function isServiceClientConfigured(): boolean {
  return Boolean(getServiceKey());
}

export function createServiceClient(): SupabaseClient<Database> {
  const key = getServiceKey();

  if (!key) {
    throw new AppError("SERVICE_KEY_MISSING", {
      internalMessage: "SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY is not set",
    });
  }

  const env = getPublicEnv();

  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
