import type { ZodError } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createOrder } from "@/lib/services/orders";
import { createOrderSchema } from "@/lib/validators/order";
import { AppError } from "@/lib/errors/app-error";
import { getRequestLanguage, jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

function errorCodeForValidation(error: ZodError): "INVALID_QUANTITY" | "INVALID_NAME" | "INVALID_ITEMS" | "INVALID_INPUT" {
  const path = error.issues[0]?.path.join(".") ?? "";

  if (path.includes("quantity")) return "INVALID_QUANTITY";
  if (path.includes("person")) return "INVALID_NAME";
  if (path === "items" || path.startsWith("items.")) return "INVALID_ITEMS";
  return "INVALID_INPUT";
}

export async function POST(request: Request): Promise<Response> {
  const language = getRequestLanguage(request);

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("INVALID_INPUT", { internalMessage: "Malformed JSON body" });
    }

    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(errorCodeForValidation(parsed.error), {
        internalMessage: parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
    }

    const supabase = await createClient();
    const orderId = await createOrder(supabase, parsed.data);

    return jsonOk({ orderId, status: "new" }, 201);
  } catch (error) {
    return jsonError(error, language, "api.orders.POST");
  }
}
