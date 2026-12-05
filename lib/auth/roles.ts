import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { isStaffRole, type StaffRole } from "@/types/app";

/** Reads the role from the staff table. Safe to use in edge/proxy code. */
export async function fetchStaffRole(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<StaffRole | null> {
  const { data, error } = await supabase
    .from("staff")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return isStaffRole(data.role) ? data.role : null;
}
