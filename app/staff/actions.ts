"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/auth/session";
import {
  orderIdSchema,
  staffCancelOrderSchema,
  staffOrderSchema,
  staffUpdateOrderSchema,
  updateOrderItemReadySchema,
  updateOrderStatusSchema,
} from "@/lib/validators/order";
import { handleServiceRequestSchema } from "@/lib/validators/service-request";
import { z } from "zod";
import { setMenuItemAvailable, setTableActive } from "@/lib/services/staff-tools";
import {
  cancelStaffOrder,
  createStaffOrder,
  fetchOrderById,
  listActiveOrders,
  updateOrderItemReady,
  updateOrderStatus,
  updateStaffOrder,
} from "@/lib/services/orders";
import {
  handleServiceRequest,
  listOpenServiceRequests,
} from "@/lib/services/service-requests";
import type { ActiveOrderView, ServiceRequestView } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import {
  canAccessSpace,
  canHandleServiceRequests,
  canMarkItemsReady,
  canSetOrderStatus,
} from "@/lib/auth/permissions";

async function requireStaffSession() {
  const { user, role } = await getStaffSession();
  if (!user) throw new AppError("UNAUTHORIZED");
  if (!role) throw new AppError("FORBIDDEN");
  return { user, role };
}

/** Both spaces read the same tables, so both must be revalidated. */
function revalidateStaffSpaces(): void {
  revalidatePath("/staff/cuisine");
  revalidatePath("/staff/serveur");
}

export async function updateOrderStatusAction(input: {
  orderId: string;
  status: string;
}): Promise<ActionResult> {
  const parsed = updateOrderStatusSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.updateOrderStatusAction",
    );
  }

  try {
    const { role } = await requireStaffSession();

    // The database re-checks the transition; this rejects a role acting outside
    // its job (e.g. a cook serving an order) even though RLS would allow it.
    if (!canSetOrderStatus(role, parsed.data.status)) {
      throw new AppError("FORBIDDEN", {
        internalMessage: `Role ${role} cannot set status ${parsed.data.status}`,
      });
    }

    const supabase = await createClient();
    await updateOrderStatus(supabase, parsed.data.orderId, parsed.data.status);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.updateOrderStatusAction");
  }
}

export async function updateOrderItemReadyAction(input: {
  orderItemId: string;
  ready: boolean;
}): Promise<ActionResult> {
  const parsed = updateOrderItemReadySchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.updateOrderItemReadyAction",
    );
  }

  try {
    const { role } = await requireStaffSession();

    if (!canMarkItemsReady(role)) {
      throw new AppError("FORBIDDEN", {
        internalMessage: `Role ${role} cannot mark dishes ready`,
      });
    }

    const supabase = await createClient();
    await updateOrderItemReady(supabase, parsed.data.orderItemId, parsed.data.ready);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.updateOrderItemReadyAction");
  }
}

export async function fetchActiveOrdersAction(): Promise<ActionResult<ActiveOrderView[]>> {
  try {
    await requireStaffSession();
    const supabase = await createClient();
    return actionOk(await listActiveOrders(supabase));
  } catch (error) {
    return actionError(error, "staff.fetchActiveOrdersAction");
  }
}

export async function fetchOrderAction(orderId: string): Promise<ActionResult<ActiveOrderView | null>> {
  const parsed = orderIdSchema.safeParse(orderId);

  if (!parsed.success) {
    return actionError(new AppError("INVALID_INPUT"), "staff.fetchOrderAction");
  }

  try {
    await requireStaffSession();
    const supabase = await createClient();
    return actionOk(await fetchOrderById(supabase, parsed.data));
  } catch (error) {
    return actionError(error, "staff.fetchOrderAction");
  }
}

export async function handleServiceRequestAction(input: {
  requestId: string;
}): Promise<ActionResult> {
  const parsed = handleServiceRequestSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.handleServiceRequestAction",
    );
  }

  try {
    const { role } = await requireStaffSession();

    if (!canHandleServiceRequests(role)) {
      throw new AppError("FORBIDDEN", {
        internalMessage: `Role ${role} cannot handle table calls`,
      });
    }

    const supabase = await createClient();
    await handleServiceRequest(supabase, parsed.data.requestId);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.handleServiceRequestAction");
  }
}

export async function fetchServiceRequestsAction(): Promise<
  ActionResult<ServiceRequestView[]>
> {
  try {
    await requireStaffSession();
    const supabase = await createClient();
    return actionOk(await listOpenServiceRequests(supabase));
  } catch (error) {
    return actionError(error, "staff.fetchServiceRequestsAction");
  }
}

/**
 * Waiter-assisted order: the floor staff takes the order for a guest who
 * prefers talking to a human. Prices are computed by create_order_staff().
 */
export async function createStaffOrderAction(input: {
  tableId: string;
  person: string;
  items: Array<{ menu_item_id: string; quantity: number }>;
  note?: string;
}): Promise<ActionResult<{ orderId: string }>> {
  const parsed = staffOrderSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.createStaffOrderAction",
    );
  }

  try {
    const { role } = await requireStaffSession();

    if (!canAccessSpace(role, "service")) {
      throw new AppError("FORBIDDEN", {
        internalMessage: `Role ${role} cannot take orders for a table`,
      });
    }

    const supabase = await createClient();
    const orderId = await createStaffOrder(supabase, parsed.data);
    revalidateStaffSpaces();
    return actionOk({ orderId });
  } catch (error) {
    return actionError(error, "staff.createStaffOrderAction");
  }
}

/** Edition is only allowed while the order is still `new` (checked in SQL). */
export async function updateStaffOrderAction(input: {
  orderId: string;
  tableId: string;
  person: string;
  items: Array<{ menu_item_id: string; quantity: number }>;
  note?: string;
}): Promise<ActionResult> {
  const parsed = staffUpdateOrderSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_INPUT", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.updateStaffOrderAction",
    );
  }

  try {
    const { role } = await requireStaffSession();

    if (!canAccessSpace(role, "service")) {
      throw new AppError("FORBIDDEN", {
        internalMessage: `Role ${role} cannot edit an order`,
      });
    }

    const supabase = await createClient();
    await updateStaffOrder(supabase, parsed.data);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.updateStaffOrderAction");
  }
}

/** Sold-out in one gesture; propagates live to guests via Realtime. */
export async function setMenuItemAvailableAction(input: {
  itemId: string;
  available: boolean;
}): Promise<ActionResult> {
  const parsed = z
    .strictObject({ itemId: z.uuid(), available: z.boolean() })
    .safeParse(input);

  if (!parsed.success) {
    return actionError(new AppError("INVALID_INPUT"), "staff.setMenuItemAvailableAction");
  }

  try {
    await requireStaffSession();
    const supabase = await createClient();
    await setMenuItemAvailable(supabase, parsed.data.itemId, parsed.data.available);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.setMenuItemAvailableAction");
  }
}

/** Active-table switch: staff opens the table before guests can order. */
export async function setTableActiveAction(input: {
  tableId: string;
  active: boolean;
}): Promise<ActionResult> {
  const parsed = z
    .strictObject({ tableId: z.uuid(), active: z.boolean() })
    .safeParse(input);

  if (!parsed.success) {
    return actionError(new AppError("INVALID_INPUT"), "staff.setTableActiveAction");
  }

  try {
    await requireStaffSession();
    const supabase = await createClient();
    await setTableActive(supabase, parsed.data.tableId, parsed.data.active);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.setTableActiveAction");
  }
}

/** Staff cancellation; the reason is mandatory and stored in order_events. */
export async function cancelOrderAction(input: {
  orderId: string;
  reason: string;
}): Promise<ActionResult> {
  const parsed = staffCancelOrderSchema.safeParse(input);

  if (!parsed.success) {
    return actionError(
      new AppError("INVALID_REASON", {
        internalMessage: parsed.error.issues.map((issue) => issue.message).join("; "),
      }),
      "staff.cancelOrderAction",
    );
  }

  try {
    const { role } = await requireStaffSession();

    if (!canSetOrderStatus(role, "cancelled")) {
      throw new AppError("FORBIDDEN", {
        internalMessage: `Role ${role} cannot cancel an order`,
      });
    }

    const supabase = await createClient();
    await cancelStaffOrder(supabase, parsed.data);
    revalidateStaffSpaces();
    return actionOk(undefined);
  } catch (error) {
    return actionError(error, "staff.cancelOrderAction");
  }
}
