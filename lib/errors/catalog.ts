import type { Language } from "@/types/app";

export type LocalizedMessages = Record<Language, string>;

export const ERROR_CATALOG = {
  INVALID_INPUT: {
    status: 400,
    messages: {
      fr: "Vérifiez les informations envoyées.",
      ar: "يرجى التحقق من المعلومات المرسلة.",
      en: "Please check the information you submitted.",
    },
  },
  INVALID_TABLE: {
    status: 404,
    messages: {
      fr: "Ce QR code ne correspond à aucune table. Demandez de l'aide à un serveur.",
      ar: "رمز QR هذا لا يطابق أي طاولة. يرجى طلب المساعدة من النادل.",
      en: "This QR code does not match any table. Please ask a waiter for help.",
    },
  },
  TABLE_INACTIVE: {
    status: 409,
    messages: {
      fr: "Cette table n'est pas encore ouverte. Demandez au personnel de l'ouvrir.",
      ar: "هذه الطاولة غير مفتوحة بعد. يرجى طلب المساعدة من النادل.",
      en: "This table is not open yet. Please ask the staff to open it.",
    },
  },
  INVALID_NAME: {
    status: 400,
    messages: {
      fr: "Indiquez un prénom valide (1 à 40 caractères).",
      ar: "أدخل اسماً صالحاً (من 1 إلى 40 حرفاً).",
      en: "Enter a valid first name (1 to 40 characters).",
    },
  },
  INVALID_ITEMS: {
    status: 400,
    messages: {
      fr: "Votre commande est vide ou contient trop d'articles.",
      ar: "طلبك فارغ أو يحتوي على عناصر كثيرة جداً.",
      en: "Your order is empty or contains too many items.",
    },
  },
  INVALID_QUANTITY: {
    status: 400,
    messages: {
      fr: "Les quantités doivent être comprises entre 1 et 20.",
      ar: "يجب أن تكون الكميات بين 1 و20.",
      en: "Quantities must be between 1 and 20.",
    },
  },
  ITEM_UNAVAILABLE: {
    status: 409,
    messages: {
      fr: "Un plat de votre commande n'est plus disponible. Retirez-le puis réessayez.",
      ar: "أحد الأطباق في طلبك غير متوفر حالياً. احذفه ثم أعد المحاولة.",
      en: "One of the dishes in your order is no longer available. Remove it and try again.",
    },
  },
  RATE_LIMITED: {
    status: 429,
    messages: {
      fr: "Trop de commandes envoyées. Patientez une minute avant de réessayer.",
      ar: "تم إرسال طلبات كثيرة. انتظر دقيقة ثم أعد المحاولة.",
      en: "Too many orders sent. Please wait a minute and try again.",
    },
  },
  INVALID_SERVICE_TYPE: {
    status: 400,
    messages: {
      fr: "Ce type de demande n'est pas reconnu.",
      ar: "نوع الطلب هذا غير معروف.",
      en: "This request type is not recognized.",
    },
  },
  SERVICE_RATE_LIMITED: {
    status: 429,
    messages: {
      fr: "Trop de demandes envoyées. Patientez quelques minutes avant de réessayer.",
      ar: "تم إرسال طلبات كثيرة. انتظر بضع دقائق ثم أعد المحاولة.",
      en: "Too many requests sent. Please wait a few minutes and try again.",
    },
  },
  SERVICE_REQUEST_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Cette demande a déjà été traitée ou n'existe plus.",
      ar: "تمت معالجة هذا الطلب مسبقاً أو لم يعد موجوداً.",
      en: "This request was already handled or no longer exists.",
    },
  },
  ORDER_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Commande introuvable.",
      ar: "الطلب غير موجود.",
      en: "Order not found.",
    },
  },
  ORDER_ITEM_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Ce plat n'appartient plus à une commande active.",
      ar: "هذا الطبق لم يعد ضمن طلب نشط.",
      en: "This dish is no longer part of an active order.",
    },
  },
  ORDER_NOT_SERVED: {
    status: 409,
    messages: {
      fr: "Vous pourrez évaluer le service dès que la commande sera servie.",
      ar: "يمكنك تقييم الخدمة بعد تقديم الطلب.",
      en: "You can rate the service once the order has been served.",
    },
  },
  ALREADY_RATED: {
    status: 409,
    messages: {
      fr: "Cette commande a déjà été évaluée.",
      ar: "تم تقييم هذا الطلب مسبقاً.",
      en: "This order has already been rated.",
    },
  },
  INVALID_RATING: {
    status: 400,
    messages: {
      fr: "Choisissez une note entre 1 et 5 étoiles.",
      ar: "اختر تقييماً من 1 إلى 5 نجوم.",
      en: "Choose a rating between 1 and 5 stars.",
    },
  },
  TABLE_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Table introuvable.",
      ar: "الطاولة غير موجودة.",
      en: "Table not found.",
    },
  },
  UNAUTHORIZED: {
    status: 401,
    messages: {
      fr: "Vous devez être connecté.",
      ar: "يجب تسجيل الدخول.",
      en: "You must be signed in.",
    },
  },
  FORBIDDEN: {
    status: 403,
    messages: {
      fr: "Vous n'avez pas les droits nécessaires.",
      ar: "ليست لديك الصلاحيات اللازمة.",
      en: "You do not have the required permissions.",
    },
  },
  INVALID_CREDENTIALS: {
    status: 401,
    messages: {
      fr: "Email ou mot de passe incorrect.",
      ar: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      en: "Incorrect email or password.",
    },
  },
  NO_STAFF_ACCESS: {
    status: 403,
    messages: {
      fr: "Ce compte n'a pas accès au personnel. Contactez le gérant.",
      ar: "هذا الحساب لا يملك صلاحية الوصول إلى فريق العمل. اتصل بالمسؤول.",
      en: "This account has no staff access. Contact the manager.",
    },
  },
  INVALID_STATUS_TRANSITION: {
    status: 409,
    messages: {
      fr: "Cette transition de statut n'est pas autorisée.",
      ar: "تغيير الحالة هذا غير مسموح به.",
      en: "This status transition is not allowed.",
    },
  },
  ORDER_NOT_CANCELLABLE: {
    status: 409,
    messages: {
      fr: "Cette commande ne peut plus être annulée : la cuisine l'a déjà prise en charge. Appelez un serveur.",
      ar: "لم يعد من الممكن إلغاء هذا الطلب: المطبخ بدأ تحضيره. يرجى نداء النادل.",
      en: "This order can no longer be cancelled: the kitchen already started it. Please call a waiter.",
    },
  },
  ORDER_NOT_EDITABLE: {
    status: 409,
    messages: {
      fr: "Cette commande ne peut plus être modifiée : la cuisine l'a déjà prise en charge.",
      ar: "لم يعد من الممكن تعديل هذا الطلب: المطبخ بدأ تحضيره.",
      en: "This order can no longer be edited: the kitchen already started it.",
    },
  },
  INVALID_REASON: {
    status: 400,
    messages: {
      fr: "Indiquez un motif d'annulation (3 à 200 caractères).",
      ar: "أدخل سبباً للإلغاء (من 3 إلى 200 حرف).",
      en: "Enter a cancellation reason (3 to 200 characters).",
    },
  },
  INVALID_PAYMENT_METHOD: {
    status: 400,
    messages: {
      fr: "Choisissez un mode de paiement : espèces ou carte.",
      ar: "اختر طريقة الدفع: نقداً أو بالبطاقة.",
      en: "Choose a payment method: cash or card.",
    },
  },
  SESSION_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Aucune addition en cours pour cette table.",
      ar: "لا يوجد حساب مفتوح لهذه الطاولة.",
      en: "No open bill for this table.",
    },
  },
  SESSION_CLOSED: {
    status: 409,
    messages: {
      fr: "Cette table est déjà close. Ouvrez une nouvelle addition.",
      ar: "تم إغلاق هذه الطاولة بالفعل.",
      en: "This table is already closed.",
    },
  },
  SESSION_NOT_SETTLED: {
    status: 409,
    messages: {
      fr: "Il reste un montant à encaisser avant de clore la table.",
      ar: "لا يزال هناك مبلغ يجب تحصيله قبل إغلاق الطاولة.",
      en: "An amount is still unpaid before closing the table.",
    },
  },
  AMOUNT_EXCEEDS_BALANCE: {
    status: 409,
    messages: {
      fr: "Le montant dépasse ce qui reste à payer.",
      ar: "المبلغ يتجاوز ما تبقى دفعه.",
      en: "The amount exceeds the remaining balance.",
    },
  },
  INVALID_AMOUNT: {
    status: 400,
    messages: {
      fr: "Montant invalide : indiquez un montant positif.",
      ar: "مبلغ غير صالح: أدخل مبلغاً موجباً.",
      en: "Invalid amount: enter a positive value.",
    },
  },
  INVALID_PARTS: {
    status: 400,
    messages: {
      fr: "Indiquez entre 2 et 50 parts.",
      ar: "أدخل بين 2 و50 حصة.",
      en: "Enter between 2 and 50 shares.",
    },
  },
  INVALID_SPLIT_MODE: {
    status: 400,
    messages: {
      fr: "Mode de partage inconnu.",
      ar: "طريقة تقسيم غير معروفة.",
      en: "Unknown split mode.",
    },
  },
  ORDER_NOT_IN_SESSION: {
    status: 404,
    messages: {
      fr: "Cette commande n'appartient pas à l'addition en cours.",
      ar: "هذا الطلب لا ينتمي إلى الحساب الحالي.",
      en: "This order is not part of the current bill.",
    },
  },
  INVALID_PHONE: {
    status: 400,
    messages: {
      fr: "Numéro de téléphone invalide (8 à 15 chiffres).",
      ar: "رقم هاتف غير صالح (من 8 إلى 15 رقماً).",
      en: "Invalid phone number (8 to 15 digits).",
    },
  },
  LOYALTY_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Aucun compte fidélité pour ce numéro.",
      ar: "لا يوجد حساب ولاء لهذا الرقم.",
      en: "No loyalty account for this number.",
    },
  },
  NO_REWARD_AVAILABLE: {
    status: 409,
    messages: {
      fr: "Aucune récompense disponible pour ce compte.",
      ar: "لا توجد مكافأة متاحة لهذا الحساب.",
      en: "No reward available on this account.",
    },
  },
  LOYALTY_ALREADY_CREDITED: {
    status: 409,
    messages: {
      fr: "Cette commande a déjà été comptée pour la fidélité.",
      ar: "تم احتساب هذا الطلب مسبقاً في برنامج الولاء.",
      en: "This order was already counted for loyalty.",
    },
  },
  LOYALTY_UNAVAILABLE: {
    status: 503,
    messages: {
      fr: "La fidélité est momentanément indisponible. Votre commande reste valable.",
      ar: "برنامج الولاء غير متاح حالياً. طلبك ما زال صالحاً.",
      en: "Loyalty is temporarily unavailable. Your order is still valid.",
    },
  },
  INVALID_SIGNATURE: {
    status: 401,
    messages: {
      fr: "Signature de paiement invalide.",
      ar: "توقيع الدفع غير صالح.",
      en: "Invalid payment signature.",
    },
  },
  SERVICE_KEY_MISSING: {
    status: 500,
    messages: {
      fr: "Gestion des comptes indisponible : la clé serveur SUPABASE_SECRET_KEY n'est pas configurée.",
      ar: "إدارة الحسابات غير متاحة: المفتاح الخادم SUPABASE_SECRET_KEY غير مهيأ.",
      en: "Account management unavailable: the server key SUPABASE_SECRET_KEY is not configured.",
    },
  },
  STAFF_EMAIL_EXISTS: {
    status: 409,
    messages: {
      fr: "Un compte existe déjà avec cet email.",
      ar: "يوجد حساب بهذا البريد الإلكتروني.",
      en: "An account already exists with this email.",
    },
  },
  STAFF_NOT_FOUND: {
    status: 404,
    messages: {
      fr: "Ce compte n'existe plus.",
      ar: "هذا الحساب لم يعد موجوداً.",
      en: "This account no longer exists.",
    },
  },
  LAST_ADMIN: {
    status: 409,
    messages: {
      fr: "Impossible de retirer le dernier administrateur.",
      ar: "لا يمكن إزالة آخر مسؤول.",
      en: "The last administrator cannot be removed.",
    },
  },
  FILE_TOO_LARGE: {
    status: 413,
    messages: {
      fr: "L'image dépasse 2 Mo.",
      ar: "حجم الصورة يتجاوز 2 ميغابايت.",
      en: "The image exceeds 2 MB.",
    },
  },
  UNSUPPORTED_FILE_TYPE: {
    status: 415,
    messages: {
      fr: "Format d'image non supporté. Utilisez JPEG, PNG ou WebP.",
      ar: "صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP.",
      en: "Unsupported image format. Use JPEG, PNG or WebP.",
    },
  },
  UPLOAD_FAILED: {
    status: 502,
    messages: {
      fr: "L'envoi de l'image a échoué. Réessayez.",
      ar: "فشل إرسال الصورة. أعد المحاولة.",
      en: "Image upload failed. Please try again.",
    },
  },
  DUPLICATE_TABLE: {
    status: 409,
    messages: {
      fr: "Ce numéro de table existe déjà.",
      ar: "رقم الطاولة هذا موجود مسبقاً.",
      en: "This table number already exists.",
    },
  },
  QR_GENERATION_FAILED: {
    status: 500,
    messages: {
      fr: "Impossible de générer le QR code.",
      ar: "تعذر إنشاء رمز QR.",
      en: "Could not generate the QR code.",
    },
  },
  INTERNAL_ERROR: {
    status: 500,
    messages: {
      fr: "Une erreur inattendue est survenue. Réessayez dans un instant.",
      ar: "حدث خطأ غير متوقع. أعد المحاولة بعد قليل.",
      en: "An unexpected error occurred. Please try again shortly.",
    },
  },
} as const satisfies Record<
  string,
  { status: number; messages: LocalizedMessages }
>;

export type ErrorCode = keyof typeof ERROR_CATALOG;
