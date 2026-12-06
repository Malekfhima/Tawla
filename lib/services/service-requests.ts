import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ServiceRequestView } from "@/types/app";
import { isPaymentMethod, isServiceRequestType } from "@/types/app";
import type {
  CancelServiceRequestInput,
  ServiceRequestInput,
} from "@/lib/validators/service-request";
import { AppError } from "@/lib/errors/app-error";
import {
  mapHandleServiceRequestError,
  mapOrderActionError,
  mapServiceRequestError,
} from "@/lib/errors/map-supabase";
import { logServerError } from "@/lib/logger";

const OPEN_REQUESTS_SELECT = "id, table_id, type, payment_method, created_at, tables(number)";

type OpenRequestRow = {
  id: string;
  table_id: string;
  type: string;
  payment_method: string | null;
  created_at: string;
  tables: { number: number } | null;
};

function toServiceRequestView(row: OpenRequestRow): ServiceRequestView | null {
  if (!row.tables || !isServiceRequestType(row.type)) return null;

  return {
    id: row.id,
    tableId: row.table_id,
    tableNumber: row.tables.number,
    type: row.type,
    paymentMethod:
      row.payment_method && isPaymentMethod(row.payment_method) ? row.payment_method : null,
    createdAt: row.created_at,
  };
}

/**
 * Calls the security-definer SQL function: it validates the token, applies the
 * 5 requests / 10 minutes limit and returns the existing request when the same
 * type is already waiting for that table.
 */
export async function createServiceRequest(
  supabase: SupabaseClient<Database>,
  input: ServiceRequestInput,
): Promise<string> {
  // The 3-argument overload only accepts a real preference: calling it with an
  // empty string would be rejected by its validation.
  const { data, error } = input.paymentMethod
    ? await supabase.rpc("request_service", {
        p_token: input.token,
        p_type: input.type,
        p_payment_method: input.paymentMethod,
      })
    : await supabase.rpc("request_service", {
        p_token: input.token,
        p_type: input.type,
      });

  if (error) {
    throw mapServiceRequestError(error.message);
  }

  if (typeof data !== "string" || data.length === 0) {
    throw new AppError("INTERNAL_ERROR", {
      internalMessage: "request_service returned no request id",
    });
  }

  return data;
}

/** Staff-only: open requests, oldest first (RLS denies this to guests). */
export async function listOpenServiceRequests(
  supabase: SupabaseClient<Database>,
): Promise<ServiceRequestView[]> {
  const { data, error } = await supabase
    .from("service_requests")
    .select(OPEN_REQUESTS_SELECT)
    .eq("status", "open")
    .order("created_at", { ascending: true });

  if (error) {
    logServerError("serviceRequests.listOpen", error);
    throw new AppError("INTERNAL_ERROR", { internalMessage: error.message });
  }

  return (data as unknown as OpenRequestRow[])
    .map(toServiceRequestView)
    .filter((request): request is ServiceRequestView => request !== null);
}

/**
 * A guest withdraws its own waiting call. The function scopes the delete to the
 * token's table, and an unknown id simply does nothing.
 */
export async function cancelServiceRequest(
  supabase: SupabaseClient<Database>,
  input: CancelServiceRequestInput,
): Promise<void> {
  const { error } = await supabase.rpc("cancel_service_request", {
    p_token: input.token,
    p_request_id: input.requestId,
  });

  if (error) {
    throw mapOrderActionError("serviceRequests.cancel", error.message);
  }
}

/** Staff-only: marks a request done and records who handled it. */
export async function handleServiceRequest(
  supabase: SupabaseClient<Database>,
  requestId: string,
): Promise<void> {
  const { error } = await supabase.rpc("handle_service_request", { p_id: requestId });

  if (error) {
    throw mapHandleServiceRequestError(error.message);
  }
}
