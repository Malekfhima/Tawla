import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { fetchStaffRole } from "@/lib/auth/roles";
import { AppError } from "@/lib/errors/app-error";
import type { Database } from "@/types/database";
import type { StaffRole } from "@/types/app";

export interface StaffClient {
  supabase: SupabaseClient<Database>;
  user: User;
  role: StaffRole;
}

/** Server-side guard for Server Actions and Route Handlers. */
export async function requireStaffClient(): Promise<StaffClient> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new AppError("UNAUTHORIZED", {
      internalMessage: "No authenticated user for staff operation",
    });
  }

  const role = await fetchStaffRole(supabase, user.id);
  if (!role) {
    throw new AppError("FORBIDDEN", {
      internalMessage: `User ${user.id} has no staff row`,
    });
  }

  return { supabase, user, role };
}

export async function requireAdminClient(): Promise<StaffClient> {
  const session = await requireStaffClient();

  if (session.role !== "admin") {
    throw new AppError("FORBIDDEN", {
      internalMessage: `User ${session.user.id} has role ${session.role}, admin required`,
    });
  }

  return session;
}
