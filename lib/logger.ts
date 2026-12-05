import { isAppError } from "@/lib/errors/app-error";

type LogMeta = Record<string, string | number | boolean | null | undefined>;

/**
 * Structured server-side logging. Do not pass secrets, tokens, cookies or
 * full request bodies here.
 */
export function logServerError(scope: string, error: unknown, meta: LogMeta = {}): void {
  const payload = {
    level: "error",
    scope,
    time: new Date().toISOString(),
    code: isAppError(error) ? error.code : "UNHANDLED",
    message: error instanceof Error ? error.message : String(error),
    ...meta,
  };

  console.error(JSON.stringify(payload));
}

export function logServerWarning(scope: string, message: string, meta: LogMeta = {}): void {
  console.warn(JSON.stringify({ level: "warn", scope, time: new Date().toISOString(), message, ...meta }));
}
