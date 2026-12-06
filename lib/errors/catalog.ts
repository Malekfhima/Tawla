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
