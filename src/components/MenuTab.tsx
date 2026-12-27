import React, { useMemo, useState } from 'react';
import {
  ChefHat,
  Clock,
  Dices,
  Flame,
  Minus,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CATEGORY_ICONS,
  DISH_CATEGORIES,
  type CartItem,
  type Dish,
  type DishCategory,
  type KitchenSettings,
  type MemberProfile,
} from '../types';

interface MenuTabProps {
  settings: KitchenSettings | null;
  member: MemberProfile;
  dishes: Dish[];
  cart: CartItem[];
  dishLikeCounts: Record<string, number>;
  dishOrderCounts: Record<string, number>;
  onUpdateCart: (dish: Dish, delta: number) => void;
  onOpenRandomPicker: () => void;
  onOpenAddDish: () => void;
  onImportDemoDishes: () => Promise<void>;
}

export const MenuTab: React.FC<MenuTabProps> = ({
  settings,
  member,
  dishes,
  cart,
  dishLikeCounts,
  dishOrderCounts,
  onUpdateCart,
  onOpenRandomPicker,
  onOpenAddDish,
  onImportDemoDishes,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<DishCategory | '全部'>('全部');
  const [search, setSearch] = useState('');
  const [detailDish, setDetailDish] = useState<Dish | null>(null);
  const [seeding, setSeeding] = useState(false);

  const isChef = member.role === 'chef';
  const kitchenName = settings?.kitchenName || '小罗私房菜';
  const announcement =
    settings?.announcement || '今天想吃点什么？点好单罗大厨马上系围裙开火～';

  const cartQtyMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of cart) m[c.dish.id] = c.quantity;
    return m;
  }, [cart]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 全部: dishes.length };
    for (const c of DISH_CATEGORIES) counts[c] = 0;
    for (const d of dishes) {
      counts[d.category] = (counts[d.category] || 0) + 1;
    }
    return counts;
  }, [dishes]);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes
      .filter((d) => {
        if (selectedCategory !== '全部' && d.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q)) ||
          d.ingredients.some((i) => i.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.available !== b.available) return a.available ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [dishes, selectedCategory, search]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onImportDemoDishes();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)]">
      {/* Cozy illustrated header */}
      <div className="relative h-44 w-full overflow-hidden shrink-0">
        <img
          src="/images/kitchen-banner.webp"
          alt={kitchenName}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#FFF9F0] via-[#FFF9F0]/35 to-black/25" />

        {/* Top member pill + chef quick upload */}
        <div className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-[#EADAC6] shadow-sm">
            <span className="text-sm">{member.avatar}</span>
            <span className="text-xs font-bold text-[#3A271B] max-w-[100px] truncate">
              {member.nickname}
            </span>
            {isChef && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#D95B38] text-white text-[10px] font-bold">
                大厨
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isChef && (
              <button
                type="button"
                onClick={onOpenAddDish}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#3A271B]/90 text-[#FFF9F0] text-xs font-semibold shadow-sm active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>上新菜</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRandomPicker}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#D95B38] text-white text-xs font-bold shadow-md shadow-[#D95B38]/30 active:scale-95 transition"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>今天吃什么</span>
            </button>
          </div>
        </div>

        {/* Signboard */}
        <div className="absolute bottom-2.5 left-4 right-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold font-serif-warm text-[#3A271B] tracking-wide drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
              {kitchenName}
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-[#E4F5E6] border border-[#BFE0C3] text-[#2E7437] text-[10px] font-bold">
              营业中
            </span>
          </div>
          <p className="text-xs text-[#6B5140] mt-1 line-clamp-1 bg-white/75 backdrop-blur-xs rounded-lg px-2 py-0.5 inline-block border border-[#EFE2D2]">
            📣 {announcement}
          </p>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-3.5 pt-2 pb-2.5 bg-[#FFF9F0] sticky top-0 z-20 border-b border-[#EFE2D2]/80">
        <div className="relative">
          <Search className="w-4 h-4 text-[#A48874] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜菜名、食材或标签（如：红烧、土豆、下饭）"
            className="w-full pl-9 pr-8 py-2 rounded-2xl bg-[#FFFDF9] border border-[#E5D3BE] text-xs text-[#3A271B] focus:outline-none focus:border-[#D95B38]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A48874]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Empty menu state */}
      {dishes.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
          <img
            src="/images/chef-empty.webp"
            alt="小馆筹备中"
            className="w-56 h-42 object-contain rounded-3xl mb-4 border border-[#EADAC6] shadow-sm bg-[#FFF8EE]"
          />
          <h2 className="text-lg font-bold font-serif-warm text-[#3A271B] mb-1.5">
            {isChef ? '小罗私房菜开张啦！' : '大厨正在整理私房菜谱'}
          </h2>
          <p className="text-xs text-[#7D6352] leading-relaxed max-w-[280px] mb-5">
            {isChef
              ? '菜单由大厨亲自维护。快上传你最拿手的第一道菜，拍张实拍图或挑张手绘插画，家人们就能马上点单啦！'
              : '菜单还没有上架菜品，快喊罗大厨打开手机上传几道拿手好菜吧～'}
          </p>
          {isChef && (
            <div className="w-full max-w-[280px] space-y-2.5">
              <button
                type="button"
                onClick={onOpenAddDish}
                className="w-full py-3 rounded-2xl bg-[#D95B38] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25 flex items-center justify-center gap-1.5 active:scale-[0.98]"
              >
                <ChefHat className="w-4 h-4" />
                <span>上传第一道拿手菜</span>
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeed}
                className="w-full py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#DFC7AC] text-[#7D6352] font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E89B3C]" />
                <span>
                  {seeding ? '正在摆盘...' : '先导入 4 道演示菜体验（随时可删）'}
                </span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Classic Takeaway Split Layout: Left Categories + Right Dishes */
        <div className="flex flex-1 min-h-0">
          {/* Left sticky category rail */}
          <aside className="w-[88px] shrink-0 bg-[#F6ECE0]/85 border-r border-[#EAE0D2] py-2 sticky top-[52px] self-start max-h-[calc(100vh-130px)] overflow-y-auto no-scrollbar">
            {(['全部', ...DISH_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full px-2 py-3 text-left relative flex flex-col items-center gap-1 transition-colors ${
                    active
                      ? 'bg-[#FFF9F0] text-[#D95B38] font-bold'
                      : 'text-[#6E5646] font-medium'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#D95B38]" />
                  )}
                  <span className="text-base leading-none">
                    {cat === '全部' ? '📖' : CATEGORY_ICONS[cat]}
                  </span>
                  <span className="text-[11px] leading-tight text-center">
                    {cat}
                  </span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 rounded-full ${
                        active
                          ? 'bg-[#FDEAE2] text-[#D95B38]'
                          : 'text-[#9A806D]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Right dish cards */}
          <div className="flex-1 min-w-0 px-3 py-3 space-y-3 pb-36">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-bold text-[#7D6352]">
                {selectedCategory === '全部'
                  ? `全部拿手菜（${filteredDishes.length}）`
                  : `${selectedCategory}（${filteredDishes.length}）`}
              </h2>
              {isChef && (
                <button
                  type="button"
                  onClick={onOpenAddDish}
                  className="text-[11px] font-bold text-[#D95B38] flex items-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添新菜</span>
                </button>
              )}
            </div>

            {filteredDishes.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#9A806D]">
                这个分类下暂时还没有菜品哦
              </div>
            ) : (
              filteredDishes.map((dish) => {
                const qty = cartQtyMap[dish.id] || 0;
                const likes = dishLikeCounts[dish.id] || 0;
                const ordersCount = dishOrderCounts[dish.id] || 0;
                return (
                  <div
                    key={dish.id}
                    className={`hand-card rounded-2xl p-2.5 flex gap-2.5 transition ${
                      !dish.available ? 'opacity-65' : ''
                    }`}
                  >
                    {/* Dish photo */}
                    <button
                      type="button"
                      onClick={() => setDetailDish(dish)}
                      className="relative w-[84px] h-[84px] rounded-xl overflow-hidden border border-[#EFE2D2] bg-[#FFF8EE] shrink-0"
                    >
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {!dish.available && (
                        <div className="absolute inset-0 bg-[#3A271B]/55 text-white text-[11px] font-bold flex items-center justify-center">
                          今日售罄
                        </div>
                      )}
                      {dish.spiceLevel !== '不辣' && dish.available && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-[#D95B38]/90 text-white text-[9px] font-bold">
                          🌶️{dish.spiceLevel}
                        </span>
                      )}
                    </button>

                    {/* Dish info */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => setDetailDish(dish)}
                          className="text-left w-full"
                        >
                          <h3 className="text-sm font-bold text-[#3A271B] leading-snug line-clamp-1">
                            {dish.name}
                          </h3>
                          {dish.description && (
                            <p className="text-[11px] text-[#8E7360] line-clamp-1 mt-0.5">
                              {dish.description}
                            </p>
                          )}
                        </button>

                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-[#8E7360] bg-[#F7EFE4] px-1.5 py-0.5 rounded-md">
                            <Clock className="w-2.5 h-2.5" />
                            {dish.cookTimeMinutes}分钟
                          </span>
                          {dish.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#EEF7EF] text-[#3B7342]"
                            >
                              {tag}
                            </span>
                          ))}
                          {(ordersCount > 0 || likes > 0) && (
                            <span className="text-[10px] text-[#B86814]">
                              {likes > 0 ? `🌺${likes}` : `点过${ordersCount}次`}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom row: Fun price + stepper */}
                      <div className="flex items-center justify-between gap-1.5 mt-2">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-[#FEF0DC] text-[#A45609] text-[11px] font-bold truncate max-w-[125px]">
                          {dish.funPrice}
                        </span>

                        {dish.available ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {qty > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onUpdateCart(dish, -1)}
                                  className="w-6 h-6 rounded-full border border-[#DFC7AC] text-[#6B5140] flex items-center justify-center active:scale-90"
                                  aria-label="减少一份"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-bold w-4 text-center">
                                  {qty}
                                </span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => onUpdateCart(dish, 1)}
                              className="w-6 h-6 rounded-full bg-[#D95B38] text-white flex items-center justify-center shadow-sm active:scale-90"
                              aria-label="加入点餐车"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#9A806D]">暂不可点</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Dish Detail Sheet */}
      {detailDish && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setDetailDish(null)}
        >
          <div
            className="w-full max-w-[480px] bg-[#FFF9F0] rounded-t-3xl overflow-hidden shadow-2xl animate-slide-up pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 bg-[#FFF8EE]">
              <img
                src={detailDish.imageUrl}
                alt={detailDish.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setDetailDish(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/85 text-[#3A271B] flex items-center justify-center shadow"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-[#3A271B]/80 text-white text-xs font-semibold">
                {CATEGORY_ICONS[detailDish.category]} {detailDish.category}
              </span>
            </div>

            <div className="p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold font-serif-warm text-[#3A271B]">
                    {detailDish.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-xs text-[#7D6352]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> 约 {detailDish.cookTimeMinutes} 分钟
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#D95B38]" /> {detailDish.spiceLevel}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FEF0DC] text-[#A45609] text-xs font-bold shrink-0">
                  {detailDish.funPrice}
                </span>
              </div>

              {detailDish.description && (
                <p className="text-xs text-[#5A3E2B] leading-relaxed bg-[#FFFDF9] p-3 rounded-xl border border-[#EFE2D2]">
                  {detailDish.description}
                </p>
              )}

              {detailDish.ingredients.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#5A3E2B] mb-1.5">
                    🛒 所需主要食材
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detailDish.ingredients.map((ing, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-xs text-[#5A3E2B]"
                      >
                        {ing.name}
                        <span className="text-[#9A806D] ml-1">{ing.amount}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {detailDish.available ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateCart(detailDish, 1);
                    setDetailDish(null);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-[#D95B38] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25"
                >
                  加入今日点餐车（{detailDish.funPrice}）
                </button>
              ) : (
                <div className="w-full py-3 rounded-2xl bg-[#EFE5D8] text-[#8E7360] text-center text-xs font-bold">
                  这道菜今日暂不供应（大厨已标记售罄）
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
