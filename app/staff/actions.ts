"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/auth/session";
import {
  orderIdSchema,
  updateOrderItemReadySchema,
  updateOrderStatusSchema,
} from "@/lib/validators/order";
import { handleServiceRequestSchema } from "@/lib/validators/service-request";
import {
  fetchOrderById,
  listActiveOrders,
  updateOrderItemReady,
  updateOrderStatus,
} from "@/lib/services/orders";
import {
  handleServiceRequest,
  listOpenServiceRequests,
} from "@/lib/services/service-requests";
import type { ActiveOrderView, ServiceRequestView } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";

async function requireStaffSession() {
  const { user, role } = await getStaffSession();
  if (!user) throw new AppError("UNAUTHORIZED");
  if (!role) throw new AppError("FORBIDDEN");
  return { user, role };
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
    await requireStaffSession();
    const supabase = await createClient();
    await updateOrderStatus(supabase, parsed.data.orderId, parsed.data.status);
    revalidatePath("/staff");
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
    await requireStaffSession();
    const supabase = await createClient();
    await updateOrderItemReady(supabase, parsed.data.orderItemId, parsed.data.ready);
    revalidatePath("/staff");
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
    await requireStaffSession();
    const supabase = await createClient();
    await handleServiceRequest(supabase, parsed.data.requestId);
    revalidatePath("/staff");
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
