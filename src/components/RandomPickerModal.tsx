import React, { useState } from 'react';
import { Dices, ShoppingBag, Sparkles, X, RefreshCw } from 'lucide-react';
import { DISH_CATEGORIES, type Dish, type DishCategory } from '../types';

interface RandomPickerModalProps {
  dishes: Dish[];
  onClose: () => void;
  onAddDishes: (selected: Dish[]) => void;
}

export const RandomPickerModal: React.FC<RandomPickerModalProps> = ({
  dishes,
  onClose,
  onAddDishes,
}) => {
  const availableDishes = dishes.filter((d) => d.available);
  const [mode, setMode] = useState<'single' | 'combo'>('single');
  const [categoryFilter, setCategoryFilter] = useState<DishCategory | '全部'>('全部');
  const [rolling, setRolling] = useState(false);
  const [picked, setPicked] = useState<Dish[]>([]);

  const runRoll = () => {
    const pool =
      mode === 'single' && categoryFilter !== '全部'
        ? availableDishes.filter((d) => d.category === categoryFilter)
        : availableDishes;

    if (pool.length === 0) return;

    setRolling(true);
    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks += 1;
      if (mode === 'single') {
        const idx = Math.floor(Math.random() * pool.length);
        setPicked([pool[idx]]);
      } else {
        setPicked(pickBalancedCombo(availableDishes));
      }
      if (ticks >= 8) {
        window.clearInterval(timer);
        setRolling(false);
      }
    }, 90);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center">
      <div className="w-full max-w-[460px] bg-[#FFF9F0] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-[#E5D3BE] animate-slide-up pb-safe">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-[#FEF0DC] text-[#D95B38] flex items-center justify-center">
              <Dices className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-serif-warm text-[#3A271B]">
                今天吃什么？随机抽菜
              </h2>
              <p className="text-[11px] text-[#8E7360]">
                专治全家人选择困难症
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F2E6D6] text-[#6B5140] flex items-center justify-center"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F2E6D6] mb-3.5">
          <button
            type="button"
            onClick={() => {
              setMode('single');
              setPicked([]);
            }}
            className={`py-2 text-xs font-bold rounded-xl transition ${
              mode === 'single'
                ? 'bg-[#FFFDF9] text-[#D95B38] shadow-sm'
                : 'text-[#7D6352]'
            }`}
          >
            🎁 单道盲盒抽签
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('combo');
              setPicked([]);
            }}
            className={`py-2 text-xs font-bold rounded-xl transition ${
              mode === 'combo'
                ? 'bg-[#FFFDF9] text-[#D95B38] shadow-sm'
                : 'text-[#7D6352]'
            }`}
          >
            🍽️ 一键搭配一桌菜
          </button>
        </div>

        {mode === 'single' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-2">
            {(['全部', ...DISH_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs border ${
                  categoryFilter === cat
                    ? 'bg-[#D95B38] text-white border-[#D95B38] font-semibold'
                    : 'bg-[#FFFDF9] text-[#6B5140] border-[#E5D3BE]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Result stage */}
        <div className="min-h-[180px] rounded-2xl hand-card hand-dashed p-4 flex flex-col justify-center items-center mb-4">
          {availableDishes.length === 0 ? (
            <p className="text-xs text-[#8E7360] text-center">
              当前还没有可点的菜品，先请罗大厨上传几道拿手菜吧～
            </p>
          ) : picked.length === 0 ? (
            <div className="text-center space-y-2 py-4">
              <div className="text-4xl">🎲</div>
              <p className="text-sm font-semibold text-[#5A3E2B]">
                {mode === 'single'
                  ? '摇一摇，看看今天和哪道菜最有缘'
                  : '智能按荤素汤组合，帮你配齐丰盛一桌菜'}
              </p>
            </div>
          ) : (
            <div className="w-full space-y-2.5 animate-pop-in">
              {picked.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FFF9F0] border border-[#EADAC6]"
                >
                  <img
                    src={dish.imageUrl}
                    alt={dish.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#E5D3BE]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#F2E6D6] text-[#7D6352] font-medium">
                        {dish.category}
                      </span>
                      <h3 className="text-sm font-bold text-[#3A271B] truncate">
                        {dish.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#D95B38] font-semibold mt-1">
                      {dish.funPrice}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={availableDishes.length === 0 || rolling}
            onClick={runRoll}
            className="flex-1 py-3 rounded-2xl bg-[#FEF0DC] border border-[#E8B779] text-[#A45609] font-bold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50"
          >
            {rolling ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{picked.length ? '换一组' : '开始抽菜'}</span>
          </button>
          {picked.length > 0 && !rolling && (
            <button
              type="button"
              onClick={() => {
                onAddDishes(picked);
                onClose();
              }}
              className="flex-1 py-3 rounded-2xl bg-[#D95B38] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25 flex items-center justify-center gap-1.5 active:scale-[0.98]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{picked.length > 1 ? '整桌加购' : '就吃这道！'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

function pickBalancedCombo(available: Dish[]): Dish[] {
  if (available.length <= 3) return [...available];
  const chosen: Dish[] = [];
  const usedIds = new Set<string>();

  const pickOne = (cats: DishCategory[]) => {
    const candidates = available.filter(
      (d) => cats.includes(d.category) && !usedIds.has(d.id),
    );
    if (candidates.length === 0) return;
    const item = candidates[Math.floor(Math.random() * candidates.length)];
    chosen.push(item);
    usedIds.add(item.id);
  };

  pickOne(['拿手硬菜', '荤菜']);
  pickOne(['素菜']);
  pickOne(['汤羹', '甜品饮品', '主食']);

  // Fill up to 3 if some categories were empty
  while (chosen.length < Math.min(3, available.length)) {
    const rest = available.filter((d) => !usedIds.has(d.id));
    if (rest.length === 0) break;
    const item = rest[Math.floor(Math.random() * rest.length)];
    chosen.push(item);
    usedIds.add(item.id);
  }
  return chosen;
}
