import { AppError } from "@/lib/errors/app-error";
import type { ErrorCode } from "@/lib/errors/catalog";

const RPC_ERRORS: Array<{ fragment: string; code: ErrorCode }> = [
  { fragment: "invalid_table", code: "INVALID_TABLE" },
  { fragment: "invalid_name", code: "INVALID_NAME" },
  { fragment: "invalid_items", code: "INVALID_ITEMS" },
  { fragment: "invalid_note", code: "INVALID_INPUT" },
  { fragment: "invalid_quantity", code: "INVALID_QUANTITY" },
  { fragment: "item_unavailable", code: "ITEM_UNAVAILABLE" },
  { fragment: "rate_limited", code: "RATE_LIMITED" },
];

const RATING_ERRORS: Array<{ fragment: string; code: ErrorCode }> = [
  { fragment: "already_rated", code: "ALREADY_RATED" },
  { fragment: "order_not_served", code: "ORDER_NOT_SERVED" },
  { fragment: "order_not_found", code: "ORDER_NOT_FOUND" },
  { fragment: "invalid_comment", code: "INVALID_INPUT" },
  { fragment: "invalid_rating", code: "INVALID_RATING" },
];

const SERVICE_REQUEST_ERRORS: Array<{ fragment: string; code: ErrorCode }> = [
  { fragment: "invalid_table", code: "INVALID_TABLE" },
  { fragment: "invalid_service_type", code: "INVALID_SERVICE_TYPE" },
  { fragment: "service_rate_limited", code: "SERVICE_RATE_LIMITED" },
];

const HANDLE_SERVICE_REQUEST_ERRORS: Array<{ fragment: string; code: ErrorCode }> = [
  { fragment: "not_staff", code: "FORBIDDEN" },
  { fragment: "service_request_not_found", code: "SERVICE_REQUEST_NOT_FOUND" },
];

/** Maps request_service exceptions without leaking SQL details. */
export function mapServiceRequestError(rawMessage: string): AppError {
  for (const { fragment, code } of SERVICE_REQUEST_ERRORS) {
    if (rawMessage.includes(fragment)) {
      return new AppError(code, {
        internalMessage: `request_service failed: ${rawMessage}`,
        ...(code === "SERVICE_RATE_LIMITED" ? { retryAfterSeconds: 600 } : {}),
      });
    }
  }

  return new AppError("INTERNAL_ERROR", {
    internalMessage: `request_service failed: ${rawMessage}`,
  });
}

/** Maps handle_service_request exceptions without leaking SQL details. */
export function mapHandleServiceRequestError(rawMessage: string): AppError {
  for (const { fragment, code } of HANDLE_SERVICE_REQUEST_ERRORS) {
    if (rawMessage.includes(fragment)) {
      return new AppError(code, {
        internalMessage: `handle_service_request failed: ${rawMessage}`,
      });
    }
  }

  return new AppError("INTERNAL_ERROR", {
    internalMessage: `handle_service_request failed: ${rawMessage}`,
  });
}

/**
 * Translates exceptions raised by the SQL function create_order into safe
 * application errors. Anything unknown becomes a generic 500.
 */
export function mapCreateOrderError(rawMessage: string): AppError {
  for (const { fragment, code } of RPC_ERRORS) {
    if (rawMessage.includes(fragment)) {
      return new AppError(code, {
        internalMessage: `create_order failed: ${rawMessage}`,
        ...(code === "RATE_LIMITED" ? { retryAfterSeconds: 60 } : {}),
      });
    }
  }

  return new AppError("INTERNAL_ERROR", {
    internalMessage: `create_order failed: ${rawMessage}`,
  });
}

/** Maps submit_order_rating exceptions without leaking SQL details. */
export function mapSubmitOrderRatingError(rawMessage: string): AppError {
  for (const { fragment, code } of RATING_ERRORS) {
    if (rawMessage.includes(fragment)) {
      return new AppError(code, {
        internalMessage: `submit_order_rating failed: ${rawMessage}`,
      });
    }
  }

  return new AppError("INTERNAL_ERROR", {
    internalMessage: `submit_order_rating failed: ${rawMessage}`,
  });
}
