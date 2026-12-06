"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminClient } from "@/lib/services/admin-guard";
import {
  createStaffMember,
  deleteStaffMember,
  updateStaffRole,
} from "@/lib/services/staff";
import {
  staffCreateSchema,
  staffDeleteSchema,
  staffRoleUpdateSchema,
} from "@/lib/validators/staff";
import { AppError } from "@/lib/errors/app-error";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function validationMessage(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
}

export async function createStaffMemberAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await requireAdminClient();

    const parsed = staffCreateSchema.safeParse({
      email: getString(formData, "email"),
      password: getString(formData, "password"),
      role: getString(formData, "role"),
    });

    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", {
        internalMessage: validationMessage(parsed.error),
      });
    }

    await createStaffMember(parsed.data);
    revalidatePath("/admin/personnel");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.createStaffMember");
  }
}

export async function updateStaffRoleAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireAdminClient();

    const parsed = staffRoleUpdateSchema.safeParse({
      userId: getString(formData, "userId"),
      role: getString(formData, "role"),
    });

    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", {
        internalMessage: validationMessage(parsed.error),
      });
    }

    if (parsed.data.userId === session.user.id) {
      throw new AppError("FORBIDDEN", {
        internalMessage: "An admin cannot change their own role",
      });
    }

    await updateStaffRole(parsed.data.userId, parsed.data.role);
    revalidatePath("/admin/personnel");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.updateStaffRole");
  }
}

export async function deleteStaffMemberAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const session = await requireAdminClient();

    const parsed = staffDeleteSchema.safeParse({
      userId: getString(formData, "userId"),
    });

    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", {
        internalMessage: validationMessage(parsed.error),
      });
    }

    if (parsed.data.userId === session.user.id) {
      throw new AppError("FORBIDDEN", {
        internalMessage: "An admin cannot delete their own account",
      });
    }

    await deleteStaffMember(parsed.data.userId);
    revalidatePath("/admin/personnel");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.deleteStaffMember");
  }
}
