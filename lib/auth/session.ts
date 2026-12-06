import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchStaffRole } from "@/lib/auth/roles";
import { canAccessSpace, type StaffSpace } from "@/lib/auth/permissions";
import type { User } from "@supabase/supabase-js";
import type { StaffRole } from "@/types/app";

export interface StaffSession {
  user: User;
  role: StaffRole;
}

export interface PartialStaffSession {
  user: User | null;
  role: StaffRole | null;
}

/** Reads the current user and their staff row. Never trusts user metadata. */
export async function getStaffSession(): Promise<PartialStaffSession> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, role: null };

  const role = await fetchStaffRole(supabase, user.id);
  return { user, role };
}

/** Server Component guard: redirects unauthenticated or non-staff users. */
export async function requireStaffPage(nextPath = "/staff"): Promise<StaffSession> {
  const { user, role } = await getStaffSession();

  if (!user) {
    redirect(`/staff/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!role) {
    redirect("/staff/access-denied");
  }

  return { user, role };
}

export async function requireAdminPage(nextPath = "/admin"): Promise<StaffSession> {
  const session = await requireStaffPage(nextPath);

  if (session.role !== "admin") {
    redirect("/staff/access-denied");
  }

  return session;
}

/** Server Component guard for the kitchen or service space. */
export async function requireSpacePage(
  space: StaffSpace,
  nextPath: string,
): Promise<StaffSession> {
  const session = await requireStaffPage(nextPath);

  if (!canAccessSpace(session.role, space)) {
    redirect("/staff/access-denied");
  }

  return session;
}
