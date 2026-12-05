import { Language, DishCategory, OrderStatus, SpiceLevel } from './types';

export const UI_TEXT: Record<
  Language,
  {
    brand: string;
    subtitle: string;
    tableLabel: string;
    orderingAt: string;
    directKitchen: string;
    yourName: string;
    namePlaceholder: string;
    nameHint: string;
    viewMenu: string;
    welcomeFooter: string;
    myTable: string;
    searchPlaceholder: string;
    all: string;
    categories: Record<DishCategory, string>;
    sectionTitles: Record<DishCategory, string>;
    badges: {
      popular: string;
      gluten_free: string;
      spicy: string;
      vegetarian: string;
    };
    outOfStockBadge: string;
    unavailableTonight: string;
    viewCart: string;
    itemsCount: (n: number) => string;
    allergensLabel: string;
    spiceLevelLabel: string;
    required: string;
    spiceOptions: Record<SpiceLevel, string>;
    supplementsOptional: string;
    kitchenNote: string;
    kitchenNotePlaceholder: string;
    add: string;
    yourCart: string;
    remove: string;
    orderRemark: string;
    orderRemarkPlaceholder: string;
    subtotal: string;
    tableService: string;
    included: string;
    totalToPay: string;
    sendOrder: string;
    emptyCartTitle: string;
    emptyCartDesc: string;
    backToMenu: string;
    orderLabel: string;
    sentToKitchen: string;
    thankYou: (name: string) => string;
    trackingDescPrefix: string;
    trackingDescMid: string;
    estimatedTime: string;
    liveStatus: string;
    step1: string;
    step2: string;
    step3: string;
    inProgress: string;
    upcoming: string;
    done: string;
    yourOrder: string;
    total: string;
    viewFullTable: (t: number) => string;
    orderMore: string;
    guestsConnected: (n: number) => string;
    liveLabel: string;
    youLabel: string;
    tableTotal: (t: number) => string;
    guestsSummary: (items: number, guests: number) => string;
    callWaiter: string;
    waiterCalled: string;
    statusNames: Record<OrderStatus, string>;
    specialStatesTitle: string;
    specialStatesDesc: string;
    kitchenClosedTitle: string;
    kitchenClosedDesc: string;
    offlineTitle: string;
    offlineDesc: string;
    retry: string;
    sendErrorTitle: string;
    sendErrorDesc: string;
    resend: string;
    invalidQrTitle: string;
    invalidQrDesc: string;
    chooseTable: string;
    clientFlowTitle: string;
    noResults: string;
  }
> = {
  fr: {
    brand: 'Tawla',
    subtitle: "Café-Restaurant · M'saken",
    tableLabel: 'Table',
    orderingAt: 'Vous commandez à la',
    directKitchen: 'Direct cuisine',
    yourName: 'Votre prénom',
    namePlaceholder: 'Ex. Amira, Youssef...',
    nameHint: 'Pratique si plusieurs personnes commandent à la même table.',
    viewMenu: 'Voir le menu',
    welcomeFooter: 'Sans application · Paiement à table ou au comptoir',
    myTable: 'Ma table',
    searchPlaceholder: 'Rechercher un plat, café, dessert...',
    all: 'Tous',
    categories: {
      entrees: 'Entrées',
      plats: 'Plats',
      cafes: 'Cafés & Thés',
      desserts: 'Desserts',
    },
    sectionTitles: {
      entrees: 'Entrées & Partage',
      plats: 'Plats Signature',
      cafes: 'Cafés, Thés & Fraîcheur',
      desserts: 'Douceurs Tunisiennes',
    },
    badges: {
      popular: 'Populaire',
      gluten_free: 'Sans gluten',
      spicy: 'Épicé',
      vegetarian: 'Végétarien',
    },
    outOfStockBadge: 'Victime de son succès',
    unavailableTonight: 'Indisponible ce soir',
    viewCart: 'Voir mon panier',
    itemsCount: (n) => `${n} article${n > 1 ? 's' : ''}`,
    allergensLabel: 'Allergènes :',
    spiceLevelLabel: "Niveau d'épice",
    required: 'Obligatoire',
    spiceOptions: { doux: 'Doux', moyen: 'Moyen', fort: 'Fort' },
    supplementsOptional: 'Suppléments (optionnel)',
    kitchenNote: 'Note pour la cuisine',
    kitchenNotePlaceholder: 'Ex. sans oignons, pain bien grillé...',
    add: 'Ajouter',
    yourCart: 'Votre panier',
    remove: 'Retirer',
    orderRemark: 'Remarque pour la commande',
    orderRemarkPlaceholder: 'Ex. servir les entrées en même temps, eau fraîche...',
    subtotal: 'Sous-total',
    tableService: 'Service à table',
    included: 'Inclus',
    totalToPay: 'Total à payer',
    sendOrder: 'Envoyer la commande',
    emptyCartTitle: 'Votre panier est vide',
    emptyCartDesc: 'Ajoutez des plats ou boissons depuis la carte pour envoyer votre commande en cuisine.',
    backToMenu: 'Retour au menu',
    orderLabel: 'Commande',
    sentToKitchen: 'Envoyée en cuisine',
    thankYou: (name) => `Merci ${name} !`,
    trackingDescPrefix: 'Votre commande pour la',
    trackingDescMid: 'est bien arrivée en cuisine. Temps estimé :',
    estimatedTime: '12–15 min',
    liveStatus: 'Statut en direct',
    step1: '1. Reçue en cuisine',
    step2: '2. En préparation',
    step3: '3. Servie à table',
    inProgress: 'En cours',
    upcoming: 'À venir',
    done: 'Validée',
    yourOrder: 'Votre commande',
    total: 'Total',
    viewFullTable: (t) => `Voir toute la table (Table ${t})`,
    orderMore: 'Commander autre chose',
    guestsConnected: (n) => `${n} personne${n > 1 ? 's' : ''} connectée${n > 1 ? 's' : ''}`,
    liveLabel: 'En direct',
    youLabel: '(vous)',
    tableTotal: (t) => `Total Table ${t}`,
    guestsSummary: (items, guests) => `${items} article${items > 1 ? 's' : ''} · ${guests} convive${guests > 1 ? 's' : ''}`,
    callWaiter: 'Appeler serveur',
    waiterCalled: 'Serveur prévenu !',
    statusNames: {
      new: 'Reçue en cuisine',
      preparing: 'En préparation',
      ready: 'Prête à servir',
      served: 'Servie à table',
    },
    specialStatesTitle: 'États spéciaux',
    specialStatesDesc: 'Gestion claire des incidents réseau, ruptures et fermetures sans bloquer le client.',
    kitchenClosedTitle: 'Cuisine fermée',
    kitchenClosedDesc: "Tawla M'saken vous accueille tous les jours de 07:30 à 23:30. Vous pouvez consulter la carte librement.",
    offlineTitle: 'Connexion perdue',
    offlineDesc: 'Votre panier est sauvegardé sur votre téléphone. Reconnectez-vous au Wi-Fi « Tawla_Client » pour envoyer.',
    retry: 'Réessayer',
    sendErrorTitle: "Envoi impossible",
    sendErrorDesc: "La cuisine n'a pas reçu votre commande. Aucun montant n'a été validé.",
    resend: 'Renvoyer',
    invalidQrTitle: 'QR code non reconnu',
    invalidQrDesc: 'Ce code ne correspond pas à une table active. Sélectionnez votre numéro de table ou demandez à votre serveur.',
    chooseTable: 'Choisir ma table',
    clientFlowTitle: 'Flux client (< 60s)',
    noResults: 'Aucun plat ne correspond à votre recherche.',
  },
  ar: {
    brand: 'طاولة',
    subtitle: 'طاولة · مساكن',
    tableLabel: 'طاولة',
    orderingAt: 'أنت تطلب من',
    directKitchen: 'مباشرة للمطبخ',
    yourName: 'اسمك',
    namePlaceholder: 'مثال: أميرة، يوسف...',
    nameHint: 'مفيد إذا طلب عدة أشخاص على نفس الطاولة.',
    viewMenu: 'تصفح القائمة',
    welcomeFooter: 'بدون تطبيق · الدفع على الطاولة أو عند الصندوق',
    myTable: 'طاولتي',
    searchPlaceholder: 'ابحث عن طبق، قهوة، حلويات...',
    all: 'الكل',
    categories: {
      entrees: 'مقبلات',
      plats: 'أطباق رئيسية',
      cafes: 'قهوة وشاي',
      desserts: 'حلويات',
    },
    sectionTitles: {
      entrees: 'المقبلات التونسية',
      plats: 'أطباق الدار',
      cafes: 'القهوة والشاي والمشروبات',
      desserts: 'حلويات تونسية',
    },
    badges: {
      popular: 'الأكثر طلباً',
      gluten_free: 'خالي من الغلوتين',
      spicy: 'حار',
      vegetarian: 'نباتي',
    },
    outOfStockBadge: 'نفدت الكمية',
    unavailableTonight: 'غير متوفر الليلة',
    viewCart: 'عرض سلتي',
    itemsCount: (n) => `${n} ${n > 1 ? 'عناصر' : 'عنصر'}`,
    allergensLabel: 'مسببات الحساسية:',
    spiceLevelLabel: 'درجة الحرارة',
    required: 'إجباري',
    spiceOptions: { doux: 'خفيف', moyen: 'متوسط', fort: 'حار' },
    supplementsOptional: 'إضافات (اختياري)',
    kitchenNote: 'ملاحظة للمطبخ',
    kitchenNotePlaceholder: 'مثال: بدون بصل، خبز محمص...',
    add: 'إضافة',
    yourCart: 'سلتي',
    remove: 'حذف',
    orderRemark: 'ملاحظة عامة للطلب',
    orderRemarkPlaceholder: 'مثال: تقديم المقبلات معاً، ماء بارد...',
    subtotal: 'المجموع الفرعي',
    tableService: 'الخدمة على الطاولة',
    included: 'مشمولة',
    totalToPay: 'المجموع للدفع',
    sendOrder: 'إرسال الطلب',
    emptyCartTitle: 'سلتك فارغة',
    emptyCartDesc: 'أضف أطباقاً أو مشروبات من القائمة لإرسال طلبك إلى المطبخ.',
    backToMenu: 'العودة للقائمة',
    orderLabel: 'طلب',
    sentToKitchen: 'أُرسل إلى المطبخ',
    thankYou: (name) => `شكراً ${name} !`,
    trackingDescPrefix: 'وصل طلبك للطاولة',
    trackingDescMid: 'إلى المطبخ بنجاح. الوقت المقدر:',
    estimatedTime: '12–15 دق',
    liveStatus: 'المتابعة المباشرة',
    step1: '1. تم الاستلام في المطبخ',
    step2: '2. قيد التحضير',
    step3: '3. تم التقديم على الطاولة',
    inProgress: 'قيد التنفيذ',
    upcoming: 'قادم',
    done: 'مكتمل',
    yourOrder: 'طلبك',
    total: 'المجموع',
    viewFullTable: (t) => `عرض كل الطاولة (طاولة ${t})`,
    orderMore: 'طلب شيء آخر',
    guestsConnected: (n) => `${n} أشخاص متصلين`,
    liveLabel: 'مباشر',
    youLabel: '(أنت)',
    tableTotal: (t) => `مجموع طاولة ${t}`,
    guestsSummary: (items, guests) => `${items} أطباق · ${guests} ضيوف`,
    callWaiter: 'نداء النادل',
    waiterCalled: 'تم إعلام النادل!',
    statusNames: {
      new: 'تم الاستلام في المطبخ',
      preparing: 'قيد التحضير',
      ready: 'جاهز للتقديم',
      served: 'قُدم على الطاولة',
    },
    specialStatesTitle: 'حالات خاصة',
    specialStatesDesc: 'إدارة واضحة لانقطاع الشبكة أو نفاد الأطباق دون تعطيل الزبون.',
    kitchenClosedTitle: 'المطبخ مغلق',
    kitchenClosedDesc: 'يرحب بكم مطعم طاولة مساكن يومياً من 07:30 إلى 23:30. يمكنكم تصفح القائمة بحرية.',
    offlineTitle: 'انقطع الاتصال',
    offlineDesc: 'سلتك محفوظة على هاتفك. أعد الاتصال بشبكة الواي فاي لإرسال الطلب.',
    retry: 'إعادة المحاولة',
    sendErrorTitle: 'تعذر الإرسال',
    sendErrorDesc: 'لم يستلم المطبخ طلبك. لم يتم احتساب أي مبلغ.',
    resend: 'إعادة الإرسال',
    invalidQrTitle: 'رمز QR غير معروف',
    invalidQrDesc: 'هذا الرمز لا يطابق طاولة نشطة. اختر رقم طاولتك أو اسأل النادل.',
    chooseTable: 'اختيار طاولتي',
    clientFlowTitle: 'مسار الزبون (< 60 ث)',
    noResults: 'لا يوجد طبق يطابق بحثك.',
  },
  en: {
    brand: 'Tawla',
    subtitle: "Café-Restaurant · M'saken",
    tableLabel: 'Table',
    orderingAt: 'You are ordering at',
    directKitchen: 'Direct to kitchen',
    yourName: 'Your first name',
    namePlaceholder: 'e.g. Amira, Youssef...',
    nameHint: 'Helpful when several guests order at the same table.',
    viewMenu: 'Browse menu',
    welcomeFooter: 'No app download · Pay at table or counter',
    myTable: 'My table',
    searchPlaceholder: 'Search dish, coffee, dessert...',
    all: 'All',
    categories: {
      entrees: 'Starters',
      plats: 'Mains',
      cafes: 'Coffee & Tea',
      desserts: 'Desserts',
    },
    sectionTitles: {
      entrees: 'Starters & Sharing',
      plats: 'Signature Mains',
      cafes: 'Coffee, Tea & Refreshments',
      desserts: 'Tunisian Sweets',
    },
    badges: {
      popular: 'Popular',
      gluten_free: 'Gluten-free',
      spicy: 'Spicy',
      vegetarian: 'Vegetarian',
    },
    outOfStockBadge: 'Sold out today',
    unavailableTonight: 'Unavailable tonight',
    viewCart: 'View my cart',
    itemsCount: (n) => `${n} item${n > 1 ? 's' : ''}`,
    allergensLabel: 'Allergens:',
    spiceLevelLabel: 'Spice level',
    required: 'Required',
    spiceOptions: { doux: 'Mild', moyen: 'Medium', fort: 'Hot' },
    supplementsOptional: 'Extras (optional)',
    kitchenNote: 'Kitchen note',
    kitchenNotePlaceholder: 'e.g. no onions, extra toasted bread...',
    add: 'Add',
    yourCart: 'Your cart',
    remove: 'Remove',
    orderRemark: 'Order remark',
    orderRemarkPlaceholder: 'e.g. serve starters together, cold water...',
    subtotal: 'Subtotal',
    tableService: 'Table service',
    included: 'Included',
    totalToPay: 'Total to pay',
    sendOrder: 'Send order',
    emptyCartTitle: 'Your cart is empty',
    emptyCartDesc: 'Add dishes or drinks from the menu to send an order to the kitchen.',
    backToMenu: 'Back to menu',
    orderLabel: 'Order',
    sentToKitchen: 'Sent to kitchen',
    thankYou: (name) => `Thank you, ${name}!`,
    trackingDescPrefix: 'Your order for',
    trackingDescMid: 'has arrived in the kitchen. Estimated time:',
    estimatedTime: '12–15 min',
    liveStatus: 'Live status',
    step1: '1. Received in kitchen',
    step2: '2. Preparing',
    step3: '3. Served at table',
    inProgress: 'In progress',
    upcoming: 'Upcoming',
    done: 'Completed',
    yourOrder: 'Your order',
    total: 'Total',
    viewFullTable: (t) => `View full table (Table ${t})`,
    orderMore: 'Order something else',
    guestsConnected: (n) => `${n} guest${n > 1 ? 's' : ''} connected`,
    liveLabel: 'Live',
    youLabel: '(you)',
    tableTotal: (t) => `Table ${t} Total`,
    guestsSummary: (items, guests) => `${items} item${items > 1 ? 's' : ''} · ${guests} guest${guests > 1 ? 's' : ''}`,
    callWaiter: 'Call waiter',
    waiterCalled: 'Waiter notified!',
    statusNames: {
      new: 'Received in kitchen',
      preparing: 'Preparing',
      ready: 'Ready to serve',
      served: 'Served at table',
    },
    specialStatesTitle: 'Special States',
    specialStatesDesc: 'Clear handling of offline mode, out-of-stock dishes, and closures without blocking guests.',
    kitchenClosedTitle: 'Kitchen closed',
    kitchenClosedDesc: "Tawla M'saken welcomes you daily from 07:30 to 23:30. You may browse the menu freely.",
    offlineTitle: 'Connection lost',
    offlineDesc: 'Your cart is saved on your phone. Reconnect to Wi-Fi « Tawla_Client » to send.',
    retry: 'Retry',
    sendErrorTitle: 'Could not send',
    sendErrorDesc: 'The kitchen did not receive your order. No charge was recorded.',
    resend: 'Resend',
    invalidQrTitle: 'Unrecognized QR code',
    invalidQrDesc: 'This code does not match an active table. Select your table number or ask your server.',
    chooseTable: 'Choose my table',
    clientFlowTitle: 'Guest flow (< 60s)',
    noResults: 'No dishes match your search.',
  },
};
