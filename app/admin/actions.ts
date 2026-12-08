"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdminClient } from "@/lib/services/admin-guard";
import {
  clearMenuItemImage,
  createCategory,
  createMenuItem,
  getMenuItemImageUrls,
  moveCategory,
  moveMenuItem,
  setMenuItemAvailable,
  updateCategory,
  updateMenuItem,
} from "@/lib/services/admin-menu";
import {
  createTable,
  regenerateTableToken,
} from "@/lib/services/tables";
import { getPrimaryRestaurant } from "@/lib/services/restaurant";
import { deleteMenuImageSet, uploadMenuImage } from "@/lib/services/upload";
import {
  categoryInputSchema,
  menuItemInputSchema,
  tableNumberSchema,
} from "@/lib/validators/menu";
import { AppError } from "@/lib/errors/app-error";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { logServerWarning } from "@/lib/logger";

const idSchema = z.uuid("Identifiant invalide.");

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getFile(formData: FormData, key: string): File | null {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}

function getStrings(formData: FormData, key: string): string[] {
  return formData.getAll(key).filter((value): value is string => typeof value === "string");
}

function invalidInput(message: string): AppError {
  return new AppError("INVALID_INPUT", { internalMessage: message });
}

function validationMessage(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
}

function parseDirection(value: string): -1 | 1 | null {
  if (value === "up") return -1;
  if (value === "down") return 1;
  return null;
}

export async function createCategoryAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const restaurant = await getPrimaryRestaurant(supabase);
    const parsed = categoryInputSchema.safeParse({
      name_fr: getString(formData, "name_fr"),
      name_ar: getString(formData, "name_ar"),
      name_en: getString(formData, "name_en"),
    });

    if (!parsed.success) throw invalidInput(validationMessage(parsed.error));

    await createCategory(supabase, restaurant.id, parsed.data);
    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.createCategory");
  }
}

export async function updateCategoryAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const id = idSchema.safeParse(getString(formData, "id"));
    const parsed = categoryInputSchema.safeParse({
      name_fr: getString(formData, "name_fr"),
      name_ar: getString(formData, "name_ar"),
      name_en: getString(formData, "name_en"),
    });

    if (!id.success) throw invalidInput("Invalid category id");
    if (!parsed.success) throw invalidInput(validationMessage(parsed.error));

    await updateCategory(supabase, id.data, parsed.data);
    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.updateCategory");
  }
}

export async function moveCategoryAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const id = idSchema.safeParse(getString(formData, "id"));
    const direction = parseDirection(getString(formData, "direction"));

    if (!id.success || direction === null) throw invalidInput("Invalid move request");

    await moveCategory(supabase, id.data, direction);
    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.moveCategory");
  }
}

export async function createMenuItemAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const restaurant = await getPrimaryRestaurant(supabase);
    const parsed = menuItemInputSchema.safeParse({
      category_id: getString(formData, "category_id"),
      name_fr: getString(formData, "name_fr"),
      name_ar: getString(formData, "name_ar"),
      name_en: getString(formData, "name_en"),
      description_fr: getString(formData, "description_fr"),
      price: getString(formData, "price"),
      tag_ids: getStrings(formData, "tag_ids"),
    });

    if (!parsed.success) throw invalidInput(validationMessage(parsed.error));

    const file = getFile(formData, "image");
    const uploaded = file ? await uploadMenuImage(supabase, restaurant.id, file) : null;

    try {
      await createMenuItem(supabase, parsed.data, uploaded);
    } catch (error) {
      // Do not orphan the freshly uploaded sizes when the insert fails.
      if (uploaded) await deleteMenuImageSet(supabase, Object.values(uploaded.variants));
      throw error;
    }

    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.createMenuItem");
  }
}

export async function updateMenuItemAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const restaurant = await getPrimaryRestaurant(supabase);
    const id = idSchema.safeParse(getString(formData, "id"));
    const parsed = menuItemInputSchema.safeParse({
      category_id: getString(formData, "category_id"),
      name_fr: getString(formData, "name_fr"),
      name_ar: getString(formData, "name_ar"),
      name_en: getString(formData, "name_en"),
      description_fr: getString(formData, "description_fr"),
      price: getString(formData, "price"),
      tag_ids: getStrings(formData, "tag_ids"),
    });

    if (!id.success) throw invalidInput("Invalid menu item id");
    if (!parsed.success) throw invalidInput(validationMessage(parsed.error));

    const file = getFile(formData, "image");
    const uploaded = file ? await uploadMenuImage(supabase, restaurant.id, file) : undefined;
    const previousUrls = uploaded ? await getMenuItemImageUrls(supabase, id.data) : [];

    try {
      await updateMenuItem(supabase, id.data, parsed.data, uploaded);
    } catch (error) {
      // The DB still points to the old picture: remove the new orphan sizes.
      if (uploaded) await deleteMenuImageSet(supabase, Object.values(uploaded.variants));
      throw error;
    }

    // Replacing a picture removes the files it used to point to.
    if (uploaded) await deleteMenuImageSet(supabase, previousUrls);

    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.updateMenuItem");
  }
}

export async function setMenuItemAvailableAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const id = idSchema.safeParse(getString(formData, "id"));
    const available = getString(formData, "available") === "true";

    if (!id.success) throw invalidInput("Invalid menu item id");

    await setMenuItemAvailable(supabase, id.data, available);
    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.setMenuItemAvailable");
  }
}

export async function moveMenuItemAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const id = idSchema.safeParse(getString(formData, "id"));
    const direction = parseDirection(getString(formData, "direction"));

    if (!id.success || direction === null) throw invalidInput("Invalid move request");

    await moveMenuItem(supabase, id.data, direction);
    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.moveMenuItem");
  }
}

export async function deleteMenuItemImageAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const id = idSchema.safeParse(getString(formData, "id"));

    if (!id.success) throw invalidInput("Invalid menu item id");

    const urls = await getMenuItemImageUrls(supabase, id.data);
    await clearMenuItemImage(supabase, id.data);
    await deleteMenuImageSet(supabase, urls);

    revalidatePath("/admin/menu");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.deleteMenuItemImage");
  }
}

export async function createTableAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const parsed = tableNumberSchema.safeParse(getString(formData, "number"));

    if (!parsed.success) throw invalidInput(validationMessage(parsed.error));

    await createTable(supabase, parsed.data);
    revalidatePath("/admin/tables");
    revalidatePath("/admin/qr");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.createTable");
  }
}

export async function regenerateTableTokenAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminClient();
    const id = idSchema.safeParse(getString(formData, "id"));

    if (!id.success) throw invalidInput("Invalid table id");

    await regenerateTableToken(supabase, id.data);
    logServerWarning("admin.regenerateTableToken", "Table QR token regenerated", {
      tableId: id.data,
    });
    revalidatePath("/admin/tables");
    revalidatePath("/admin/qr");
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "admin.regenerateTableToken");
  }
}
