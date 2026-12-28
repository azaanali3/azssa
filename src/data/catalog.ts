import type { Product, Review } from '../types/marketplace';

export const STUDIO_IMAGES = {
  christmasAd: '/src/assets/images/christmas_sale_ad_banner_1798303430417.jpg',
  heroBanner: '/src/assets/images/hero_marketplace_banner_1798302835493.jpg',
  earbuds: '/src/assets/images/product_wireless_earbuds_1798302836240.jpg',
  smartwatch: '/src/assets/images/product_smartwatch_pro_1798302836216.jpg',
  sneakers: '/src/assets/images/product_leather_sneakers_1798302835781.jpg',
  kettle: '/src/assets/images/product_ceramic_kettle_1798302835833.jpg',
  serum: '/src/assets/images/product_skincare_serum_1798302839381.jpg',
  backpack: '/src/assets/images/product_backpack_canvas_1798303210172.jpg',
  grinder: '/src/assets/images/product_coffee_grinder_1798303209987.jpg',
  sunglasses: '/src/assets/images/product_sunglasses_tortoise_1798303210383.jpg',
  jacket: '/src/assets/images/product_running_jacket_1798303209577.jpg',
  keyboard: '/src/assets/images/product_mechanical_keyboard_1798303211547.jpg',
  lamp: '/src/assets/images/product_desk_lamp_1798303211482.jpg',
  cricket: '/src/assets/images/product_cricket_bat_ball_1798303564641.jpg',
  playstation: '/src/assets/images/product_playstation_console_1798303564832.jpg',
  smartphone: '/src/assets/images/product_smartphone_pro_1798303563350.jpg',
  laptop: '/src/assets/images/product_laptop_ultrabook_1798303565002.jpg',
  soccerGym: '/src/assets/images/product_soccer_ball_1798303564507.jpg',
  headset: '/src/assets/images/product_gaming_headset_1798303564946.jpg',
} as const;

export const STUDIO_PRESET_OPTIONS = [
  { label: 'Cricket Bat', url: STUDIO_IMAGES.cricket },
  { label: 'PlayStation', url: STUDIO_IMAGES.playstation },
  { label: 'Smartphone', url: STUDIO_IMAGES.smartphone },
  { label: 'Laptop', url: STUDIO_IMAGES.laptop },
  { label: 'Headset', url: STUDIO_IMAGES.headset },
  { label: 'Football & Gym', url: STUDIO_IMAGES.soccerGym },
  { label: 'Earbuds', url: STUDIO_IMAGES.earbuds },
  { label: 'Smartwatch', url: STUDIO_IMAGES.smartwatch },
  { label: 'Sneakers', url: STUDIO_IMAGES.sneakers },
  { label: 'Kettle', url: STUDIO_IMAGES.kettle },
  { label: 'Keyboard', url: STUDIO_IMAGES.keyboard },
  { label: 'Backpack', url: STUDIO_IMAGES.backpack },
];

type BaseItem = Omit<Product, 'price' | 'isFlashSale' | 'isActive' | 'sellerId' | 'sellerName' | 'storeName' | 'sellerRating' | 'estimatedDelivery'> & {
  store?: string;
};

const STORE_MAP: Record<string, { sellerId: string; sellerName: string; storeName: string; rating: number }> = {
  sports: { sellerId: 'seller_sialkot_pro', sellerName: 'Sialkot Sports', storeName: 'Arena Gear Official', rating: 4.9 },
  gaming: { sellerId: 'seller_gameloft', sellerName: 'PlayVault PK', storeName: 'PlayVault Gaming', rating: 4.8 },
  tech: { sellerId: 'seller_techhaus', sellerName: 'TechHaus Official', storeName: 'TechHaus Flagship', rating: 4.9 },
  fashion: { sellerId: 'seller_northwind', sellerName: 'Northwind Apparel', storeName: 'Northwind Studio', rating: 4.7 },
  home: { sellerId: 'seller_hearth', sellerName: 'Hearth & Table', storeName: 'Hearth Living', rating: 4.8 },
  beauty: { sellerId: 'seller_solace', sellerName: 'Solace Botanicals', storeName: 'Solace Skin Lab', rating: 4.9 },
  everyday: { sellerId: 'seller_bazaarmart', sellerName: 'DailyMart PK', storeName: 'DailyMart Direct', rating: 4.8 },
};

const RAW_ITEMS: BaseItem[] = [
  // Row 1 — Flagship mix (Cricket, PlayStation, Mobile, Laptop, Earbuds)
  {
    id: 'bz-prod-01',
    title: 'English Willow Pro Cricket Bat & Leather Ball Set',
    description: 'Hand-crafted Sialkot willow bat with balanced sweet spot, shock-absorbing rubber grip, and stitched red match ball. Ready for net sessions and tape/hard-ball matches.',
    category: 'Sports & Cricket',
    originalPrice: 5400,
    stock: 38,
    images: [STUDIO_IMAGES.cricket],
    rating: 4.9,
    reviewCount: 412,
    soldCount: 1890,
    freeShipping: true,
    shippingFee: 0,
    store: 'sports',
  },
  {
    id: 'bz-prod-02',
    title: 'PlayStation 5 Slim Console Edition — 1TB SSD Bundle',
    description: 'Ultra-fast SSD loading, 4K 120Hz gaming output, haptic wireless DualSense controller, and HDMI 2.1 cable included. Brand new sealed holiday edition.',
    category: 'Gaming',
    originalPrice: 138000,
    stock: 11,
    images: [STUDIO_IMAGES.playstation, STUDIO_IMAGES.headset],
    rating: 4.9,
    reviewCount: 318,
    soldCount: 740,
    freeShipping: true,
    shippingFee: 0,
    store: 'gaming',
  },
  {
    id: 'bz-prod-03',
    title: 'Titanium 5G Smartphone — 8GB/256GB Triple Camera',
    description: '6.7-inch 120Hz AMOLED edge-to-edge display, 50MP night portrait triple camera, 5000mAh all-day battery, and 67W fast charging adapter inside the box.',
    category: 'Mobiles',
    originalPrice: 56000,
    stock: 24,
    images: [STUDIO_IMAGES.smartphone],
    rating: 4.8,
    reviewCount: 289,
    soldCount: 950,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-04',
    title: 'AeroBook 14" Ultrabook Laptop — Core i5 / 16GB / 512GB',
    description: 'Brushed aluminum body weighing only 1.3kg with crisp Full HD IPS anti-glare display, backlit keyboard, USB-C charging, and 10-hour battery life.',
    category: 'Computers',
    originalPrice: 88000,
    stock: 14,
    images: [STUDIO_IMAGES.laptop, STUDIO_IMAGES.keyboard],
    rating: 4.9,
    reviewCount: 164,
    soldCount: 420,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-05',
    title: 'Aether Pro ANC True Wireless Bluetooth Earbuds',
    description: 'Brushed aluminum case with 36-hour combined playback, hybrid noise cancellation, dual-mic clear calling, and IPX5 sweat resistance.',
    category: 'Electronics',
    originalPrice: 4600,
    stock: 65,
    images: [STUDIO_IMAGES.earbuds],
    rating: 4.8,
    reviewCount: 520,
    soldCount: 2640,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },

  // Row 2 — Gaming Headset, Smartwatch, Sneakers, Kettle, Serum
  {
    id: 'bz-prod-06',
    title: 'Apex 7.1 Wireless Gaming Headset with Boom Mic',
    description: 'Low-latency 2.4GHz audio for PlayStation 5, PS4, PC, and mobile. Soft memory-foam ear cushions, detachable noise-isolating mic, and 28-hour battery.',
    category: 'Gaming',
    originalPrice: 5800,
    stock: 44,
    images: [STUDIO_IMAGES.headset, STUDIO_IMAGES.playstation],
    rating: 4.8,
    reviewCount: 231,
    soldCount: 1120,
    freeShipping: true,
    shippingFee: 0,
    store: 'gaming',
  },
  {
    id: 'bz-prod-07',
    title: 'Chronos S9 Titanium Smartwatch — Health & GPS',
    description: 'Always-on display, Bluetooth calling, SpO2 & heart-rate monitoring, 5 ATM swim waterproofing, and 7-day magnetic battery.',
    category: 'Electronics',
    originalPrice: 6400,
    stock: 50,
    images: [STUDIO_IMAGES.smartwatch],
    rating: 4.8,
    reviewCount: 342,
    soldCount: 1710,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-08',
    title: 'Courtline Minimal Full-Grain Leather Sneakers',
    description: 'Crisp white everyday casual shoes with breathable cotton lining, cushioned insole, and durable stitched sole with burnt-orange heel tab.',
    category: 'Fashion',
    originalPrice: 4400,
    stock: 49,
    images: [STUDIO_IMAGES.sneakers],
    rating: 4.7,
    reviewCount: 198,
    soldCount: 880,
    freeShipping: true,
    shippingFee: 0,
    store: 'fashion',
  },
  {
    id: 'bz-prod-09',
    title: 'Hearth Matte Electric Gooseneck Kettle & Mug Set',
    description: 'Walnut handle pour-over kettle with digital temperature base (40–100°C), keep-warm button, and matching ribbed ceramic mug.',
    category: 'Home & Living',
    originalPrice: 6800,
    stock: 22,
    images: [STUDIO_IMAGES.kettle, STUDIO_IMAGES.grinder],
    rating: 4.8,
    reviewCount: 112,
    soldCount: 490,
    freeShipping: true,
    shippingFee: 0,
    store: 'home',
  },
  {
    id: 'bz-prod-10',
    title: 'Solace 15% Vitamin C Brightening Facial Serum (30ml)',
    description: 'Stabilized Vitamin C with ferulic and hyaluronic acid for clear, hydrated daily glow. Dermatologist tested for all skin types.',
    category: 'Beauty',
    originalPrice: 1900,
    stock: 90,
    images: [STUDIO_IMAGES.serum],
    rating: 4.9,
    reviewCount: 418,
    soldCount: 2890,
    freeShipping: false,
    shippingFee: 150,
    store: 'beauty',
  },

  // Row 3 — Football/Gym, Keyboard, Backpack, Sunglasses, Jacket
  {
    id: 'bz-prod-11',
    title: 'ProMatch Football & Hex Dumbbell Home Gym Pair',
    description: 'Thermally bonded size-5 match soccer ball plus anti-roll rubber-coated dumbbells ideal for home cardio and strength workouts.',
    category: 'Sports & Cricket',
    originalPrice: 4800,
    stock: 36,
    images: [STUDIO_IMAGES.soccerGym],
    rating: 4.8,
    reviewCount: 147,
    soldCount: 640,
    freeShipping: true,
    shippingFee: 0,
    store: 'sports',
  },
  {
    id: 'bz-prod-12',
    title: 'KeyFlow 75% Wireless Mechanical Gaming Keyboard',
    description: 'Hot-swappable tactile switches, rotary volume knob, PBT matte cream & slate keycaps, Bluetooth 5.1 / 2.4GHz / USB-C tri-mode.',
    category: 'Computers',
    originalPrice: 7600,
    stock: 31,
    images: [STUDIO_IMAGES.keyboard],
    rating: 4.9,
    reviewCount: 205,
    soldCount: 790,
    freeShipping: true,
    shippingFee: 0,
    store: 'gaming',
  },
  {
    id: 'bz-prod-13',
    title: 'Nomad Waterproof 22L Laptop & Travel Backpack',
    description: 'Weather-resistant charcoal canvas shell with padded 16-inch laptop sleeve, front organizer zip, and breathable mesh straps.',
    category: 'Fashion',
    originalPrice: 3600,
    stock: 60,
    images: [STUDIO_IMAGES.backpack],
    rating: 4.8,
    reviewCount: 229,
    soldCount: 1050,
    freeShipping: true,
    shippingFee: 0,
    store: 'fashion',
  },
  {
    id: 'bz-prod-14',
    title: 'Riviera Tortoise Polarized UV400 Sunglasses',
    description: 'Hand-polished acetate frames with anti-glare polarized dark lenses, spring hinges, and protective hard travel case.',
    category: 'Accessories',
    originalPrice: 2200,
    stock: 72,
    images: [STUDIO_IMAGES.sunglasses],
    rating: 4.6,
    reviewCount: 144,
    soldCount: 890,
    freeShipping: false,
    shippingFee: 150,
    store: 'fashion',
  },
  {
    id: 'bz-prod-15',
    title: 'StrideTech Olive Lightweight Windbreaker Jacket',
    description: 'Breathable ripstop athletic zip jacket for running, gym warmups, and breezy commutes. Water-repellent and packable.',
    category: 'Fashion',
    originalPrice: 3400,
    stock: 54,
    images: [STUDIO_IMAGES.jacket],
    rating: 4.7,
    reviewCount: 132,
    soldCount: 620,
    freeShipping: true,
    shippingFee: 0,
    store: 'fashion',
  },

  // Row 4 — Cricket Kit, PS4 Controller, Grinder, Lamp, Phone Charger
  {
    id: 'bz-prod-16',
    title: 'Complete Cricket Kit Bag — Bat, Pads, Gloves & Helmet',
    description: 'Full beginner-to-club cricket gear set packed inside a durable wheelie duffel: willow bat, batting pads, leather gloves, thigh guard, and ball.',
    category: 'Sports & Cricket',
    originalPrice: 12800,
    stock: 19,
    images: [STUDIO_IMAGES.cricket],
    rating: 4.9,
    reviewCount: 176,
    soldCount: 530,
    freeShipping: true,
    shippingFee: 0,
    store: 'sports',
  },
  {
    id: 'bz-prod-17',
    title: 'PlayStation PS4 / PS5 DualSense Wireless Controller',
    description: 'Precision analog thumbsticks, vibration feedback, responsive triggers, built-in speaker, and USB-C fast charging for PlayStation & PC.',
    category: 'Gaming',
    originalPrice: 6400,
    stock: 48,
    images: [STUDIO_IMAGES.playstation],
    rating: 4.8,
    reviewCount: 384,
    soldCount: 1920,
    freeShipping: true,
    shippingFee: 0,
    store: 'gaming',
  },
  {
    id: 'bz-prod-18',
    title: 'RoastCraft Manual Burr Coffee Grinder — Walnut Crank',
    description: 'CNC stainless conical burrs with 30 precision grind steps for espresso, V60 pour-over, or French press brewing.',
    category: 'Home & Living',
    originalPrice: 4400,
    stock: 30,
    images: [STUDIO_IMAGES.grinder],
    rating: 4.9,
    reviewCount: 94,
    soldCount: 360,
    freeShipping: true,
    shippingFee: 0,
    store: 'home',
  },
  {
    id: 'bz-prod-19',
    title: 'Luma Architectural Brushed Aluminum LED Desk Lamp',
    description: 'Flicker-free eye-care warm/cool dimming LED strip with weighted base and stepless touch brightness control.',
    category: 'Home & Living',
    originalPrice: 3800,
    stock: 40,
    images: [STUDIO_IMAGES.lamp],
    rating: 4.8,
    reviewCount: 88,
    soldCount: 340,
    freeShipping: true,
    shippingFee: 0,
    store: 'home',
  },
  {
    id: 'bz-prod-20',
    title: '65W GaN Fast USB-C Phone Charger & Braided Cable',
    description: 'Universal dual-port fast charger compatible with smartphones, tablets, earbuds, and thin USB-C laptops with surge protection.',
    category: 'Mobiles',
    originalPrice: 2400,
    stock: 110,
    images: [STUDIO_IMAGES.smartphone],
    rating: 4.8,
    reviewCount: 274,
    soldCount: 1680,
    freeShipping: false,
    shippingFee: 120,
    store: 'tech',
  },

  // Row 5 — Cricket Ball Pack, Cricket Jersey, PS5 Games Bundle, Car Mount, Toy Kit
  {
    id: 'bz-prod-21',
    title: 'Season Red Leather Cricket Ball (Pack of 3)',
    description: 'Hand-stitched 4-piece alum-tanned cricket balls built for consistent bounce, seam durability, and wet-weather grip.',
    category: 'Sports & Cricket',
    originalPrice: 2100,
    stock: 85,
    images: [STUDIO_IMAGES.cricket],
    rating: 4.7,
    reviewCount: 163,
    soldCount: 1240,
    freeShipping: false,
    shippingFee: 150,
    store: 'sports',
  },
  {
    id: 'bz-prod-22',
    title: 'Team Pakistan Breathable Cricket Jersey Shirt',
    description: 'Lightweight sweat-wicking athletic jersey designed for match play, stadium cheering, and everyday summer comfort.',
    category: 'Sports & Cricket',
    originalPrice: 1800,
    stock: 92,
    images: [STUDIO_IMAGES.jacket],
    rating: 4.8,
    reviewCount: 241,
    soldCount: 1560,
    freeShipping: false,
    shippingFee: 150,
    store: 'sports',
  },
  {
    id: 'bz-prod-23',
    title: 'PlayStation 5 Top Action & Football Games Bundle',
    description: 'Physical disc bundle including top football simulation, open-world action adventure, and arcade racing hits for PS5.',
    category: 'Gaming',
    originalPrice: 14000,
    stock: 20,
    images: [STUDIO_IMAGES.playstation],
    rating: 4.9,
    reviewCount: 129,
    soldCount: 510,
    freeShipping: true,
    shippingFee: 0,
    store: 'gaming',
  },
  {
    id: 'bz-prod-24',
    title: 'AutoGrip Magnetic Car Phone Holder & Dash Mount',
    description: '360-degree rotating dashboard/vent smartphone mount with ultra-strong neodymium magnets and one-hand release.',
    category: 'Auto Accessories',
    originalPrice: 1500,
    stock: 130,
    images: [STUDIO_IMAGES.smartphone],
    rating: 4.7,
    reviewCount: 188,
    soldCount: 1430,
    freeShipping: false,
    shippingFee: 120,
    store: 'everyday',
  },
  {
    id: 'bz-prod-25',
    title: 'TurboDrift RC Stunt Car Toy — Rechargeable Kids Gift',
    description: 'All-terrain 4WD remote control toy car with LED headlights, 360-degree flip stunts, and two rechargeable battery packs.',
    category: 'Toys',
    originalPrice: 3200,
    stock: 64,
    images: [STUDIO_IMAGES.heroBanner],
    rating: 4.8,
    reviewCount: 152,
    soldCount: 840,
    freeShipping: true,
    shippingFee: 0,
    store: 'everyday',
  },

  // Page 2 (Items 26–50) — Full second 5x5 grid covering remaining categories!
  {
    id: 'bz-prod-26',
    title: 'ProGrip Cricket Batting Pads & Inner Gloves',
    description: 'Ultra-light high-density foam batting leg guards with breathable knee bolsters and comfortable cotton inner gloves.',
    category: 'Sports & Cricket',
    originalPrice: 4200,
    stock: 41,
    images: [STUDIO_IMAGES.cricket],
    rating: 4.8,
    reviewCount: 97,
    soldCount: 410,
    freeShipping: true,
    shippingFee: 0,
    store: 'sports',
  },
  {
    id: 'bz-prod-27',
    title: 'PlayStation 4 Slim 500GB Console — Renewed Warranty',
    description: 'Tested PS4 Slim gaming console complete with wireless controller, HDMI cable, power lead, and 6-month hardware check warranty.',
    category: 'Gaming',
    originalPrice: 54000,
    stock: 9,
    images: [STUDIO_IMAGES.playstation],
    rating: 4.7,
    reviewCount: 118,
    soldCount: 290,
    freeShipping: true,
    shippingFee: 0,
    store: 'gaming',
  },
  {
    id: 'bz-prod-28',
    title: '20,000mAh Fast Charge Power Bank — Digital Display',
    description: 'Slim airline-safe mobile power bank charging up to 3 smartphones simultaneously with live percentage readout.',
    category: 'Mobiles',
    originalPrice: 3400,
    stock: 80,
    images: [STUDIO_IMAGES.smartphone],
    rating: 4.8,
    reviewCount: 263,
    soldCount: 1540,
    freeShipping: false,
    shippingFee: 150,
    store: 'tech',
  },
  {
    id: 'bz-prod-29',
    title: '4K Smart Android LED TV 43" — Frameless HDR10',
    description: 'Sharp 4K Ultra HD resolution, built-in Wi-Fi, YouTube & Netflix support, Dolby speakers, and sleek narrow bezel.',
    category: 'Electronics',
    originalPrice: 68000,
    stock: 8,
    images: [STUDIO_IMAGES.laptop],
    rating: 4.8,
    reviewCount: 84,
    soldCount: 215,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-30',
    title: 'Veloce Ergonomic Wireless Gaming Mouse — 16000 DPI',
    description: 'Featherweight 62g optical sensor gaming mouse with programmable side buttons and 70-hour rechargeable battery.',
    category: 'Computers',
    originalPrice: 2900,
    stock: 57,
    images: [STUDIO_IMAGES.keyboard],
    rating: 4.7,
    reviewCount: 141,
    soldCount: 730,
    freeShipping: false,
    shippingFee: 150,
    store: 'gaming',
  },
  {
    id: 'bz-prod-31',
    title: 'Adjustable Home Gym Dumbbell Pair (10kg Total)',
    description: 'Compact hex dumbbells with knurled non-slip chrome handles perfect for arms, shoulders, chest, and home fitness.',
    category: 'Sports & Cricket',
    originalPrice: 4600,
    stock: 28,
    images: [STUDIO_IMAGES.soccerGym],
    rating: 4.9,
    reviewCount: 136,
    soldCount: 620,
    freeShipping: true,
    shippingFee: 0,
    store: 'sports',
  },
  {
    id: 'bz-prod-32',
    title: 'Organic Arabica Whole Coffee Beans (500g Bag)',
    description: 'Freshly roasted medium-dark specialty coffee beans with chocolate and caramel tasting notes. Resealable valve bag.',
    category: 'Groceries',
    originalPrice: 2200,
    stock: 95,
    images: [STUDIO_IMAGES.grinder],
    rating: 4.9,
    reviewCount: 173,
    soldCount: 980,
    freeShipping: false,
    shippingFee: 120,
    store: 'home',
  },
  {
    id: 'bz-prod-33',
    title: 'Himalayan Pure Green Tea Loose Leaf Tin (250g)',
    description: 'Handpicked whole green tea leaves packed with natural antioxidants for crisp afternoon cups and calm focus.',
    category: 'Groceries',
    originalPrice: 1200,
    stock: 140,
    images: [STUDIO_IMAGES.kettle],
    rating: 4.8,
    reviewCount: 112,
    soldCount: 860,
    freeShipping: false,
    shippingFee: 100,
    store: 'everyday',
  },
  {
    id: 'bz-prod-34',
    title: 'Non-Stick Ceramic Cookware & Kettle Kitchen Combo',
    description: 'Scratch-resistant ceramic everyday kitchen essential crafted for even heating, effortless pouring, and easy cleanup.',
    category: 'Home & Living',
    originalPrice: 8200,
    stock: 19,
    images: [STUDIO_IMAGES.kettle],
    rating: 4.7,
    reviewCount: 69,
    soldCount: 245,
    freeShipping: true,
    shippingFee: 0,
    store: 'home',
  },
  {
    id: 'bz-prod-35',
    title: 'Niacinamide & Hyaluronic Skin Repair Drops (50ml)',
    description: 'Daily lightweight hydration booster that calms redness, refines pores, and leaves skin balanced and smooth.',
    category: 'Beauty',
    originalPrice: 2400,
    stock: 76,
    images: [STUDIO_IMAGES.serum],
    rating: 4.8,
    reviewCount: 211,
    soldCount: 1190,
    freeShipping: false,
    shippingFee: 140,
    store: 'beauty',
  },
  {
    id: 'bz-prod-36',
    title: 'Daily Multivitamin & Omega-3 Wellness Pack (60 Caps)',
    description: 'Balanced everyday immune, energy, and joint health supplement manufactured in GMP-certified facilities.',
    category: 'Health',
    originalPrice: 2600,
    stock: 68,
    images: [STUDIO_IMAGES.serum],
    rating: 4.8,
    reviewCount: 104,
    soldCount: 610,
    freeShipping: false,
    shippingFee: 130,
    store: 'beauty',
  },
  {
    id: 'bz-prod-37',
    title: '48-Piece Cordless Drill & Home Repair Tool Kit',
    description: 'Rechargeable lithium driver, precision screw bits, tape measure, hammer, and pliers organized inside a hard carry case.',
    category: 'Tools',
    originalPrice: 7400,
    stock: 27,
    images: [STUDIO_IMAGES.backpack],
    rating: 4.8,
    reviewCount: 158,
    soldCount: 680,
    freeShipping: true,
    shippingFee: 0,
    store: 'everyday',
  },
  {
    id: 'bz-prod-38',
    title: 'Portable Cordless Car Vacuum Cleaner — High Suction',
    description: 'Compact 120W USB-rechargeable interior car vacuum with HEPA washable filter, crevice nozzle, and dust brush.',
    category: 'Auto Accessories',
    originalPrice: 3200,
    stock: 52,
    images: [STUDIO_IMAGES.earbuds],
    rating: 4.7,
    reviewCount: 121,
    soldCount: 590,
    freeShipping: false,
    shippingFee: 150,
    store: 'everyday',
  },
  {
    id: 'bz-prod-39',
    title: 'Full HD Car Dash Cam — Night Vision & Loop Record',
    description: 'Wide-angle 170° windshield dash camera with automatic accident lock, night clarity, and easy USB power.',
    category: 'Auto Accessories',
    originalPrice: 4800,
    stock: 34,
    images: [STUDIO_IMAGES.smartwatch],
    rating: 4.7,
    reviewCount: 83,
    soldCount: 310,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-40',
    title: 'Creative Architecture Building Blocks Toy Set (500 Pcs)',
    description: 'BPA-free interlocking STEM construction bricks encouraging creativity, focus, and screen-free play for kids aged 6+.',
    category: 'Toys',
    originalPrice: 2800,
    stock: 58,
    images: [STUDIO_IMAGES.heroBanner],
    rating: 4.9,
    reviewCount: 134,
    soldCount: 720,
    freeShipping: false,
    shippingFee: 150,
    store: 'everyday',
  },
  {
    id: 'bz-prod-41',
    title: 'Atomic Habits & Productivity Hardcover Book Bundle',
    description: 'Top-selling self-improvement and career growth paperback duo printed on crisp glare-free cream reading paper.',
    category: 'Books',
    originalPrice: 1600,
    stock: 112,
    images: [STUDIO_IMAGES.lamp],
    rating: 4.9,
    reviewCount: 319,
    soldCount: 2240,
    freeShipping: false,
    shippingFee: 100,
    store: 'everyday',
  },
  {
    id: 'bz-prod-42',
    title: 'Classic Men’s & Women’s White Running Trainers',
    description: 'Featherweight breathable athletic shoes engineered for walking, jogging, and everyday casual streetwear.',
    category: 'Fashion',
    originalPrice: 3900,
    stock: 61,
    images: [STUDIO_IMAGES.sneakers],
    rating: 4.7,
    reviewCount: 184,
    soldCount: 930,
    freeShipping: true,
    shippingFee: 0,
    store: 'fashion',
  },
  {
    id: 'bz-prod-43',
    title: 'Kids Winter Lightweight Zip Windbreaker Jacket',
    description: 'Warm, durable outdoor school & playground jacket with soft inner lining and smooth weatherproof zipper.',
    category: 'Fashion',
    originalPrice: 2600,
    stock: 46,
    images: [STUDIO_IMAGES.jacket],
    rating: 4.8,
    reviewCount: 92,
    soldCount: 440,
    freeShipping: false,
    shippingFee: 140,
    store: 'fashion',
  },
  {
    id: 'bz-prod-44',
    title: 'PulsePods Mini Low-Latency Mobile Gaming Earbuds',
    description: '45ms low-latency audio mode for PUBG & Call of Duty Mobile, flip metal dock, and clear team voice chat.',
    category: 'Gaming',
    originalPrice: 3200,
    stock: 88,
    images: [STUDIO_IMAGES.earbuds],
    rating: 4.7,
    reviewCount: 279,
    soldCount: 1620,
    freeShipping: false,
    shippingFee: 140,
    store: 'gaming',
  },
  {
    id: 'bz-prod-45',
    title: 'Mirrored HD Digital Action & Vlogging Camera',
    description: 'Compact 4K travel & YouTube camera with wide-angle lens, image stabilization, and waterproof housing.',
    category: 'Electronics',
    originalPrice: 11800,
    stock: 17,
    images: [STUDIO_IMAGES.smartphone],
    rating: 4.6,
    reviewCount: 74,
    soldCount: 260,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-46',
    title: 'Modern Minimalist Study Desk Lamp & Organizer',
    description: 'Brushed aluminum architectural light bar ideal for late-night reading, exams, and focused laptop work.',
    category: 'Home & Living',
    originalPrice: 3200,
    stock: 39,
    images: [STUDIO_IMAGES.lamp],
    rating: 4.8,
    reviewCount: 66,
    soldCount: 295,
    freeShipping: false,
    shippingFee: 180,
    store: 'home',
  },
  {
    id: 'bz-prod-47',
    title: 'Metro Daily Carry Anti-Theft Laptop School Bag',
    description: 'Clean slim backpack with hidden wallet pocket, water-bottle side sleeve, and padded laptop protection.',
    category: 'Accessories',
    originalPrice: 3400,
    stock: 73,
    images: [STUDIO_IMAGES.backpack],
    rating: 4.8,
    reviewCount: 194,
    soldCount: 910,
    freeShipping: true,
    shippingFee: 0,
    store: 'fashion',
  },
  {
    id: 'bz-prod-48',
    title: 'Solstice Polarized Driving Sunglasses — Classic Frame',
    description: 'Glare-cutting UV protection lenses ideal for sunny highway drives and everyday outdoor style.',
    category: 'Accessories',
    originalPrice: 1800,
    stock: 94,
    images: [STUDIO_IMAGES.sunglasses],
    rating: 4.6,
    reviewCount: 116,
    soldCount: 780,
    freeShipping: false,
    shippingFee: 120,
    store: 'fashion',
  },
  {
    id: 'bz-prod-49',
    title: 'Vertex Fitness Smartwatch & Silicone Sport Band',
    description: 'Step counter, sleep tracking, 100+ workout modes, and instant call & WhatsApp notifications on wrist.',
    category: 'Health',
    originalPrice: 4400,
    stock: 62,
    images: [STUDIO_IMAGES.smartwatch],
    rating: 4.7,
    reviewCount: 168,
    soldCount: 840,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
  {
    id: 'bz-prod-50',
    title: 'OfficePro Laptop Sleeve, Keyboard & Headset Bundle',
    description: 'All-in-one remote work and study starter pack combining wireless mechanical keys, crisp headset, and daily carry protection.',
    category: 'Computers',
    originalPrice: 13200,
    stock: 15,
    images: [STUDIO_IMAGES.keyboard, STUDIO_IMAGES.headset],
    rating: 4.9,
    reviewCount: 91,
    soldCount: 330,
    freeShipping: true,
    shippingFee: 0,
    store: 'tech',
  },
];

// Apply exact 50% Christmas Sale reduction across every item in the Everything Store
export const INITIAL_PRODUCTS: Product[] = RAW_ITEMS.map(({ store, ...item }) => {
  const meta = STORE_MAP[store || 'everyday'] || STORE_MAP.everyday;
  return {
    ...item,
    price: Math.round(item.originalPrice * 0.5),
    discountPercent: 50,
    discountReason: 'Christmas Sale',
    sellerId: meta.sellerId,
    sellerName: meta.sellerName,
    storeName: meta.storeName,
    sellerRating: meta.rating,
    estimatedDelivery: '2–4 working days',
    isFlashSale: true,
    isActive: true,
  };
});

export const INITIAL_REVIEWS: Record<string, Review[]> = {
  'bz-prod-01': [
    {
      id: 'rev-1',
      productId: 'bz-prod-01',
      authorId: 'buyer_1',
      authorName: 'Hamza Tariq',
      rating: 5,
      comment: 'Genuine willow ping and the grip feels awesome. At 50% off it is an unbeatable deal.',
    },
    {
      id: 'rev-2',
      productId: 'bz-prod-01',
      authorId: 'buyer_2',
      authorName: 'Usman Farooq',
      rating: 5,
      comment: 'Delivered to Rawalpindi in 2 days, ball seam is super tight.',
    },
  ],
  'bz-prod-02': [
    {
      id: 'rev-3',
      productId: 'bz-prod-02',
      authorId: 'buyer_3',
      authorName: 'Bilal Siddiqui',
      rating: 5,
      comment: 'Sealed box, silent fan, lightning-fast loading times on 4K TV.',
    },
  ],
  'bz-prod-03': [
    {
      id: 'rev-4',
      productId: 'bz-prod-03',
      authorId: 'buyer_4',
      authorName: 'Sana Raza',
      rating: 5,
      comment: 'Crisp display and great camera photos even indoors.',
    },
  ],
};

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function calcDiscountPercent(price: number, originalPrice: number): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function compressImageFile(file: File, maxDimension = 720, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const objectUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(file)
        : null;

    const cleanup = () => {
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore
        }
      }
    };

    const drawToCompressedDataUrl = (src: string) => {
      const img = new Image();
      img.onerror = () => {
        cleanup();
        reject(new Error('Could not process the selected image.'));
      };
      img.onload = () => {
        try {
          const longest = Math.max(img.width, img.height, 1);
          const scale = Math.min(1, maxDimension / longest);
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            reject(new Error('Canvas compression unavailable.'));
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const out = canvas.toDataURL('image/jpeg', quality);
          cleanup();
          resolve(out);
        } catch {
          cleanup();
          reject(new Error('Could not compress the selected image.'));
        }
      };
      img.src = src;
    };

    if (objectUrl) {
      drawToCompressedDataUrl(objectUrl);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => drawToCompressedDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  });
}

/** Crisp inline SVG placeholder for any broken product/upload image (zero network cost). */
export const PRODUCT_IMAGE_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" fill="none">
      <rect width="320" height="240" fill="#F9FAFB"/>
      <rect x="116" y="70" width="88" height="72" rx="12" fill="#FEE2E2" stroke="#DC2626" stroke-width="3"/>
      <path d="M132 118l18-20 14 14 14-16 14 22H132z" fill="#DC2626" fill-opacity="0.75"/>
      <circle cx="144" cy="88" r="6" fill="#DC2626"/>
      <text x="160" y="172" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#6B7280">Big Bazaar</text>
      <text x="160" y="191" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#9CA3AF">Image unavailable</text>
    </svg>`
  );

export function applyImageFallback(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = PRODUCT_IMAGE_FALLBACK;
}

