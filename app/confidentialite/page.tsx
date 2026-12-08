import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getRestaurantSettings } from "@/lib/services/settings";
import { parseLanguage } from "@/lib/http";
import { logServerError } from "@/lib/logger";
import type { Language } from "@/types/app";

export const dynamic = "force-dynamic";

const COPY: Record<
  Language,
  {
    title: string;
    intro: string;
    keptTitle: string;
    kept: string[];
    loyaltyTitle: string;
    loyalty: string;
    retentionTitle: string;
    retention: (days: number) => string;
    rightsTitle: string;
    rights: string;
    contact: string;
    back: string;
  }
> = {
  fr: {
    title: "Confidentialité",
    intro:
      "Tawla sert uniquement à prendre votre commande et à vous servir. Nous collectons le minimum.",
    keptTitle: "Ce que nous gardons",
    kept: [
      "Votre prénom, pour que le serveur apporte la bonne assiette.",
      "Le contenu de vos commandes et leur montant.",
      "Votre note et votre commentaire, si vous en laissez un.",
    ],
    loyaltyTitle: "Carte de fidélité (facultative)",
    loyalty:
      "Si vous l'acceptez, nous conservons uniquement votre numéro de téléphone sous forme hachée (illisible) et votre prénom, pour compter vos tampons. Vous pouvez refuser : votre commande fonctionne normalement.",
    retentionTitle: "Durée de conservation",
    retention: (days) =>
      `Les commandes sont supprimées automatiquement après ${days} jours. Les comptes de fidélité inactifs sont supprimés après la même durée.`,
    rightsTitle: "Vos droits",
    rights:
      "Vous pouvez demander l'export ou la suppression de vos données de fidélité : demandez au personnel, qui exécute la suppression depuis l'espace gérant. Aucun compte n'est créé et aucune donnée n'est revendue.",
    contact: "Pour toute question, parlez au personnel du café-restaurant.",
    back: "Retour au menu",
  },
  ar: {
    title: "الخصوصية",
    intro: "تستخدم طاولة فقط لتسجيل طلبك وتقديمه. نجمع الحد الأدنى من البيانات.",
    keptTitle: "ما نحتفظ به",
    kept: [
      "اسمك الأول، حتى يقدم النادل الطبق الصحيح.",
      "محتوى طلباتك ومبالغها.",
      "تقييمك وتعليقك إن كتبتهما.",
    ],
    loyaltyTitle: "بطاقة الولاء (اختيارية)",
    loyalty:
      "إذا وافقت، نحفظ رقم هاتفك بصيغة مشفرة (غير قابلة للقراءة) واسمك الأول فقط، لحساب الأختام. يمكنك الرفض: طلبك يعمل بشكل عادي.",
    retentionTitle: "مدة الاحتفاظ",
    retention: (days) => `تُحذف الطلبات تلقائياً بعد ${days} يوماً، وكذلك حسابات الولاء غير النشطة.`,
    rightsTitle: "حقوقك",
    rights:
      "يمكنك طلب تصدير أو حذف بيانات الولاء: اطلب من فريق العمل، وسينفذ الحذف من فضاء المسؤول. لا ننشئ حساباً ولا نبيع أي بيانات.",
    contact: "لأي سؤال، تحدث إلى فريق العمل.",
    back: "العودة إلى القائمة",
  },
  en: {
    title: "Privacy",
    intro: "Tawla only takes your order and serves you. We collect the bare minimum.",
    keptTitle: "What we keep",
    kept: [
      "Your first name, so the waiter brings the right plate.",
      "The content and amount of your orders.",
      "Your rating and comment, if you leave one.",
    ],
    loyaltyTitle: "Loyalty card (optional)",
    loyalty:
      "If you accept, we only store your phone number as a hash (unreadable) and your first name, to count your stamps. You can decline: your order works normally.",
    retentionTitle: "Retention",
    retention: (days) =>
      `Orders are deleted automatically after ${days} days. Inactive loyalty accounts are deleted after the same period.`,
    rightsTitle: "Your rights",
    rights:
      "You can ask for an export or deletion of your loyalty data: ask the staff, who run the deletion from the manager space. No account is created and no data is sold.",
    contact: "For any question, talk to the café-restaurant staff.",
    back: "Back to the menu",
  },
};

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const language = parseLanguage(lang);
  const copy = COPY[language];

  let retentionDays = 90;
  try {
    const supabase = await createClient();
    const settings = await getRestaurantSettings(supabase);
    retentionDays = settings.retentionDays;
  } catch (error) {
    // Showing the default is better than failing the page.
    logServerError("page.privacy.settings", error);
  }

  return (
    <main
      dir={language === "ar" ? "rtl" : "ltr"}
      className="mx-auto min-h-dvh max-w-2xl px-4 py-8"
    >
      <nav aria-label="Language" className="flex justify-end gap-1 rounded-lg bg-stone-200 p-1">
        {(["fr", "ar", "en"] as const).map((code) => (
          <Link
            key={code}
            href={`/confidentialite?lang=${code}`}
            className={`rounded-md px-3 py-1 text-xs font-semibold uppercase ${
              code === language ? "bg-white shadow-sm" : "text-stone-600"
            }`}
          >
            {code}
          </Link>
        ))}
      </nav>

      <h1 className="mt-6 text-2xl font-bold">{copy.title}</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">{copy.intro}</p>

      <section className="mt-6">
        <h2 className="text-lg font-bold">{copy.keptTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-stone-700">
          {copy.kept.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-bold">{copy.loyaltyTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-stone-700">{copy.loyalty}</p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-bold">{copy.retentionTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-stone-700">{copy.retention(retentionDays)}</p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-bold">{copy.rightsTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-stone-700">{copy.rights}</p>
        <p className="mt-2 text-sm text-stone-600">{copy.contact}</p>
      </section>

      <Link
        href="/"
        className="mt-8 inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-100"
      >
        {copy.back}
      </Link>
    </main>
  );
}
