export type DishCategory =
  | '拿手硬菜'
  | '荤菜'
  | '素菜'
  | '汤羹'
  | '主食'
  | '甜品饮品';

export type SpiceLevel = '不辣' | '微辣' | '中辣' | '重辣';
export type MealPeriod = '早餐' | '午餐' | '晚餐' | '夜宵';
export type OrderStatus =
  | 'pending'
  | 'prepping'
  | 'cooking'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface KitchenSettings {
  kitchenName: string;
  announcement: string;
  headChefUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberProfile {
  uid: string;
  username: string;
  nickname: string;
  avatar: string;
  role: 'chef' | 'family';
  spiceLevel: SpiceLevel;
  dislikes: string[];
  allergies: string;
  favoriteNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface Ingredient {
  name: string;
  amount: string;
}

export interface Dish {
  id: string;
  name: string;
  category: DishCategory;
  description: string;
  imageUrl: string;
  funPrice: string;
  cookTimeMinutes: number;
  spiceLevel: SpiceLevel;
  tags: string[];
  ingredients: Ingredient[];
  available: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  dishId: string;
  name: string;
  imageUrl: string;
  funPrice: string;
  quantity: number;
  ingredients: Ingredient[];
}

export interface TasteSnapshot {
  spiceLevel: SpiceLevel;
  dislikes: string[];
  allergies: string;
}

export interface Order {
  id: string;
  orderedByUid: string;
  orderedByName: string;
  orderedByAvatar: string;
  mealPeriod: MealPeriod;
  mealDate: string;
  items: OrderItem[];
  funPriceSummary: string;
  note: string;
  memberTasteSnapshot: TasteSnapshot;
  status: OrderStatus;
  reviewed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  amount: string;
  source: 'order' | 'manual';
  dishNames: string[];
  checked: boolean;
  mealDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  orderId: string;
  reviewerUid: string;
  reviewerName: string;
  reviewerAvatar: string;
  flowers: number;
  likedDishIds: string[];
  likedDishNames: string[];
  praise: string;
  createdAt: string;
}

export interface CartItem {
  dish: Dish;
  quantity: number;
}

export const DISH_CATEGORIES: DishCategory[] = [
  '拿手硬菜',
  '荤菜',
  '素菜',
  '汤羹',
  '主食',
  '甜品饮品',
];

export const CATEGORY_ICONS: Record<DishCategory, string> = {
  拿手硬菜: '🥘',
  荤菜: '🍖',
  素菜: '🥬',
  汤羹: '🍲',
  主食: '🍜',
  甜品饮品: '🍡',
};

export const SPICE_LEVELS: SpiceLevel[] = ['不辣', '微辣', '中辣', '重辣'];

export const MEAL_PERIODS: MealPeriod[] = ['午餐', '晚餐', '早餐', '夜宵'];

export const AVATAR_OPTIONS = [
  '👨‍🍳',
  '👩‍🍳',
  '👩',
  '👨',
  '👧',
  '👦',
  '👵',
  '👴',
  '🐱',
  '🐶',
  '🐰',
  '🐼',
];

export const FUN_PRICE_PRESETS = [
  '❤️ 1 颗爱心',
  '💬 夸大厨一句',
  '🧹 负责洗碗',
  '💆 捏肩 5 分钟',
  '🧋 请喝一杯奶茶',
  '😘 亲亲大厨一下',
  '🗑️ 负责倒垃圾',
  '🍉 餐后切水果',
];

export const QUICK_DISLIKES = [
  '香菜',
  '葱花',
  '生姜',
  '大蒜',
  '洋葱',
  '肥肉',
  '动物内脏',
  '青椒',
  '少盐',
  '少油',
  '少糖',
  '不要味精',
];

export const QUICK_DISH_TAGS = [
  '招牌',
  '下饭',
  '快手',
  '孩子爱吃',
  '清淡养胃',
  '解馋',
  '宴客硬菜',
  '暖胃',
];

export const QUICK_PRAISES = [
  '色香味俱全，比馆子还好吃！',
  '辛苦罗大厨掌勺，光盘行动！',
  '太香了，明天还想点这道！',
  '家里有大厨就是幸福，给你比心 ❤️',
  '火候刚刚好，太合我口味啦！',
];

export const ILLUSTRATION_PRESETS = [
  { label: '红烧肉 / 荤菜', url: '/images/dish-meat.webp', category: '荤菜' as DishCategory },
  { label: '家常时蔬 / 素菜', url: '/images/dish-veggie.webp', category: '素菜' as DishCategory },
  { label: '砂锅靓汤 / 汤羹', url: '/images/dish-soup.webp', category: '汤羹' as DishCategory },
  { label: '手工面点 / 主食', url: '/images/dish-staple.webp', category: '主食' as DishCategory },
  { label: '桂花圆子 / 甜饮', url: '/images/dish-sweet.webp', category: '甜品饮品' as DishCategory },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; bg: string; step: number }
> = {
  pending: { label: '待接单', color: 'text-[#B86814]', bg: 'bg-[#FEF0DC]', step: 1 },
  prepping: { label: '备菜中', color: 'text-[#2D6EA3]', bg: 'bg-[#E5F2FC]', step: 2 },
  cooking: { label: '火热炒制中', color: 'text-[#C84A27]', bg: 'bg-[#FDE9E2]', step: 3 },
  ready: { label: '开饭啦！', color: 'text-[#2E7437]', bg: 'bg-[#E4F5E6]', step: 4 },
  completed: { label: '已光盘', color: 'text-[#6B5748]', bg: 'bg-[#F1E8DC]', step: 4 },
  cancelled: { label: '已取消', color: 'text-[#8C7B70]', bg: 'bg-[#EFEAE5]', step: 0 },
};

export const DEMO_DISHES_SEED: Array<Omit<Dish, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>> = [
  {
    name: '秘制慢炖红烧肉',
    category: '拿手硬菜',
    description: '冰糖炒出琥珀焦糖色，小火慢焖一小时，肥而不腻入口即化。',
    imageUrl: '/images/dish-meat.webp',
    funPrice: '🧹 负责洗碗',
    cookTimeMinutes: 60,
    spiceLevel: '不辣',
    tags: ['招牌', '下饭'],
    ingredients: [
      { name: '带皮五花肉', amount: '500g' },
      { name: '冰糖', amount: '30g' },
      { name: '小葱', amount: '1把' },
      { name: '生姜', amount: '1块' },
      { name: '八角香叶', amount: '少许' },
    ],
    available: true,
  },
  {
    name: '家常番茄炒蛋',
    category: '素菜',
    description: '沙瓤西红柿炒出浓郁茄汁，裹满嫩滑炒蛋，拌米饭绝配。',
    imageUrl: '/images/dish-veggie.webp',
    funPrice: '❤️ 1 颗爱心',
    cookTimeMinutes: 12,
    spiceLevel: '不辣',
    tags: ['快手', '孩子爱吃'],
    ingredients: [
      { name: '西红柿', amount: '3个' },
      { name: '鸡蛋', amount: '4个' },
      { name: '小葱', amount: '2根' },
    ],
    available: true,
  },
  {
    name: '甜玉米胡萝卜排骨汤',
    category: '汤羹',
    description: '砂锅慢煲，清甜不油腻，喝上一碗浑身暖呼呼。',
    imageUrl: '/images/dish-soup.webp',
    funPrice: '💆 捏肩 5 分钟',
    cookTimeMinutes: 50,
    spiceLevel: '不辣',
    tags: ['清淡养胃', '暖胃'],
    ingredients: [
      { name: '猪肋排', amount: '400g' },
      { name: '甜玉米', amount: '1根' },
      { name: '胡萝卜', amount: '1根' },
      { name: '枸杞', amount: '1小把' },
    ],
    available: true,
  },
  {
    name: '桂花酒酿小圆子',
    category: '甜品饮品',
    description: '糯叽叽小圆子配甜酒酿与干桂花，饭后暖心小甜品。',
    imageUrl: '/images/dish-sweet.webp',
    funPrice: '💬 夸大厨一句',
    cookTimeMinutes: 15,
    spiceLevel: '不辣',
    tags: ['暖胃', '解馋'],
    ingredients: [
      { name: '糯米小圆子', amount: '150g' },
      { name: '甜酒酿', amount: '3勺' },
      { name: '干桂花', amount: '少许' },
    ],
    available: true,
  },
];

export function formatTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function suggestMealPeriod(): MealPeriod {
  const h = new Date().getHours();
  if (h < 10) return '早餐';
  if (h < 14) return '午餐';
  if (h < 21) return '晚餐';
  return '夜宵';
}

export function aggregateFunPrices(items: Array<{ funPrice: string; quantity: number }>): string {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = item.funPrice.trim() || '❤️ 1 颗爱心';
    counts.set(key, (counts.get(key) || 0) + item.quantity);
  }
  const parts: string[] = [];
  for (const [label, qty] of counts.entries()) {
    parts.push(qty > 1 ? `${label} ×${qty}` : label);
  }
  return parts.join(' + ').slice(0, 240);
}
