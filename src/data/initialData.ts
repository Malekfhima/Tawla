import { Dish, Order, TableInfo } from '../types';

export const TAWLA_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCkR1qUxMW0eOrcoSoYCAULo3sujCsQ_zhaHyHmLmQHthfvmTIwJXP586coxvEhbR5cUZTPZLmLFyly5YQDLYS-bhYl9n1ChCJRuoOCqJtf8XdMOFSTpzX2-sxy52_OliBmFvz10h_NakzspIFOH4dHZ-FAy1xTB-gyyuqsP7k1hvf9yTj_fCKcU2EtAIzPwbgBP50rkUk40vg1qBQr6v4_g6UjXhHYAarOfw95El47KJYugQ';

export const DISH_IMAGES = {
  brik: 'https://lh3.googleusercontent.com/aida/ALJJyrBYRuGNpFjne_VsYl0rDkp8H4c11WgwSfC55xpxckZbAIWktawRF95MZpEGFGj7zWKp6uEAMS2CU3a3M4AbiIiSGxs06x73R4H8RdlqN4HXXcTd5K1-nqGBm6l9_xiG7yYt7arifXQlSxNsXsT5tmFD4XKGl1azXPiKG4WUrIjkAdOqINrpbywvhUhtXAZsHK7QIsJ3hx2SkVxK50hunr8LlyVnwP8GaEOFKAF02EBaiQKDq03MI8Z-',
  mechouia:
    'https://lh3.googleusercontent.com/aida/ALJJyrDReSoCi4uWWmM2gkYRzPN10Xx5eXmH6UXWrhpwlYgNJoQnPuOH7bQgymSR-YloJL7nd3rQ9Zh-ItO0ZlKB-XIKSTboS0k6HiWXKffSZblUIVOcqF4lIE8cuf5JCAn0MY4FH90Qe_7RFDUjWt_3DdS3v3VrB8tclwGmK-iWd6PZDmKpjnDUOiGrmIO1-ZuRNpgk28A1_PIM6ufvb0lmJJwo3HIaytZ6IN7w17nxpLaYINuo01d0L2DWXZVrATPi',
  couscous:
    'https://lh3.googleusercontent.com/aida/ALJJyrBYvconeid9ycXW97wG8THSmaV-tf58eBBTm3fdyz3gc6jFB3SuVZf_vQ7PJv-_uo31ohofQnng7eSm1C0wns3ZQic2xy9vNbRHnvVJC012VY_uDloO0Nf_2vvKumtY3O_mh6oXX3D45-OfDnqWUvkzRdPvqKp4JnxEOkQ64-WyG0pzZ4WSU_IZ-O3pQXNXRnwtk4Tx7ZiT1-2V5xvZDfRTgJfBK9QaX6059iRWmzHMKHH_IVUVCBEB4Y1BNas',
  ojja: 'https://lh3.googleusercontent.com/aida/ALJJyrBp9lDHmhAg6DdwQqt7-O4aZdlaRHZh1DZIE_mOYm0nAsj7LscCs_fzzjjrjP1amcI1jU27tItz-_Pg77Dhj6u9le6nkoIr2Et-ciZyEmllt31Lerxa1E6btvCBuhrrWyoZdfJgAqStiZvtQUFGndg-4aMUcQJMhADlj0wkGkHSUvCBDlHY8-JWO2_MTfK0iSwpOBvh5EyiTBlS_82scJPX-NOt418sj1BE0XhgFAVAAjvWtLDaDO91a6ZZ',
  cafe: 'https://lh3.googleusercontent.com/aida/ALJJyrDLTxsYoybCS5vdsGV7Lv1eAuxOzlG7LkdZvFvYBq3D6qQf6SiBnfRcf-m1l2YasrzHCQKy9uviBUKBPaOqfauA2UK0FfrvkJcqgUXB40cXMzEU4PLLPKP0JZM4wuXbZa5DTAaCSnNFAHJxCfS3i-ruGpxJ_5ySqxL3s0B520aYWOUaJLZwtCPIbqZyoht4ZvUdAzoCrwjlA61G1L_DjUJ-pd0YxUMQyvH_iGVRD2cjP5ZnA8sD8NX3',
  makroudh:
    'https://lh3.googleusercontent.com/aida/ALJJyrBsaNM88M-ISxfMEKxqiiCWMIFcp5Yd9EIg-2sc1mS4i73Qgz6F33BP5kex9Aj4gCKwhgU-DQObAT2dMig0_CAKe1zGF_u_MPS9fz3r7o8EEa5eCpHlAJBeyHC15HXgIG_a3-FuKtgM_zi0UMAtDjTHqUGdUiLsSXcI6aQoTpUs7LJajTuqbRYlTa8MhxDO6GRopCw7Fe6goYJBjejr6QLzsmhoCYwKIkvET4Mti5id6Z9Rxe3_8A',
};

export const INITIAL_TABLES: TableInfo[] = [
  { number: 1, zone: 'Salle intérieure' },
  { number: 2, zone: 'Salle intérieure' },
  { number: 3, zone: 'Terrasse' },
  { number: 4, zone: 'Terrasse' },
  { number: 5, zone: 'Terrasse' },
  { number: 6, zone: 'Salle intérieure' },
  { number: 7, zone: 'Salle intérieure' },
  { number: 8, zone: 'Mezzanine' },
  { number: 9, zone: 'Mezzanine' },
  { number: 10, zone: 'Terrasse' },
  { number: 11, zone: 'Salle intérieure' },
  { number: 12, zone: 'Mezzanine' },
];

export const INITIAL_DISHES: Dish[] = [
  {
    id: 'brik-oeuf',
    category: 'entrees',
    name: {
      fr: "Brik à l'œuf & thon",
      ar: 'بريك بالعظمة والتن',
      en: 'Tuna & Egg Brik',
    },
    description: {
      fr: 'Feuille croustillante, thon, câpres, persil frais et citron.',
      ar: 'ملسوقة مقرمشة بالتن والكبار والمعدنوس مع شريحة قارص.',
      en: 'Crispy malsouka pastry filled with tuna, capers, fresh parsley, and lemon.',
    },
    price: 6.5,
    image: DISH_IMAGES.brik,
    badge: 'popular',
    allergens: {
      fr: 'Œufs, Poisson, Gluten',
      ar: 'البيض، السمك، الغلوتين',
      en: 'Eggs, Fish, Gluten',
    },
    supplements: [
      {
        id: 'sup-fromage-brik',
        name: { fr: 'Fromage râpé', ar: 'جبن مرحي', en: 'Grated cheese' },
        price: 1.5,
      },
      {
        id: 'sup-harissa-brik',
        name: { fr: 'Harissa maison à part', ar: 'هريسة دياري', en: 'Side house harissa' },
        price: 0.8,
      },
    ],
    availability: 'available',
    orderCount: 38,
  },
  {
    id: 'salade-mechouia',
    category: 'entrees',
    name: {
      fr: 'Salade Méchouia',
      ar: 'سلاطة مشوية',
      en: 'Grilled Mechouia Salad',
    },
    description: {
      fr: "Poivrons grillés au feu de bois, huile d'olive de M'saken, thon.",
      ar: 'فلفل وطماطم مشوية على الجمر مع زيت زيتون مساكن والتن.',
      en: "Wood-fired roasted peppers and tomatoes, M'saken olive oil, and tuna.",
    },
    price: 8.5,
    image: DISH_IMAGES.mechouia,
    badge: 'gluten_free',
    allergens: {
      fr: 'Poisson (thon), Œuf dur',
      ar: 'السمك (تن)، بيض',
      en: 'Fish (tuna), Boiled egg',
    },
    hasSpiceOption: true,
    supplements: [
      {
        id: 'sup-tabouna',
        name: { fr: 'Pain tabouna chaud', ar: 'خبز طابونة ساخن', en: 'Warm tabouna bread' },
        price: 1.2,
      },
    ],
    availability: 'available',
    orderCount: 19,
  },
  {
    id: 'brick-danouni',
    category: 'entrees',
    name: {
      fr: 'Assiette Kafteji M’saken',
      ar: 'صحن كفتاجي مساكن',
      en: "M'saken Kafteji Plate",
    },
    description: {
      fr: 'Courge, poivrons, pommes de terre et œuf tranchés finement au couteau.',
      ar: 'قرع وفلفل وبطاطا وعظمة مقلية ومقطعة بالسكين مع زيت زيتون.',
      en: 'Finely chopped fried pumpkin, peppers, potatoes, and egg with olive oil.',
    },
    price: 9.0,
    image: DISH_IMAGES.mechouia,
    badge: 'vegetarian',
    allergens: {
      fr: 'Œufs',
      ar: 'البيض',
      en: 'Eggs',
    },
    availability: 'available',
    orderCount: 14,
  },
  {
    id: 'couscous-royal',
    category: 'plats',
    name: {
      fr: 'Couscous Royal Agneau',
      ar: 'كسكسي ملكي بالعلوش',
      en: 'Royal Lamb Couscous',
    },
    description: {
      fr: "Semoule fine roulée main, épaule d'agneau, pois chiches et courge.",
      ar: 'كسكسي دياري مع لحم العلوش والحمص والخضار الطازجة.',
      en: 'Hand-rolled fine semolina, slow-cooked lamb shoulder, chickpeas, and squash.',
    },
    price: 24.5,
    image: DISH_IMAGES.couscous,
    allergens: {
      fr: 'Gluten (semoule)',
      ar: 'الغلوتين (سميد)',
      en: 'Gluten (semolina)',
    },
    supplements: [
      {
        id: 'sup-merguez-couscous',
        name: { fr: '2 Merguez grillées', ar: '2 مرقاز مشوي', en: '2 Grilled merguez' },
        price: 4.5,
      },
      {
        id: 'sup-sauce-piquante',
        name: { fr: 'Bouillon épicé à part', ar: 'مرق حار جانبي', en: 'Side spicy broth' },
        price: 0.0,
      },
    ],
    availability: 'available',
    orderCount: 24,
  },
  {
    id: 'ojja-merguez',
    category: 'plats',
    name: {
      fr: 'Ojja Merguez',
      ar: 'عجة بالمرقاز',
      en: 'Merguez Ojja Skillet',
    },
    description: {
      fr: "Poêlée traditionnelle aux tomates mûres, poivrons grillés, harissa artisanale de M'saken, merguez et deux œufs pochés. Servie avec pain tabouna chaud.",
      ar: 'طماطم مطبوخة، فلفل مشوي، هريسة مساكن الدياري، مرقاز مشوي وبيضتان مع خبز طابونة.',
      en: "Simmered tomatoes, roasted peppers, artisan M'saken harissa, grilled merguez, and two poached eggs with warm tabouna bread.",
    },
    price: 15.5,
    image: DISH_IMAGES.ojja,
    badge: 'spicy',
    allergens: {
      fr: 'Œufs, Gluten (pain)',
      ar: 'البيض، الغلوتين (خبز)',
      en: 'Eggs, Gluten (bread)',
    },
    hasSpiceOption: true,
    supplements: [
      {
        id: 'sup-fromage-ojja',
        name: { fr: 'Fromage râpé fondant', ar: 'جبن مرحي ذائب', en: 'Melted grated cheese' },
        price: 2.5,
      },
      {
        id: 'sup-oeuf-ojja',
        name: { fr: 'Œuf supplémentaire', ar: 'بيضة إضافية', en: 'Extra poached egg' },
        price: 1.5,
      },
    ],
    availability: 'available',
    orderCount: 29,
  },
  {
    id: 'kamounia-boeuf',
    category: 'plats',
    name: {
      fr: 'Kamounia au Bœuf',
      ar: 'كمونية بالعلوش والكمون',
      en: 'Traditional Beef Kamounia',
    },
    description: {
      fr: 'Mijoté parfumé au cumin torréfié, ail doux, persil et pain tabouna.',
      ar: 'يخنة متبلة بالكمون المحمص والثوم والمعدنوس تقدم مع خبز طابونة.',
      en: 'Slow-braised beef stew infused with toasted cumin, garlic, parsley, and tabouna.',
    },
    price: 21.0,
    image: DISH_IMAGES.ojja,
    allergens: {
      fr: 'Gluten (pain)',
      ar: 'الغلوتين (خبز)',
      en: 'Gluten (bread)',
    },
    availability: 'available',
    orderCount: 16,
  },
  {
    id: 'grillades-mixtes',
    category: 'plats',
    name: {
      fr: 'Grillades Mixtes Tawla',
      ar: 'مشويات طاولة المشكلة',
      en: 'Tawla Mixed Grill',
    },
    description: {
      fr: 'Côtelettes d’agneau, merguez maison, tomates grillées et frites.',
      ar: 'كوتلات علوش ومرقاز دياري مع طماطم مشوية وبطاطا مقلية.',
      en: 'Chargrilled lamb chops, house merguez, roasted tomatoes, and fries.',
    },
    price: 26.5,
    image: DISH_IMAGES.couscous,
    badge: 'popular',
    availability: 'available',
    orderCount: 18,
  },
  {
    id: 'cafe-turc-zhar',
    category: 'cafes',
    name: {
      fr: 'Café Turc Zhar',
      ar: 'قهوة عربي بالزهر',
      en: 'Turkish Coffee with Orange Blossom',
    },
    description: {
      fr: "Torréfaction lente, touche d'eau de fleur d'oranger de Nabeul.",
      ar: 'تحميص بطيء مع لمسة من ماء الزهر النابلي الأصيل.',
      en: 'Slow-brewed traditional coffee scented with Nabeul orange blossom water.',
    },
    price: 4.2,
    image: DISH_IMAGES.cafe,
    badge: 'vegetarian',
    supplements: [
      {
        id: 'sup-sans-sucre',
        name: { fr: 'Sans sucre', ar: 'بدون سكر', en: 'No sugar' },
        price: 0.0,
      },
      {
        id: 'sup-pignons-cafe',
        name: { fr: 'Zestes confits à part', ar: 'قشور برتقال معسلة', en: 'Candied citrus peel' },
        price: 1.0,
      },
    ],
    availability: 'available',
    orderCount: 21,
  },
  {
    id: 'the-pignons',
    category: 'cafes',
    name: {
      fr: 'Thé vert aux pignons',
      ar: 'شاي أخضر بالبندق والصنوبر',
      en: 'Tunisian Pine Nut Mint Tea',
    },
    description: {
      fr: 'Thé infusé à la menthe fraîche et généreux pignons torréfiés.',
      ar: 'شاي أخضر بالنعناع الطازج مع الصنوبر المحمص.',
      en: 'Fresh mint green tea topped with toasted Mediterranean pine nuts.',
    },
    price: 5.5,
    image: DISH_IMAGES.cafe,
    badge: 'popular',
    allergens: {
      fr: 'Fruits à coque (pignons)',
      ar: 'مكسرات (صنوبر)',
      en: 'Tree nuts (pine nuts)',
    },
    availability: 'available',
    orderCount: 17,
  },
  {
    id: 'citronnade-fraiche',
    category: 'cafes',
    name: {
      fr: 'Citronnade fraîche maison',
      ar: 'سيتروناد طازجة بالنعناع',
      en: 'Fresh House Citronnade',
    },
    description: {
      fr: 'Citrons pressés du jour, sucre léger et feuilles de menthe.',
      ar: 'عصير ليمون طازج يومي مع أوراق النعناع المنعشة.',
      en: 'Whole-pressed daily lemons with light cane sugar and mint leaves.',
    },
    price: 4.8,
    image: DISH_IMAGES.cafe,
    badge: 'vegetarian',
    availability: 'available',
    orderCount: 15,
  },
  {
    id: 'makroudh-the',
    category: 'desserts',
    name: {
      fr: 'Makroudh & Thé menthe',
      ar: 'مقروض بالتمر والعسل',
      en: 'Date Makroudh & Mint Tea',
    },
    description: {
      fr: 'Makroudh artisanal aux dattes et miel, servi tiède avec thé menthe.',
      ar: 'مقروض دياري معسل بالجلجلان يقدم دافئاً مع شاي بالنعناع.',
      en: 'Warm semolina pastry stuffed with Deglet Nour dates and honey, served with mint tea.',
    },
    price: 7.0,
    image: DISH_IMAGES.makroudh,
    badge: 'vegetarian',
    allergens: {
      fr: 'Gluten, Sésame',
      ar: 'الغلوتين، جلجلان',
      en: 'Gluten, Sesame',
    },
    availability: 'available',
    orderCount: 12,
  },
  {
    id: 'assida-zgougou',
    category: 'desserts',
    name: {
      fr: 'Assida Zgougou Royale',
      ar: 'عصيدة زقوقو ملكية',
      en: 'Royal Aleppo Pine Pudding',
    },
    description: {
      fr: 'Crème de pignons de pin d’Alep, crème pâtissière et fruits secs.',
      ar: 'عصيدة زقوقو تقليدية مع كريمة ومكسرات محمصة.',
      en: 'Aleppo pine nut pudding layered with vanilla custard and roasted nuts.',
    },
    price: 9.5,
    image: DISH_IMAGES.makroudh,
    allergens: {
      fr: 'Lait, Fruits à coque',
      ar: 'حليب، مكسرات',
      en: 'Dairy, Tree nuts',
    },
    availability: 'out_of_stock',
    orderCount: 9,
  },
];

const now = Date.now();

export const INITIAL_ORDERS: Order[] = [
  {
    id: '#T7-12',
    tableNumber: 7,
    guestName: 'Karim',
    status: 'new',
    items: [
      {
        dishId: 'ojja-merguez',
        name: { fr: 'Ojja Merguez', ar: 'عجة بالمرقاز', en: 'Merguez Ojja Skillet' },
        quantity: 2,
        unitPrice: 15.5,
        spiceLevel: 'moyen',
      },
      {
        dishId: 'salade-mechouia',
        name: { fr: 'Salade Méchouia', ar: 'سلاطة مشوية', en: 'Grilled Mechouia Salad' },
        quantity: 1,
        unitPrice: 8.5,
      },
    ],
    generalNote: 'Sans oignons dans la salade',
    total: 39.5,
    createdAt: now - (11 * 60 + 24) * 1000,
    receivedTimeLabel: '19:35',
  },
  {
    id: '#T2-04',
    tableNumber: 2,
    guestName: 'Nadia',
    status: 'new',
    items: [
      {
        dishId: 'cafe-turc-zhar',
        name: { fr: 'Café Turc Zhar', ar: 'قهوة عربي بالزهر', en: 'Turkish Coffee with Orange Blossom' },
        quantity: 2,
        unitPrice: 4.2,
      },
      {
        dishId: 'makroudh-the',
        name: { fr: 'Makroudh & Thé menthe', ar: 'مقروض بالتمر والعسل', en: 'Date Makroudh & Mint Tea' },
        quantity: 1,
        unitPrice: 7.0,
      },
    ],
    total: 15.4,
    createdAt: now - (1 * 60 + 15) * 1000,
    receivedTimeLabel: '19:45',
  },
  {
    id: '#T4-09',
    tableNumber: 4,
    guestName: 'Salma',
    status: 'new',
    items: [
      {
        dishId: 'salade-mechouia',
        name: { fr: 'Salade Méchouia', ar: 'سلاطة مشوية', en: 'Grilled Mechouia Salad' },
        quantity: 1,
        unitPrice: 8.5,
      },
      {
        dishId: 'makroudh-the',
        name: { fr: 'Makroudh & Thé menthe', ar: 'مقروض بالتمر والعسل', en: 'Date Makroudh & Mint Tea' },
        quantity: 1,
        unitPrice: 7.0,
      },
    ],
    total: 15.5,
    createdAt: now - (2 * 60 + 30) * 1000,
    receivedTimeLabel: '19:44',
  },
  {
    id: '#T4-08',
    tableNumber: 4,
    guestName: 'Amira',
    status: 'preparing',
    items: [
      {
        dishId: 'couscous-royal',
        name: { fr: 'Couscous Royal Agneau', ar: 'كسكسي ملكي بالعلوش', en: 'Royal Lamb Couscous' },
        quantity: 1,
        unitPrice: 24.5,
      },
      {
        dishId: 'brik-oeuf',
        name: { fr: "Brik à l'œuf & thon", ar: 'بريك بالعظمة والتن', en: 'Tuna & Egg Brik' },
        quantity: 1,
        unitPrice: 6.5,
      },
    ],
    total: 31.0,
    createdAt: now - (6 * 60 + 42) * 1000,
    receivedTimeLabel: '19:42',
  },
  {
    id: '#T11-03',
    tableNumber: 11,
    guestName: 'Mehdi',
    status: 'ready',
    items: [
      {
        dishId: 'ojja-merguez',
        name: { fr: 'Ojja Merguez', ar: 'عجة بالمرقاز', en: 'Merguez Ojja Skillet' },
        quantity: 1,
        unitPrice: 18.0,
        supplementsText: { fr: 'Fromage râpé', ar: 'جبن مرحي', en: 'Grated cheese' },
      },
      {
        dishId: 'citronnade-fraiche',
        name: { fr: 'Citronnade fraîche maison', ar: 'سيتروناد طازجة بالنعناع', en: 'Fresh House Citronnade' },
        quantity: 2,
        unitPrice: 4.8,
      },
    ],
    total: 27.6,
    createdAt: now - (8 * 60 + 10) * 1000,
    receivedTimeLabel: '19:38',
    readyTimeLabel: '19:45',
  },
  {
    id: '#T4-05',
    tableNumber: 4,
    guestName: 'Youssef',
    status: 'served',
    items: [
      {
        dishId: 'ojja-merguez',
        name: { fr: 'Ojja Merguez', ar: 'عجة بالمرقاز', en: 'Merguez Ojja Skillet' },
        quantity: 1,
        unitPrice: 18.0,
        spiceLevel: 'moyen',
        supplementsText: { fr: 'Fromage râpé', ar: 'جبن مرحي', en: 'Grated cheese' },
      },
      {
        dishId: 'cafe-turc-zhar',
        name: { fr: 'Café Turc Zhar', ar: 'قهوة عربي بالزهر', en: 'Turkish Coffee with Orange Blossom' },
        quantity: 1,
        unitPrice: 4.2,
        supplementsText: { fr: 'Sans sucre', ar: 'بدون سكر', en: 'No sugar' },
      },
    ],
    total: 22.2,
    createdAt: now - 25 * 60 * 1000,
    receivedTimeLabel: '19:19',
    readyTimeLabel: '19:27',
    servedTimeLabel: '19:28',
    durationMinutes: 9,
  },
  {
    id: '#T9-02',
    tableNumber: 9,
    guestName: 'Sami',
    status: 'served',
    items: [
      {
        dishId: 'couscous-royal',
        name: { fr: 'Couscous Royal Agneau', ar: 'كسكسي ملكي بالعلوش', en: 'Royal Lamb Couscous' },
        quantity: 1,
        unitPrice: 24.5,
      },
      {
        dishId: 'the-pignons',
        name: { fr: 'Thé vert aux pignons', ar: 'شاي أخضر بالبندق والصنوبر', en: 'Tunisian Pine Nut Mint Tea' },
        quantity: 1,
        unitPrice: 5.5,
      },
    ],
    total: 30.0,
    createdAt: now - 42 * 60 * 1000,
    receivedTimeLabel: '19:03',
    readyTimeLabel: '19:13',
    servedTimeLabel: '19:14',
    durationMinutes: 11,
  },
  {
    id: '#T1-11',
    tableNumber: 1,
    guestName: 'Leila',
    status: 'served',
    items: [
      {
        dishId: 'brik-oeuf',
        name: { fr: "Brik à l'œuf & thon", ar: 'بريك بالعظمة والتن', en: 'Tuna & Egg Brik' },
        quantity: 2,
        unitPrice: 6.5,
      },
      {
        dishId: 'cafe-turc-zhar',
        name: { fr: 'Café Turc Zhar', ar: 'قهوة عربي بالزهر', en: 'Turkish Coffee with Orange Blossom' },
        quantity: 1,
        unitPrice: 4.2,
      },
    ],
    total: 17.2,
    createdAt: now - 60 * 60 * 1000,
    receivedTimeLabel: '18:48',
    readyTimeLabel: '18:54',
    servedTimeLabel: '18:55',
    durationMinutes: 7,
  },
];

export function formatPrice(amount: number, lang: 'fr' | 'ar' | 'en' = 'fr'): string {
  const formatted = amount.toFixed(3).replace('.', ',');
  return lang === 'ar' ? `${formatted} د.ت` : `${formatted} DT`;
}
