import { NextResponse } from "next/server";
import { AppError, isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { LANGUAGES, type Language } from "@/types/app";

export function parseLanguage(value: string | null | undefined): Language {
  if (value && (LANGUAGES as readonly string[]).includes(value)) {
    return value as Language;
  }
  return "fr";
}

/** Best-effort language from Accept-Language, falls back to French. */
export function getRequestLanguage(request: Request): Language {
  const header = request.headers.get("accept-language") ?? "";
  for (const part of header.split(",")) {
    const tag = part.trim().slice(0, 2).toLowerCase();
    if ((LANGUAGES as readonly string[]).includes(tag)) return tag as Language;
  }
  return "fr";
}

export function jsonError(
  error: unknown,
  language: Language,
  scope: string,
  headers: Record<string, string> = {},
): NextResponse {
  const appError = isAppError(error)
    ? error
    : new AppError("INTERNAL_ERROR", {
        internalMessage: error instanceof Error ? error.message : String(error),
        cause: error,
      });

  logServerError(scope, error);

  const responseHeaders: Record<string, string> = {
    "Cache-Control": "no-store",
    ...headers,
  };

  if (appError.retryAfterSeconds) {
    responseHeaders["Retry-After"] = String(appError.retryAfterSeconds);
  }

  return NextResponse.json(
    {
      error: {
        code: appError.code,
        message: appError.messages[language],
        messages: appError.messages,
      },
    },
    { status: appError.status, headers: responseHeaders },
  );
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
