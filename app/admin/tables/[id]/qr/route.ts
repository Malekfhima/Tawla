import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fetchStaffRole } from "@/lib/auth/roles";
import { getTableForQr } from "@/lib/services/tables";
import { getSiteUrl } from "@/lib/env";
import { buildTableUrl, generateQrPng } from "@/lib/qr";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const idSchema = z.uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const role = await fetchStaffRole(supabase, user.id);
    if (role !== "admin") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const table = await getTableForQr(supabase, parsedId.data);
    if (!table) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const url = buildTableUrl(getSiteUrl(), table.token);
    const png = await generateQrPng(url);
    const download = new URL(request.url).searchParams.get("download") === "1";
    const filename = `tawla-table-${table.number}.png`;

    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      },
    });
  } catch (error) {
    logServerError("api.admin.qr", error);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
