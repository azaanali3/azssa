import type { Product } from '../types/marketplace';

interface KeywordAlias {
  label: string;
  query: string;
  category: string;
  triggers: string[];
}

export const KEYWORD_SUGGESTIONS: KeywordAlias[] = [
  // Cricket & Sports
  { label: 'Cricket Bat', query: 'Cricket Bat', category: 'Sports & Cricket', triggers: ['cri', 'crick', 'cricket', 'bat', 'sp', 'sport'] },
  { label: 'Cricket Ball', query: 'Cricket Ball', category: 'Sports & Cricket', triggers: ['cri', 'crick', 'cricket', 'ball', 'red ball'] },
  { label: 'Cricket Kit', query: 'Cricket Kit', category: 'Sports & Cricket', triggers: ['cri', 'crick', 'cricket', 'kit', 'pad'] },
  { label: 'Cricket Jersey', query: 'Cricket Jersey', category: 'Sports & Cricket', triggers: ['cri', 'crick', 'cricket', 'jersey', 'shirt', 'sh'] },
  { label: 'Cricket Batting Pads', query: 'Cricket Batting Pads', category: 'Sports & Cricket', triggers: ['cri', 'pad', 'glov', 'cricket'] },
  { label: 'Football & Gym Set', query: 'Football', category: 'Sports & Cricket', triggers: ['foot', 'ball', 'soc', 'gym', 'dumb', 'sp', 'fit'] },

  // PlayStation & Gaming
  { label: 'PlayStation 5', query: 'PlayStation 5', category: 'Gaming', triggers: ['ps', 'ps5', 'play', 'playstation', 'game', 'gam', 'con'] },
  { label: 'PlayStation Games', query: 'PlayStation 5 Top Action', category: 'Gaming', triggers: ['ps', 'ps5', 'play', 'playstation', 'game', 'gam', 'disc'] },
  { label: 'PS4 Controller', query: 'Controller', category: 'Gaming', triggers: ['ps', 'ps4', 'ps5', 'play', 'dual', 'ctrl', 'con', 'game'] },
  { label: 'PlayStation 4 Slim', query: 'PlayStation 4', category: 'Gaming', triggers: ['ps', 'ps4', 'play', 'playstation', 'game'] },
  { label: 'Gaming Headset', query: 'Gaming Headset', category: 'Gaming', triggers: ['he', 'head', 'headset', 'ps', 'game', 'gam', 'aud', 'mic'] },
  { label: 'Gaming Earbuds', query: 'Gaming Earbuds', category: 'Gaming', triggers: ['ear', 'pod', 'game', 'pubg', 'mob'] },

  // Mobiles & Electronics
  { label: 'Mobile Phones', query: 'Smartphone', category: 'Mobiles', triggers: ['mob', 'mobile', 'ph', 'phone', 'sm', 'smart', 'cell'] },
  { label: 'Smartphones 5G', query: '5G Smartphone', category: 'Mobiles', triggers: ['mob', 'ph', 'phone', 'sm', '5g', 'cam'] },
  { label: 'Fast USB-C Chargers', query: 'Charger', category: 'Mobiles', triggers: ['mob', 'ph', 'ch', 'charg', 'usb', 'cab'] },
  { label: 'Power Banks', query: 'Power Bank', category: 'Mobiles', triggers: ['mob', 'ph', 'pow', 'batt', 'bank'] },
  { label: 'Wireless Earbuds', query: 'Earbuds', category: 'Electronics', triggers: ['ear', 'bud', 'air', 'aud', 'he', 'blue', 'bt'] },
  { label: 'Smart TV 4K', query: 'Smart Android LED TV', category: 'Electronics', triggers: ['tv', 'led', '4k', 'scr', 'tel'] },
  { label: 'Action & Vlog Camera', query: 'Camera', category: 'Electronics', triggers: ['cam', 'vlog', '4k', 'pho'] },

  // Laptops & PC
  { label: 'Laptops & Ultrabooks', query: 'Laptop', category: 'Computers', triggers: ['lap', 'laptop', 'pc', 'comp', 'mac', 'note', 'ul'] },
  { label: 'Mechanical Keyboard', query: 'Keyboard', category: 'Computers', triggers: ['key', 'kb', 'pc', 'lap', 'game', 'mech'] },
  { label: 'Wireless Gaming Mouse', query: 'Mouse', category: 'Computers', triggers: ['mou', 'pc', 'lap', 'game'] },
  { label: 'Laptop Backpack', query: 'Backpack', category: 'Fashion', triggers: ['bag', 'back', 'lap', 'sch', 'tr'] },

  // Fashion, Footwear & Watches
  { label: 'Sneakers & Shoes', query: 'Sneakers', category: 'Fashion', triggers: ['sh', 'shoe', 'sneak', 'train', 'run', 'fash', 'foot'] },
  { label: 'Running Trainers', query: 'Trainers', category: 'Fashion', triggers: ['sh', 'shoe', 'run', 'train', 'gym'] },
  { label: 'Smartwatches', query: 'Smartwatch', category: 'Electronics', triggers: ['wa', 'watch', 'smart', 'fit', 'clock', 'band'] },
  { label: 'Fitness Watch', query: 'Fitness Smartwatch', category: 'Health', triggers: ['wa', 'watch', 'fit', 'gym', 'health'] },
  { label: 'Jackets & Windbreakers', query: 'Jacket', category: 'Fashion', triggers: ['jack', 'win', 'coat', 'sh', 'fash', 'kid'] },
  { label: 'Polarized Sunglasses', query: 'Sunglasses', category: 'Accessories', triggers: ['sun', 'glas', 'sh', 'driv', 'acc'] },

  // Home, Kitchen, Beauty, Groceries, Toys, Books, Tools, Auto
  { label: 'Electric Gooseneck Kettle', query: 'Kettle', category: 'Home & Living', triggers: ['ket', 'home', 'kit', 'tea', 'cof', 'app'] },
  { label: 'Coffee Grinder & Beans', query: 'Coffee', category: 'Home & Living', triggers: ['cof', 'grin', 'gro', 'bean', 'kit'] },
  { label: 'LED Desk Lamps', query: 'Lamp', category: 'Home & Living', triggers: ['la', 'lamp', 'light', 'desk', 'led', 'home'] },
  { label: 'Vitamin C Serum', query: 'Serum', category: 'Beauty', triggers: ['be', 'beau', 'skin', 'ser', 'vit', 'glow', 'face'] },
  { label: 'Multivitamins & Health', query: 'Multivitamin', category: 'Health', triggers: ['he', 'heal', 'vit', 'med', 'fit'] },
  { label: 'Green Tea & Groceries', query: 'Green Tea', category: 'Groceries', triggers: ['gro', 'tea', 'food', 'kit'] },
  { label: 'Remote Control Toy Car', query: 'RC Stunt Car', category: 'Toys', triggers: ['toy', 'kid', 'car', 'rc', 'gift'] },
  { label: 'Building Blocks Toy Set', query: 'Building Blocks', category: 'Toys', triggers: ['toy', 'kid', 'block', 'lego', 'gift'] },
  { label: 'Books & Productivity', query: 'Book', category: 'Books', triggers: ['book', 'read', 'hab', 'stu'] },
  { label: 'Cordless Drill Tool Kit', query: 'Tool Kit', category: 'Tools', triggers: ['tool', 'drill', 'fix', 'home', 'rep'] },
  { label: 'Car Phone Holder', query: 'Car Phone', category: 'Auto Accessories', triggers: ['car', 'auto', 'hold', 'ph', 'mob', 'driv'] },
  { label: 'Car Vacuum Cleaner', query: 'Car Vacuum', category: 'Auto Accessories', triggers: ['car', 'auto', 'vac', 'clean'] },
  { label: 'Car Dash Cam', query: 'Dash Cam', category: 'Auto Accessories', triggers: ['car', 'auto', 'cam', 'dash'] },
];

export interface SearchSuggestionsResult {
  keywords: { label: string; query: string; category: string }[];
  products: Product[];
}

export function getSmartSuggestions(rawQuery: string, products: Product[]): SearchSuggestionsResult {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return { keywords: [], products: [] };

  const scoredKeywords = KEYWORD_SUGGESTIONS.map((item) => {
    const labelLower = item.label.toLowerCase();
    const catLower = item.category.toLowerCase();
    let score = 0;

    if (item.triggers.some((t) => t === q)) score += 100;
    else if (item.triggers.some((t) => t.startsWith(q) || q.startsWith(t))) score += 75;

    if (labelLower.startsWith(q)) score += 90;
    else if (labelLower.split(/\s+/).some((word) => word.startsWith(q))) score += 60;
    else if (labelLower.includes(q)) score += 35;

    if (catLower.includes(q)) score += 20;

    return { item, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ item }) => ({
      label: item.label,
      query: item.query,
      category: item.category,
    }));

  const matchedProducts = products
    .filter((p) => p.isActive)
    .map((p) => {
      const hay = `${p.title} ${p.category} ${p.description} ${p.storeName}`.toLowerCase();
      let score = 0;
      if (p.title.toLowerCase().startsWith(q)) score += 80;
      else if (p.title.toLowerCase().includes(q)) score += 50;
      else if (p.category.toLowerCase().includes(q)) score += 30;
      else if (hay.includes(q)) score += 15;

      // Also boost products matching top keyword suggestion
      if (score === 0 && scoredKeywords.length > 0) {
        for (const kw of scoredKeywords.slice(0, 3)) {
          if (hay.includes(kw.query.toLowerCase().split(' ')[0])) {
            score += 20;
            break;
          }
        }
      }
      return { product: p, score };
    })
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((e) => e.product);

  return { keywords: scoredKeywords, products: matchedProducts };
}

export function productMatchesSmartQuery(product: Product, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = `${product.title} ${product.category} ${product.storeName} ${product.description}`.toLowerCase();
  if (hay.includes(q)) return true;

  // Match via smart nickname/prefix triggers (e.g., "cri", "ps", "mob", "ph", "lap")
  const matchingTerms = KEYWORD_SUGGESTIONS.filter(
    (kw) =>
      kw.triggers.some((t) => t === q || t.startsWith(q) || (q.length >= 2 && q.startsWith(t))) ||
      kw.label.toLowerCase().includes(q)
  ).map((kw) => kw.query.toLowerCase());

  if (matchingTerms.some((term) => hay.includes(term) || hay.includes(term.split(' ')[0]))) {
    return true;
  }
  return false;
}
