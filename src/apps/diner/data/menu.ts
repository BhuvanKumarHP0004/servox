import type { ApiMenuItem } from '../../lib/servoxApi';

export type Category = 'Starters' | 'Mains' | 'Breads' | 'Drinks & Sweets';

export type Availability =
  | { status: 'ready'; etaMin: number }
  | { status: 'low'; left: number }
  | { status: 'soldout' };

export interface Dish {
  id: string;
  menuItemId?: number;
  name: string;
  category: Category;
  style: string;
  veg: boolean;
  price: number;
  stockQty?: number;
  rating: number;
  ratingCount: number;
  heat: 0 | 1 | 2 | 3;
  description: string;
  imageUrl: string;
  fallbackImageUrls: string[];
  imageAlt: string;
  availability: Availability;
  tags: string[];
  similarTo?: string[];
}

export const CATEGORIES: readonly ('All' | Category)[] = [
  'All',
  'Starters',
  'Mains',
  'Breads',
  'Drinks & Sweets',
] as const;

const CURATED_NAME_TO_DB_NAME: Record<string, string> = {
  'hyderabadi chicken biryani': 'chicken biryani',
  'madras filter coffee': 'filter coffee',
  'masala chai': 'masala tea',
  'mango lassi': 'sweet lassi',
  'sambar vada': 'medu vada',
  'laccha paratha': 'malabar parota',
};

const CATEGORY_FALLBACK_IMAGE: Record<Category, string> = {
  Starters:
    'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=600&h=600&q=80',
  Mains:
    'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&h=600&q=80',
  Breads:
    'https://plus.unsplash.com/premium_photo-1726790433701-83a46816bc91?auto=format&fit=crop&w=600&h=600&q=80',
  'Drinks & Sweets':
    'https://images.unsplash.com/photo-1758387941825-a6ecaec9c14d?auto=format&fit=crop&w=600&h=600&q=80',
};

export function mapBackendCategoryToDiner(rawCategory: string): Category {
  const c = rawCategory.trim().toLowerCase();
  if (c === 'beverages' || c === 'drinks & sweets' || c === 'desserts') {
    return 'Drinks & Sweets';
  }
  if (c === 'breads') return 'Breads';
  if (c === 'main course' || c === 'rice' || c === 'mains') return 'Mains';
  return 'Starters';
}

function toAvailability(item: ApiMenuItem): Availability {
  if (!item.is_available || item.stock_qty <= 0) {
    return { status: 'soldout' };
  }
  if (item.stock_qty <= Math.max(1, item.low_stock_threshold ?? 5)) {
    return { status: 'low', left: item.stock_qty };
  }
  return { status: 'ready', etaMin: item.prep_time_minutes || 10 };
}

function isVegName(name: string): boolean {
  return !/\b(chicken|mutton|lamb|fish|prawn|egg|keema|meat)\b/i.test(name);
}

export function mergeBackendMenuWithCurated(
  apiMenu: ApiMenuItem[],
  curatedMenu: Dish[] = INITIAL_MENU
): Dish[] {
  if (!Array.isArray(apiMenu) || apiMenu.length === 0) {
    return curatedMenu;
  }

  const byNormalizedName = new Map<string, ApiMenuItem>();
  for (const row of apiMenu) {
    byNormalizedName.set(row.name.trim().toLowerCase(), row);
  }

  const matchedDbIds = new Set<number>();

  const enrichedCurated = curatedMenu.map((dish) => {
    const key = dish.name.trim().toLowerCase();
    const mappedKey = CURATED_NAME_TO_DB_NAME[key] ?? key;
    const match =
      byNormalizedName.get(key) ??
      byNormalizedName.get(mappedKey) ??
      apiMenu.find((row) =>
        (row.aliases ?? []).some((a) => a.trim().toLowerCase() === key)
      );

    if (!match) return dish;
    matchedDbIds.add(match.id);
    return {
      ...dish,
      menuItemId: match.id,
      price: match.price_inr,
      stockQty: match.stock_qty,
      availability: toAvailability(match),
    };
  });

  const extraDbDishes: Dish[] = apiMenu
    .filter((row) => !matchedDbIds.has(row.id))
    .map((row) => {
      const category = mapBackendCategoryToDiner(row.category);
      const veg = isVegName(row.name);
      const fallbackUrl = CATEGORY_FALLBACK_IMAGE[category];
      return {
        id: `db-${row.id}`,
        menuItemId: row.id,
        name: row.name,
        category,
        style: row.category.toUpperCase(),
        veg,
        price: row.price_inr,
        stockQty: row.stock_qty,
        rating: 4.7,
        ratingCount: Math.max(40, (row.order_count ?? 0) + 65),
        heat: veg ? 1 : 2,
        description:
          row.aliases && row.aliases.length > 0
            ? `Prepared fresh to order • Known as ${row.aliases.slice(0, 2).join(', ')}.`
            : `${row.category} specialty prepared fresh in the Servox kitchen.`,
        imageUrl: fallbackUrl,
        fallbackImageUrls: [fallbackUrl],
        imageAlt: `${row.name} plated fresh at Servox`,
        availability: toAvailability(row),
        tags: [
          veg ? 'veg' : 'non-veg',
          category.toLowerCase(),
          ...(row.aliases ?? []).slice(0, 2),
        ],
      };
    });

  return [...enrichedCurated, ...extraDbDishes];
}

export const INITIAL_MENU: Dish[] = [
  {
    id: 'paneer-tikka',
    name: 'Paneer Tikka',
    category: 'Starters',
    style: 'TANDOOR',
    veg: true,
    price: 260,
    rating: 4.8,
    ratingCount: 184,
    heat: 2,
    description:
      'Char-kissed cottage cheese marinated in hung curd, Kashmiri chili & roasted ajwain.',
    imageUrl:
      'https://images.unsplash.com/photo-1680991172715-4074203a40d3?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1781332146569-9c5093bc2ca5?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of charred paneer tikka skewers with pickled onion rings',
    availability: { status: 'ready', etaMin: 12 },
    tags: ['veg', 'spicy', 'tandoor', 'starter'],
  },
  {
    id: 'garlic-naan',
    name: 'Garlic Naan',
    category: 'Breads',
    style: 'BREADS',
    veg: true,
    price: 90,
    rating: 4.7,
    ratingCount: 312,
    heat: 0,
    description:
      'Hand-stretched tandoori leavened flatbread brushed with roasted garlic ghee & cilantro.',
    imageUrl:
      'https://plus.unsplash.com/premium_photo-1726790433701-83a46816bc91?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://plus.unsplash.com/premium_photo-1663853052061-bf9e7efb30f9?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of blistered garlic naan flatbread with herbs and melted butter',
    availability: { status: 'ready', etaMin: 6 },
    tags: ['veg', 'bread'],
  },
  {
    id: 'butter-chicken',
    name: 'Butter Chicken',
    category: 'Mains',
    style: 'GRAVY',
    veg: false,
    price: 360,
    rating: 4.9,
    ratingCount: 428,
    heat: 1,
    description:
      'Tandoor-smoked chicken simmered in velvety heirloom tomato & kasuri methi butter gravy.',
    imageUrl:
      'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1772730064951-89b427965dbc?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of rich orange butter chicken curry swirled with cream',
    availability: { status: 'soldout' },
    tags: ['non-veg', 'gravy', 'mild'],
    similarTo: ['paneer-butter-masala', 'hyderabadi-biryani'],
  },
  {
    id: 'paneer-butter-masala',
    name: 'Paneer Butter Masala',
    category: 'Mains',
    style: 'GRAVY',
    veg: true,
    price: 310,
    rating: 4.8,
    ratingCount: 256,
    heat: 1,
    description:
      'Soft malai paneer folded into slow-simmered cashew, tomato & white butter makhani.',
    imageUrl:
      'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of creamy paneer butter masala curry in a bowl',
    availability: { status: 'ready', etaMin: 10 },
    tags: ['veg', 'gravy', 'mild', 'less oil'],
  },
  {
    id: 'hyderabadi-biryani',
    name: 'Hyderabadi Chicken Biryani',
    category: 'Mains',
    style: 'BIRYANI',
    veg: false,
    price: 390,
    rating: 4.9,
    ratingCount: 389,
    heat: 2,
    description:
      'Aged basmati rice steamed on dum with saffron, crispy birista, mint & spiced chicken.',
    imageUrl:
      'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of aromatic Hyderabadi chicken biryani topped with fried onions',
    availability: { status: 'ready', etaMin: 16 },
    tags: ['non-veg', 'spicy', 'biryani'],
  },
  {
    id: 'dal-makhani',
    name: 'Dal Makhani',
    category: 'Mains',
    style: 'GRAVY',
    veg: true,
    price: 270,
    rating: 4.8,
    ratingCount: 215,
    heat: 1,
    description:
      '24-hour black urad lentils finished over charcoal with smoked ghee & fresh cream.',
    imageUrl:
      'https://images.unsplash.com/photo-1788601988466-9f361c34c6cb?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1742599361498-79824d24e355?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of slow-cooked dal makhani with cream swirl and flatbread',
    availability: { status: 'ready', etaMin: 11 },
    tags: ['veg', 'gravy', 'mild'],
  },
  {
    id: 'masala-dosa',
    name: 'Masala Dosa',
    category: 'Starters',
    style: 'SOUTH',
    veg: true,
    price: 180,
    rating: 4.7,
    ratingCount: 194,
    heat: 1,
    description:
      'Crisp fermented rice-lentil crepe stuffed with turmeric potato mash, served with sambar.',
    imageUrl:
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of crisp golden masala dosa with coconut chutney and sambar',
    availability: { status: 'ready', etaMin: 9 },
    tags: ['veg', 'south-indian', 'less oil'],
  },
  {
    id: 'sambar-vada',
    name: 'Sambar Vada',
    category: 'Starters',
    style: 'CHAAT',
    veg: true,
    price: 130,
    rating: 4.6,
    ratingCount: 118,
    heat: 2,
    description:
      'Crisp urad dal medu vadas soaked in piping hot drumstick sambar & tempered mustard.',
    imageUrl:
      'https://images.unsplash.com/photo-1730191843435-073792ba22bc?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://plus.unsplash.com/premium_photo-1668618295065-4d6b9d541629?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of golden medu vada served with sambar and coconut chutney',
    availability: { status: 'ready', etaMin: 7 },
    tags: ['veg', 'spicy', 'south-indian'],
  },
  {
    id: 'tandoori-chicken',
    name: 'Tandoori Chicken',
    category: 'Starters',
    style: 'TANDOOR',
    veg: false,
    price: 340,
    rating: 4.7,
    ratingCount: 204,
    heat: 3,
    description:
      'Half spring chicken blistered over glowing Binchotan embers with lime & chaat masala.',
    imageUrl:
      'https://images.unsplash.com/photo-1610057099431-d73a1c9d2f2f?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1617692855027-33b14f061079?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of smoky charred tandoori chicken with lime wedges',
    availability: { status: 'soldout' },
    tags: ['non-veg', 'spicy', 'tandoor'],
    similarTo: ['paneer-tikka', 'hyderabadi-biryani'],
  },
  {
    id: 'laccha-paratha',
    name: 'Laccha Paratha',
    category: 'Breads',
    style: 'BREADS',
    veg: true,
    price: 85,
    rating: 4.5,
    ratingCount: 92,
    heat: 0,
    description:
      'Flaky multi-layered whole-wheat spiral flatbread baked crisp in our clay oven.',
    imageUrl:
      'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://plus.unsplash.com/premium_photo-1663853052061-bf9e7efb30f9?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of flaky layered Indian laccha paratha flatbread',
    availability: { status: 'low', left: 2 },
    tags: ['veg', 'bread'],
  },
  {
    id: 'gulab-jamun',
    name: 'Gulab Jamun',
    category: 'Drinks & Sweets',
    style: 'DESSERT',
    veg: true,
    price: 140,
    rating: 4.9,
    ratingCount: 277,
    heat: 0,
    description:
      'Warm khoya dumplings steeped in saffron-rosewater syrup with crushed green pistachios.',
    imageUrl:
      'https://images.unsplash.com/photo-1593701461250-d7b22dfd3a77?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of warm golden gulab jamun soaked in saffron syrup',
    availability: { status: 'ready', etaMin: 5 },
    tags: ['veg', 'dessert', 'sweet'],
  },
  {
    id: 'mango-lassi',
    name: 'Mango Lassi',
    category: 'Drinks & Sweets',
    style: 'DRINK',
    veg: true,
    price: 150,
    rating: 4.6,
    ratingCount: 163,
    heat: 0,
    description:
      'Chilled Alphonso mango puree churned with cultured dahi & a pinch of green cardamom.',
    imageUrl:
      'https://images.unsplash.com/photo-1778449270554-3e5b17cfebc6?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1774428755046-f1a9b662ecb8?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Overhead view of golden mango lassi yogurt drink garnished with cardamom',
    availability: { status: 'low', left: 2 },
    tags: ['veg', 'drink', 'sweet'],
  },
  {
    id: 'masala-chai',
    name: 'Masala Chai',
    category: 'Drinks & Sweets',
    style: 'CHAI',
    veg: true,
    price: 70,
    rating: 4.8,
    ratingCount: 341,
    heat: 1,
    description:
      'Assam CTC brewed slowly with crushed ginger, green cardamom pods, clove & whole milk.',
    imageUrl:
      'https://images.unsplash.com/photo-1761483281417-778013dc0177?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://plus.unsplash.com/premium_photo-1674406481284-43eba097a291?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Glass of steaming spiced Indian masala chai on wood',
    availability: { status: 'ready', etaMin: 4 },
    tags: ['veg', 'drink', 'chai'],
  },
  {
    id: 'filter-coffee',
    name: 'Madras Filter Coffee',
    category: 'Drinks & Sweets',
    style: 'COFFEE',
    veg: true,
    price: 95,
    rating: 4.9,
    ratingCount: 229,
    heat: 0,
    description:
      'Chikmagalur single-estate decoction pulled high with frothy A2 milk in a brass dabarah.',
    imageUrl:
      'https://images.unsplash.com/photo-1758387941825-a6ecaec9c14d?auto=format&fit=crop&w=600&h=600&q=80',
    fallbackImageUrls: [
      'https://plus.unsplash.com/premium_photo-1723559972702-2659e41dbb5b?auto=format&fit=crop&w=600&h=600&q=80',
    ],
    imageAlt: 'Traditional brass filter coffee cup with frothy crema',
    availability: { status: 'ready', etaMin: 4 },
    tags: ['veg', 'drink', 'south-indian'],
  },
];
