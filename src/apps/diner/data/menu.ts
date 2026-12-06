export type Category = 'Starters' | 'Mains' | 'Breads' | 'Drinks & Sweets';

export type Availability =
  | { status: 'ready'; etaMin: number }
  | { status: 'low'; left: number }
  | { status: 'soldout' };

export type DishSpotlight = 'best-seller' | 'chefs-special' | 'fast-moving';

export interface Dish {
  id: string;
  name: string;
  category: Category;
  style: string;
  veg: boolean;
  price: number;
  originalPrice?: number;
  rating: number;
  ratingCount: number;
  heat: 0 | 1 | 2 | 3;
  description: string;
  imageUrl: string;
  fallbackImageUrls: string[];
  imageAlt: string;
  availability: Availability;
  spotlight?: DishSpotlight;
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

export const INITIAL_MENU: Dish[] = [
  {
    id: 'paneer-tikka',
    name: 'Avocado Toast & Burrata',
    category: 'Starters',
    style: 'BRUNCH',
    veg: true,
    price: 235,
    originalPrice: 270,
    rating: 4.8,
    ratingCount: 184,
    heat: 1,
    description:
      'Sourdough toast layered with smashed avocado, chili flakes & sea salt.',
    imageUrl:
      'https://images.unsplash.com/photo-1719520670204-dbe1903a789f?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Artisan avocado toast plated on ceramic stoneware',
    availability: { status: 'ready', etaMin: 9 },
    spotlight: 'best-seller',
    tags: ['veg', 'spicy', 'brunch', 'starter'],
  },
  {
    id: 'garlic-naan',
    name: 'Butter Croissant & Jam',
    category: 'Breads',
    style: 'BAKERY',
    veg: true,
    price: 135,
    originalPrice: 165,
    rating: 4.7,
    ratingCount: 312,
    heat: 0,
    description:
      'Flaky French-butter laminated croissant served warm with berry compote.',
    imageUrl:
      'https://images.unsplash.com/photo-1769138886359-fbfae1967b67?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1720692739658-ee952b1aebb1?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Golden flaky butter croissant served beside a cafe latte',
    availability: { status: 'ready', etaMin: 5 },
    spotlight: 'fast-moving',
    tags: ['veg', 'bread'],
  },
  {
    id: 'butter-chicken',
    name: 'Eggs Benedict Royale',
    category: 'Mains',
    style: 'BRUNCH',
    veg: false,
    price: 295,
    rating: 4.9,
    ratingCount: 428,
    heat: 0,
    description:
      'Poached farm eggs over toasted brioche with velvety hollandaise & greens.',
    imageUrl:
      'https://images.unsplash.com/photo-1767425316158-4a4fc67b99d0?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Eggs Benedict plated with side greens on white ceramic',
    availability: { status: 'soldout' },
    tags: ['non-veg', 'brunch', 'mild'],
    similarTo: ['paneer-butter-masala', 'hyderabadi-biryani'],
  },
  {
    id: 'paneer-butter-masala',
    name: 'Creamy Pesto Penne',
    category: 'Mains',
    style: 'PASTA',
    veg: true,
    price: 265,
    originalPrice: 310,
    rating: 4.8,
    ratingCount: 256,
    heat: 1,
    description:
      'Al dente penne tossed in basil pesto, roasted pine nuts & aged parmesan.',
    imageUrl:
      'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1569096651661-820d0de8b4ab?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Freshly plated pasta with herbs and parmesan',
    availability: { status: 'ready', etaMin: 10 },
    spotlight: 'chefs-special',
    tags: ['veg', 'pasta', 'mild', 'less oil'],
  },
  {
    id: 'hyderabadi-biryani',
    name: 'Grilled Club Sandwich',
    category: 'Mains',
    style: 'PANINI',
    veg: false,
    price: 255,
    rating: 4.9,
    ratingCount: 389,
    heat: 1,
    description:
      'Triple-decker toasted sourdough with herb chicken, cheddar & crisp lettuce.',
    imageUrl:
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1719520670204-dbe1903a789f?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Stacked toasted club sandwich cut diagonally on a wooden board',
    availability: { status: 'ready', etaMin: 12 },
    spotlight: 'best-seller',
    tags: ['non-veg', 'sandwich'],
  },
  {
    id: 'dal-makhani',
    name: 'Margherita Flatbread',
    category: 'Mains',
    style: 'OVEN',
    veg: true,
    price: 245,
    originalPrice: 285,
    rating: 4.8,
    ratingCount: 215,
    heat: 1,
    description:
      'Stone-baked flatbread topped with San Marzano tomato, fior di latte & basil.',
    imageUrl:
      'https://images.unsplash.com/photo-1569096651661-820d0de8b4ab?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1539614474468-f423a2d2270c?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Artisan margherita flatbread pizza with melted mozzarella and basil',
    availability: { status: 'ready', etaMin: 11 },
    spotlight: 'fast-moving',
    tags: ['veg', 'oven', 'mild'],
  },
  {
    id: 'masala-dosa',
    name: 'Blueberry Pancakes',
    category: 'Starters',
    style: 'SWEET',
    veg: true,
    price: 215,
    rating: 4.7,
    ratingCount: 194,
    heat: 0,
    description:
      'Fluffy buttermilk pancake stack with wild blueberries & warm maple butter.',
    imageUrl:
      'https://images.unsplash.com/photo-1575853121743-60c24f0a7502?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Stack of golden pancakes drizzled with syrup and berries',
    availability: { status: 'ready', etaMin: 9 },
    spotlight: 'best-seller',
    tags: ['veg', 'sweet', 'less oil'],
  },
  {
    id: 'sambar-vada',
    name: 'Belgian Berry Waffles',
    category: 'Starters',
    style: 'WAFFLE',
    veg: true,
    price: 210,
    rating: 4.6,
    ratingCount: 118,
    heat: 0,
    description:
      'Crisp golden Belgian waffles topped with whipped mascarpone & berries.',
    imageUrl:
      'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1575853121743-60c24f0a7502?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Belgian waffles dusted with sugar and fresh berries on plate',
    availability: { status: 'ready', etaMin: 7 },
    tags: ['veg', 'sweet'],
  },
  {
    id: 'tandoori-chicken',
    name: 'Spiced Chicken Panini',
    category: 'Starters',
    style: 'GRILL',
    veg: false,
    price: 270,
    rating: 4.7,
    ratingCount: 204,
    heat: 2,
    description:
      'Pressed ciabatta filled with char-grilled chicken, jalapenos & smoked gouda.',
    imageUrl:
      'https://images.unsplash.com/photo-1539614474468-f423a2d2270c?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Pressed artisan sandwich with melted cheese and herbs',
    availability: { status: 'soldout' },
    tags: ['non-veg', 'spicy', 'grill'],
    similarTo: ['paneer-tikka', 'hyderabadi-biryani'],
  },
  {
    id: 'laccha-paratha',
    name: 'Brioche Cinnamon Roll',
    category: 'Breads',
    style: 'BAKERY',
    veg: true,
    price: 145,
    rating: 4.5,
    ratingCount: 92,
    heat: 0,
    description:
      'Warm swirled brioche roll glazed with Madagascar vanilla cream-cheese icing.',
    imageUrl:
      'https://images.unsplash.com/photo-1748016276327-d7d8f9636370?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1769138886359-fbfae1967b67?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Freshly baked cafe pastry with coffee',
    availability: { status: 'low', left: 2 },
    spotlight: 'fast-moving',
    tags: ['veg', 'bread'],
  },
  {
    id: 'gulab-jamun',
    name: 'New York Cheesecake',
    category: 'Drinks & Sweets',
    style: 'DESSERT',
    veg: true,
    price: 195,
    originalPrice: 230,
    rating: 4.9,
    ratingCount: 277,
    heat: 0,
    description:
      'Velvety baked vanilla bean cheesecake on a toasted biscuit crust.',
    imageUrl:
      'https://images.unsplash.com/photo-1533134486753-c833f0ed4866?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1559203206-dc1d3857ec33?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Slice of creamy baked cheesecake on a dessert plate',
    availability: { status: 'ready', etaMin: 5 },
    spotlight: 'chefs-special',
    tags: ['veg', 'dessert', 'sweet'],
  },
  {
    id: 'mango-lassi',
    name: 'Warm Walnut Brownie',
    category: 'Drinks & Sweets',
    style: 'DESSERT',
    veg: true,
    price: 160,
    rating: 4.6,
    ratingCount: 163,
    heat: 0,
    description:
      'Fudgy 70% dark chocolate brownie studded with roasted walnuts.',
    imageUrl:
      'https://images.unsplash.com/photo-1559203206-dc1d3857ec33?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1533134486753-c833f0ed4866?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Rich dark chocolate walnut brownie dusted with cocoa',
    availability: { status: 'low', left: 2 },
    tags: ['veg', 'dessert', 'sweet'],
  },
  {
    id: 'masala-chai',
    name: 'Artisan Matcha Latte',
    category: 'Drinks & Sweets',
    style: 'MATCHA',
    veg: true,
    price: 175,
    rating: 4.8,
    ratingCount: 341,
    heat: 0,
    description:
      'Ceremonial Uji matcha whisked silky with steamed oat or whole milk.',
    imageUrl:
      'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1769138886382-5724473b246a?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Cafe dessert and matcha green tea presentation',
    availability: { status: 'ready', etaMin: 4 },
    spotlight: 'fast-moving',
    tags: ['veg', 'drink'],
  },
  {
    id: 'filter-coffee',
    name: 'Single-Origin Cappuccino',
    category: 'Drinks & Sweets',
    style: 'COFFEE',
    veg: true,
    price: 145,
    originalPrice: 175,
    rating: 4.9,
    ratingCount: 229,
    heat: 0,
    description:
      'Double espresso pulled from Chikmagalur Arabica topped with micro-foam.',
    imageUrl:
      'https://images.unsplash.com/photo-1720692739658-ee952b1aebb1?auto=format&fit=crop&w=700&h=520&q=80',
    fallbackImageUrls: [
      'https://images.unsplash.com/photo-1769138886382-5724473b246a?auto=format&fit=crop&w=700&h=520&q=80',
    ],
    imageAlt: 'Frothy cappuccino with latte art next to a flaky croissant',
    availability: { status: 'ready', etaMin: 4 },
    spotlight: 'best-seller',
    tags: ['veg', 'drink'],
  },
];
