import { createServiceClient } from "@/lib/supabase/service";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { isStaffRole, type StaffRole } from "@/types/app";
import type { StaffCreateInput } from "@/lib/validators/staff";

export interface StaffMemberView {
  userId: string;
  email: string;
  role: StaffRole;
  lastSignInAt: string | null;
}

const ROLE_ORDER: Record<StaffRole, number> = { admin: 0, kitchen: 1, waiter: 2 };

export async function listStaffMembers(): Promise<StaffMemberView[]> {
  const service = createServiceClient();

  const { data: rows, error } = await service.from("staff").select("user_id, role");

  if (error) {
    logServerError("staff.list", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  // Emails live in auth.users, reachable only through the admin API.
  const { data: page, error: usersError } = await service.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });

  if (usersError) {
    logServerError("staff.listUsers", usersError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: usersError.message });
  }

  const usersById = new Map(page.users.map((user) => [user.id, user]));

  return rows
    .map((row): StaffMemberView => {
      const user = usersById.get(row.user_id);
      return {
        userId: row.user_id,
        email: user?.email ?? "(email indisponible)",
        role: isStaffRole(row.role) ? row.role : "waiter",
        lastSignInAt: user?.last_sign_in_at ?? null,
      };
    })
    .sort(
      (a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.email.localeCompare(b.email),
    );
}

/** Creates the auth user, then its staff row. Rolls back the user on failure. */
export async function createStaffMember(input: StaffCreateInput): Promise<void> {
  const service = createServiceClient();

  const { data: created, error } = await service.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
  });

  if (error || !created.user) {
    if (error?.code === "email_exists" || /already been registered|already exists/i.test(error?.message ?? "")) {
      throw new AppError("STAFF_EMAIL_EXISTS", { internalMessage: error?.message });
    }

    logServerError("staff.createUser", error ?? new Error("No user returned"));
    throw new AppError("INTERNAL_ERROR", { internalMessage: error?.message });
  }

  const { error: staffError } = await service
    .from("staff")
    .insert({ user_id: created.user.id, role: input.role });

  if (staffError) {
    // Never leave an auth account without a role: it could not even sign in usefully.
    await service.auth.admin.deleteUser(created.user.id);
    logServerError("staff.insertRow", staffError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: staffError.message });
  }
}

async function countAdmins(): Promise<number> {
  const service = createServiceClient();
  const { count, error } = await service
    .from("staff")
    .select("user_id", { count: "exact", head: true })
    .eq("role", "admin");

  if (error) {
    logServerError("staff.countAdmins", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return count ?? 0;
}

export async function updateStaffRole(userId: string, role: StaffRole): Promise<void> {
  const service = createServiceClient();

  const { data: current, error } = await service
    .from("staff")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError("staff.readRole", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!current) {
    throw new AppError("STAFF_NOT_FOUND");
  }

  if (current.role === "admin" && role !== "admin" && (await countAdmins()) <= 1) {
    throw new AppError("LAST_ADMIN");
  }

  const { error: updateError } = await service
    .from("staff")
    .update({ role })
    .eq("user_id", userId);

  if (updateError) {
    logServerError("staff.updateRole", updateError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: updateError.message });
  }
}

/** Removes the staff row and the auth account together. */
export async function deleteStaffMember(userId: string): Promise<void> {
  const service = createServiceClient();

  const { data: current, error } = await service
    .from("staff")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError("staff.readRole", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  if (!current) {
    throw new AppError("STAFF_NOT_FOUND");
  }

  if (current.role === "admin" && (await countAdmins()) <= 1) {
    throw new AppError("LAST_ADMIN");
  }

  const { error: deleteRowError } = await service
    .from("staff")
    .delete()
    .eq("user_id", userId);

  if (deleteRowError) {
    logServerError("staff.deleteRow", deleteRowError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: deleteRowError.message });
  }

  const { error: deleteUserError } = await service.auth.admin.deleteUser(userId);

  if (deleteUserError) {
    logServerError("staff.deleteUser", deleteUserError);
    throw new AppError("INTERNAL_ERROR", { internalMessage: deleteUserError.message });
  }
}
