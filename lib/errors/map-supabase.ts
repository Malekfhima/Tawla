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
