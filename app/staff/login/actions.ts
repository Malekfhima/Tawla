"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchStaffRole } from "@/lib/auth/roles";
import { loginSchema, sanitizeNextPath } from "@/lib/validators/auth";
import { canAccessPath, staffHomePath } from "@/lib/auth/permissions";
import { logServerError } from "@/lib/logger";
import { isPublicEnvConfigured } from "@/lib/env";

export type LoginState = { error?: string } | null;

/**
 * Stateful login used by the client form: validation errors are returned in
 * place (no full page reload), while a successful login still redirects.
 */
export async function loginFormAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isPublicEnvConfigured()) {
    return { error: "config" };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "invalid" };
  }

  const next = sanitizeNextPath(
    typeof formData.get("next") === "string" ? (formData.get("next") as string) : null,
  );

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    logServerError("auth.login", error ?? new Error("No user returned"));
    return { error: "invalid" };
  }

  const role = await fetchStaffRole(supabase, data.user.id);

  if (!role) {
    await supabase.auth.signOut();
    return { error: "no_access" };
  }

  if (next && canAccessPath(role, next)) {
    redirect(next);
  }

  redirect(staffHomePath(role));
}

export async function loginAction(formData: FormData): Promise<void> {
  if (!isPublicEnvConfigured()) {
    redirect("/staff/login?error=config");
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  const next = sanitizeNextPath(
    typeof formData.get("next") === "string" ? (formData.get("next") as string) : null,
  );

  if (!parsed.success) {
    redirect("/staff/login?error=invalid");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    logServerError("auth.login", error ?? new Error("No user returned"));
    redirect("/staff/login?error=invalid");
  }

  const role = await fetchStaffRole(supabase, data.user.id);

  if (!role) {
    await supabase.auth.signOut();
    redirect("/staff/login?error=no_access");
  }

  if (next && canAccessPath(role, next)) {
    redirect(next);
  }

  redirect(staffHomePath(role));
}

export async function logoutAction(): Promise<void> {
  if (!isPublicEnvConfigured()) {
    redirect("/staff/login?error=config");
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/staff/login");
}
