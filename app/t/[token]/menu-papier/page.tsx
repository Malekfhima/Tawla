import { createClient } from "@/lib/supabase/server";
import { getMenuByToken } from "@/lib/services/menu";
import { parseLanguage } from "@/lib/http";
import { getSiteUrl } from "@/lib/env";
import { buildTableUrl, generateQrPng } from "@/lib/qr";
import { PrintButton } from "@/components/admin/PrintButton";
import { logServerError } from "@/lib/logger";
import type { Language } from "@/types/app";

export const dynamic = "force-dynamic";

const COPY: Record<
  Language,
  { title: string; scan: string; warning: string; allergens: string; diets: string }
> = {
  fr: {
    title: "Carte",
    scan: "Scannez pour commander depuis votre téléphone",
    warning: "Allergie sévère ? Demandez au personnel avant de commander.",
    allergens: "Contient",
    diets: "Convient",
  },
  ar: {
    title: "القائمة",
    scan: "امسح الرمز للطلب من هاتفك",
    warning: "حساسية شديدة؟ اسأل النادل قبل الطلب.",
    allergens: "يحتوي",
    diets: "مناسب",
  },
  en: {
    title: "Menu",
    scan: "Scan to order from your phone",
    warning: "Severe allergy? Ask the staff before ordering.",
    allergens: "Contains",
    diets: "Suitable",
  },
};

export default async function PaperMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { token } = await params;
  const { lang } = await searchParams;
  const language = parseLanguage(lang);
  const copy = COPY[language];

  let menu = null;
  let qr = "";

  try {
    const supabase = await createClient();
    menu = await getMenuByToken(supabase, token, language);
  } catch (error) {
    logServerError("page.paperMenu", error);
  }

  if (!menu) {
    return (
      <main className="mx-auto max-w-md px-6 py-16 text-center">
        <h1 className="text-xl font-bold">{copy.title}</h1>
        <p className="mt-2 text-sm text-stone-600">{copy.scan}</p>
      </main>
    );
  }

  try {
    const png = await generateQrPng(buildTableUrl(getSiteUrl(), token));
    qr = `data:image/png;base64,${png.toString("base64")}`;
  } catch (error) {
    logServerError("page.paperMenu.qr", error);
  }

  const money = (value: number) => `${value.toFixed(2)} ${menu.restaurant.currency}`;

  return (
    <main
      dir={language === "ar" ? "rtl" : "ltr"}
      className="mx-auto max-w-2xl bg-white px-6 py-8 text-stone-900 print:max-w-none print:px-0"
    >
      <header className="flex items-start justify-between gap-4 border-b-2 border-stone-900 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest">{menu.restaurant.name}</p>
          <h1 className="text-3xl font-bold">
            {copy.title} · {menu.table.number}
          </h1>
        </div>
        {qr && (
          <figure className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qr}
              alt={`QR ${copy.title} ${menu.table.number}`}
              width={112}
              height={112}
              className="h-24 w-24"
            />
            <figcaption className="mt-1 max-w-28 text-[10px] leading-tight">{copy.scan}</figcaption>
          </figure>
        )}
      </header>

      <div className="no-print mt-4">
        <PrintButton />
      </div>

      <div className="mt-6 space-y-7">
        {menu.categories.map((category) => (
          <section key={category.id} className="break-inside-avoid">
            <h2 className="border-b border-stone-300 pb-1 text-lg font-bold">{category.name}</h2>
            <ul className="mt-2 space-y-2">
              {category.items.map((item) => {
                const allergens = item.dietaryTags.filter((tag) => tag.kind === "allergen");
                const diets = item.dietaryTags.filter((tag) => tag.kind === "diet");
                return (
                  <li key={item.id} className="flex items-baseline justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      {item.description && (
                        <p className="text-xs text-stone-600">{item.description}</p>
                      )}
                      {allergens.length > 0 && (
                        <p className="text-[11px] text-amber-900">
                          {copy.allergens} : {allergens.map((tag) => tag.name).join(", ")}
                        </p>
                      )}
                      {diets.length > 0 && (
                        <p className="text-[11px] text-emerald-800">
                          {copy.diets} : {diets.map((tag) => tag.name).join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold">{money(item.price)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-8 border-t border-stone-300 pt-3 text-xs font-semibold text-amber-900">
        {copy.warning}
      </p>
    </main>
  );
}
