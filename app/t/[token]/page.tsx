import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getMenuByToken } from "@/lib/services/menu";
import { parseLanguage } from "@/lib/http";
import { ClientMenu } from "@/components/client/ClientMenu";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const INVALID_COPY = {
  fr: {
    title: "QR code non reconnu",
    body: "Ce code ne correspond à aucune table active. Demandez de l'aide à votre serveur.",
  },
  ar: {
    title: "رمز QR غير معروف",
    body: "هذا الرمز لا يطابق أي طاولة نشطة. يرجى طلب المساعدة من النادل.",
  },
  en: {
    title: "Unrecognized QR code",
    body: "This code does not match an active table. Please ask a waiter for help.",
  },
} as const;

export default async function TablePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { token } = await params;
  const { lang } = await searchParams;
  // Explicit ?lang= wins, then the remembered cookie, then French.
  const cookieLanguage = (await cookies()).get("tawla_lang")?.value;
  const language = parseLanguage(lang ?? cookieLanguage ?? null);

  let menu = null;

  try {
    const supabase = await createClient();
    menu = await getMenuByToken(supabase, token, language);
  } catch (error) {
    logServerError("page.t.token", error);
  }

  if (!menu) {
    const copy = INVALID_COPY[language];
    return (
      <main
        dir={language === "ar" ? "rtl" : "ltr"}
        className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 px-6 text-center"
      >
        <h1 className="text-2xl font-bold">{copy.title}</h1>
        <p className="text-sm leading-6 text-stone-600">{copy.body}</p>
      </main>
    );
  }

  return <ClientMenu menu={menu} token={token} />;
}
