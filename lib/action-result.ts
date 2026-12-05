import { AppError, isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import type { Language } from "@/types/app";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };

export function actionOk<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

/** Converts any thrown error into a safe, localized action result. */
export function actionError(
  error: unknown,
  scope: string,
  language: Language = "fr",
): ActionResult<never> {
  logServerError(scope, error);

  const appError = isAppError(error)
    ? error
    : new AppError("INTERNAL_ERROR", {
        internalMessage: error instanceof Error ? error.message : String(error),
        cause: error,
      });

  return {
    ok: false,
    code: appError.code,
    message: appError.messages[language],
  };
}
