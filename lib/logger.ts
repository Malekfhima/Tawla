import { isAppError } from "@/lib/errors/app-error";

type LogMeta = Record<string, string | number | boolean | null | undefined>;

/**
 * Structured server-side logging. Do not pass secrets, tokens, cookies or
 * full request bodies here.
 */
function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null) {
    // PostgREST errors are plain objects: keep their message/code visible.
    const candidate = error as { message?: unknown; code?: unknown; details?: unknown };
    const parts = [candidate.message, candidate.code, candidate.details]
      .filter((part): part is string => typeof part === "string" && part.length > 0)
      .join(" · ");
    if (parts.length > 0) return parts;
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
  return String(error);
}

export function logServerError(scope: string, error: unknown, meta: LogMeta = {}): void {
  const payload = {
    level: "error",
    scope,
    time: new Date().toISOString(),
    code: isAppError(error) ? error.code : "UNHANDLED",
    message: describe(error),
    ...meta,
  };

  console.error(JSON.stringify(payload));
}

export function logServerWarning(scope: string, message: string, meta: LogMeta = {}): void {
  console.warn(JSON.stringify({ level: "warn", scope, time: new Date().toISOString(), message, ...meta }));
}
