import { ERROR_CATALOG, type ErrorCode, type LocalizedMessages } from "@/lib/errors/catalog";

export interface AppErrorOptions {
  /** Internal detail, logged server-side. Never sent to the client. */
  internalMessage?: string;
  cause?: unknown;
  retryAfterSeconds?: number;
}

/**
 * Expected, safe application error. Messages are always localized and
 * come from the static catalog, so no internal detail can leak.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly messages: LocalizedMessages;
  readonly retryAfterSeconds: number | undefined;

  constructor(code: ErrorCode, options: AppErrorOptions = {}) {
    super(options.internalMessage ?? code);
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_CATALOG[code].status;
    this.messages = ERROR_CATALOG[code].messages;
    this.retryAfterSeconds = options.retryAfterSeconds;
    if (options.cause !== undefined) this.cause = options.cause;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
