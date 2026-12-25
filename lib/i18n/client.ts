import type { Language, OrderStatus } from "@/types/app";

/**
 * Client-facing strings. French is the reference: any missing language falls
 * back to `CLIENT_COPY.fr` (see `getClientCopy`).
 */
export interface ClientCopy {
  yourName: string;
  namePlaceholder: string;
  privacy: string;
  menu: string;
  cart: string;
  emptyCart: string;
  note: string;
  notePlaceholder: string;
  total: string;
  send: string;
  sending: string;
  add: string;
  remove: string;
  modify: string;
  reviewTitle: string;
  reviewHint: string;
  backToMenu: string;
  orderSent: string;
  orderLabel: string;
  liveStatus: string;
  status: Record<OrderStatus, string>;
  dishes: string;
  dishReady: string;
  dishPending: string;
  sharedDish: string;
  forTable: string;
  sharedHint: string;
  unavailable: string;
  items: (count: number) => string;
  nameRequired: string;
  genericError: string;
  retry: string;
  table: string;
  eta: (minutes: number) => string;
  readyAnnouncement: string;
  cancelOrder: string;
  cancelling: string;
  cancelHint: string;
  cancelledByYou: string;
  offline: string;
  loyaltyTitle: string;
  loyaltyReward: (threshold: number) => string;
  loyaltyConsent: string;
  loyaltyPhone: string;
  loyaltyStamps: (stamps: number, threshold: number) => string;
  loyaltyUnavailable: string;
  privacyLink: string;
  filtersTitle: string;
  filtersHint: string;
  allergenWarning: string;
  contains: (name: string) => string;
  suitable: (name: string) => string;
  noResult: string;
  simpleMode: string;
  simpleOn: string;
  simpleOff: string;
  guideTitle: string;
  guideSteps: [string, string, string];
  guideStart: string;
  paperMenu: string;
  searchPlaceholder: string;
  searchLabel: string;
  clearSearch: string;
  categoriesTitle: string;
  allCategories: string;
  dietsTitle: string;
  viewDish: string;
  close: string;
  addToCart: string;
  updateCart: string;
  etaSoon: string;
  loyaltyPhoneInvalid: string;
  tools: string;
}

const FR: ClientCopy = {
  yourName: "Votre prénom",
  namePlaceholder: "Ex. Amira",
  privacy: "Nous gardons seulement votre prénom pour la commande.",
  menu: "La carte",
  cart: "Votre panier",
  emptyCart: "Ajoutez des plats depuis la carte.",
  note: "Remarque pour la cuisine (optionnel)",
  notePlaceholder: "Sans oignons, pain bien grillé…",
  total: "Total",
  send: "Envoyer la commande",
  sending: "Envoi…",
  add: "Ajouter",
  remove: "Retirer",
  modify: "Modifier",
  reviewTitle: "Vérifiez votre commande",
  reviewHint: "Rien n'est encore envoyé. Vous pouvez revenir en arrière.",
  backToMenu: "Commander autre chose",
  orderSent: "Commande reçue",
  orderLabel: "Commande",
  liveStatus: "Suivi en direct",
  status: {
    new: "Reçue en cuisine",
    preparing: "En préparation",
    ready: "Prête à servir",
    served: "Servie",
    cancelled: "Annulée",
  },
  dishes: "Vos plats",
  dishReady: "Prête",
  dishPending: "En préparation",
  sharedDish: "Pour la table",
  forTable: "Pour la table",
  sharedHint: "Les plats « pour la table » sont partagés avec vos voisins.",
  unavailable: "Indisponible",
  items: (count) => `${count} article${count > 1 ? "s" : ""}`,
  nameRequired: "Indiquez votre prénom (1 à 40 caractères).",
  genericError: "Envoi impossible. Vérifiez votre connexion puis réessayez.",
  retry: "Réessayer",
  table: "Table",
  eta: (minutes) => `Prêt dans environ ${minutes} min`,
  readyAnnouncement: "Votre commande est prête, un serveur l'apporte.",
  cancelOrder: "Annuler ma commande",
  cancelling: "Annulation…",
  cancelHint: "Possible tant que la cuisine ne l'a pas commencée.",
  cancelledByYou: "Cette commande a été annulée.",
  offline: "Connexion perdue. Nous réessayons automatiquement.",
  loyaltyTitle: "Carte de fidélité (facultatif)",
  loyaltyReward: (threshold) => `1 boisson offerte après ${threshold} commandes.`,
  loyaltyConsent: "J'accepte que mon numéro soit conservé sous forme hachée.",
  loyaltyPhone: "Numéro de téléphone",
  loyaltyStamps: (stamps, threshold) => `Tampon ${stamps}/${threshold} enregistré.`,
  loyaltyUnavailable: "Fidélité momentanément indisponible.",
  privacyLink: "Confidentialité",
  filtersTitle: "Allergènes et régimes",
  filtersHint: "Touchez un allergène pour masquer les plats qui en contiennent.",
  allergenWarning: "Allergie sévère ? Demandez au personnel avant de commander.",
  contains: (name) => `Contient : ${name}`,
  suitable: (name) => `Convient : ${name}`,
  noResult: "Aucun plat ne correspond à ce filtre.",
  simpleMode: "Mode simple",
  simpleOn: "Mode simple activé",
  simpleOff: "Mode simple désactivé",
  guideTitle: "Commander en 3 étapes",
  guideSteps: [
    "Choisissez vos plats et ajoutez-les au panier.",
    "Vérifiez votre prénom, votre note et le total.",
    "Envoyez : suivez la préparation et appelez le serveur si besoin.",
  ],
  guideStart: "J'ai compris",
  paperMenu: "Menu papier",
  searchPlaceholder: "Rechercher un plat…",
  searchLabel: "Rechercher un plat",
  clearSearch: "Effacer",
  categoriesTitle: "Catégories",
  allCategories: "Tout",
  dietsTitle: "Régimes",
  viewDish: "Voir le plat",
  close: "Fermer",
  addToCart: "Ajouter au panier",
  updateCart: "Mettre à jour",
  etaSoon: "Encore quelques instants…",
  loyaltyPhoneInvalid: "Numéro invalide : 8 à 15 chiffres.",
  tools: "Options",
};

const AR: ClientCopy = {
  yourName: "اسمك",
  namePlaceholder: "مثال: أميرة",
  privacy: "نحتفظ باسمك فقط من أجل الطلب.",
  menu: "القائمة",
  cart: "سلتك",
  emptyCart: "أضف أطباقاً من القائمة.",
  note: "ملاحظة للمطبخ (اختياري)",
  notePlaceholder: "بدون بصل، خبز محمص…",
  total: "المجموع",
  send: "إرسال الطلب",
  sending: "جارٍ الإرسال…",
  add: "إضافة",
  remove: "حذف",
  modify: "تعديل",
  reviewTitle: "راجع طلبك",
  reviewHint: "لم يتم الإرسال بعد. يمكنك الرجوع.",
  backToMenu: "طلب شيء آخر",
  orderSent: "تم استلام الطلب",
  orderLabel: "طلب",
  liveStatus: "المتابعة المباشرة",
  status: {
    new: "تم الاستلام في المطبخ",
    preparing: "قيد التحضير",
    ready: "جاهز للتقديم",
    served: "تم التقديم",
    cancelled: "ملغى",
  },
  dishes: "أطباقك",
  dishReady: "جاهز",
  dishPending: "قيد التحضير",
  sharedDish: "للطاولة",
  forTable: "للطاولة",
  sharedHint: "الأطباق «للطاولة» تُشارك مع رفاقك.",
  unavailable: "غير متوفر",
  items: (count) => `${count} عناصر`,
  nameRequired: "أدخل اسمك (من 1 إلى 40 حرفاً).",
  genericError: "تعذر الإرسال. تحقق من اتصالك ثم أعد المحاولة.",
  retry: "إعادة المحاولة",
  table: "طاولة",
  eta: (minutes) => `جاهز خلال حوالي ${minutes} دقيقة`,
  readyAnnouncement: "طلبك جاهز، سيجلبه النادل.",
  cancelOrder: "إلغاء طلبي",
  cancelling: "جارٍ الإلغاء…",
  cancelHint: "ممكن ما دام المطبخ لم يبدأ التحضير.",
  cancelledByYou: "تم إلغاء هذا الطلب.",
  offline: "انقطع الاتصال. سنعيد المحاولة تلقائياً.",
  loyaltyTitle: "بطاقة الولاء (اختياري)",
  loyaltyReward: (threshold) => `مشروب مجاني بعد ${threshold} طلبات.`,
  loyaltyConsent: "أوافق على حفظ رقمي بصيغة مشفرة.",
  loyaltyPhone: "رقم الهاتف",
  loyaltyStamps: (stamps, threshold) => `تم تسجيل ختم ${stamps}/${threshold}.`,
  loyaltyUnavailable: "برنامج الولاء غير متاح حالياً.",
  privacyLink: "الخصوصية",
  filtersTitle: "الحساسية والأنظمة الغذائية",
  filtersHint: "اضغط على مادة حساسية لإخفاء الأطباق التي تحتوي عليها.",
  allergenWarning: "حساسية شديدة؟ اسأل النادل قبل الطلب.",
  contains: (name) => `يحتوي: ${name}`,
  suitable: (name) => `مناسب: ${name}`,
  noResult: "لا يوجد طبق مطابق لهذا الفلتر.",
  simpleMode: "الوضع المبسط",
  simpleOn: "تم تفعيل الوضع المبسط",
  simpleOff: "تم إيقاف الوضع المبسط",
  guideTitle: "اطلب في 3 خطوات",
  guideSteps: [
    "اختر أطباقك وأضفها إلى السلة.",
    "تحقق من اسمك وملاحظتك والمجموع.",
    "أرسل الطلب وتابعه، واطلب النادل عند الحاجة.",
  ],
  guideStart: "فهمت",
  paperMenu: "القائمة الورقية",
  searchPlaceholder: "ابحث عن طبق…",
  searchLabel: "البحث عن طبق",
  clearSearch: "مسح",
  categoriesTitle: "الفئات",
  allCategories: "الكل",
  dietsTitle: "الأنظمة الغذائية",
  viewDish: "عرض الطبق",
  close: "إغلاق",
  addToCart: "أضف إلى السلة",
  updateCart: "تحديث السلة",
  etaSoon: "لحظات قليلة…",
  loyaltyPhoneInvalid: "رقم غير صالح: من 8 إلى 15 رقماً.",
  tools: "خيارات",
};

const EN: ClientCopy = {
  yourName: "Your first name",
  namePlaceholder: "e.g. Amira",
  privacy: "We only keep your first name for the order.",
  menu: "Menu",
  cart: "Your cart",
  emptyCart: "Add dishes from the menu.",
  note: "Kitchen note (optional)",
  notePlaceholder: "No onions, extra toasted bread…",
  total: "Total",
  send: "Send order",
  sending: "Sending…",
  add: "Add",
  remove: "Remove",
  modify: "Edit",
  reviewTitle: "Check your order",
  reviewHint: "Nothing has been sent yet. You can go back.",
  backToMenu: "Order something else",
  orderSent: "Order received",
  orderLabel: "Order",
  liveStatus: "Live status",
  status: {
    new: "Received in kitchen",
    preparing: "Preparing",
    ready: "Ready to serve",
    served: "Served",
    cancelled: "Cancelled",
  },
  dishes: "Your dishes",
  dishReady: "Ready",
  dishPending: "Preparing",
  sharedDish: "For the table",
  forTable: "For the table",
  sharedHint: "“For the table” dishes are shared with your neighbours.",
  unavailable: "Unavailable",
  items: (count) => `${count} item${count > 1 ? "s" : ""}`,
  nameRequired: "Enter your first name (1 to 40 characters).",
  genericError: "Could not send. Check your connection and try again.",
  retry: "Retry",
  table: "Table",
  eta: (minutes) => `Ready in about ${minutes} min`,
  readyAnnouncement: "Your order is ready, a waiter is bringing it.",
  cancelOrder: "Cancel my order",
  cancelling: "Cancelling…",
  cancelHint: "Possible until the kitchen starts it.",
  cancelledByYou: "This order was cancelled.",
  offline: "Connection lost. Retrying automatically.",
  loyaltyTitle: "Loyalty card (optional)",
  loyaltyReward: (threshold) => `1 free drink after ${threshold} orders.`,
  loyaltyConsent: "I agree that my number is stored as a hash.",
  loyaltyPhone: "Phone number",
  loyaltyStamps: (stamps, threshold) => `Stamp ${stamps}/${threshold} saved.`,
  loyaltyUnavailable: "Loyalty is temporarily unavailable.",
  privacyLink: "Privacy",
  filtersTitle: "Allergens and diets",
  filtersHint: "Tap an allergen to hide dishes that contain it.",
  allergenWarning: "Severe allergy? Ask the staff before ordering.",
  contains: (name) => `Contains: ${name}`,
  suitable: (name) => `Suitable: ${name}`,
  noResult: "No dish matches this filter.",
  simpleMode: "Simple mode",
  simpleOn: "Simple mode on",
  simpleOff: "Simple mode off",
  guideTitle: "Order in 3 steps",
  guideSteps: [
    "Choose your dishes and add them to the cart.",
    "Check your first name, note and total.",
    "Send it, follow preparation and call a waiter if needed.",
  ],
  guideStart: "Got it",
  paperMenu: "Paper menu",
  searchPlaceholder: "Search a dish…",
  searchLabel: "Search a dish",
  clearSearch: "Clear",
  categoriesTitle: "Categories",
  allCategories: "All",
  dietsTitle: "Diets",
  viewDish: "View dish",
  close: "Close",
  addToCart: "Add to cart",
  updateCart: "Update cart",
  etaSoon: "Any moment now…",
  loyaltyPhoneInvalid: "Invalid number: 8 to 15 digits.",
  tools: "Options",
};

export const CLIENT_COPY: Record<Language, ClientCopy> = {
  fr: FR,
  ar: AR,
  en: EN,
};

/** Missing language or translation falls back to French, then to the key value. */
export function getClientCopy(language: Language): ClientCopy {
  return CLIENT_COPY[language] ?? CLIENT_COPY.fr;
}
