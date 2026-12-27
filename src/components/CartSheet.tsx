import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  aggregateFunPrices,
  formatTodayDate,
  MEAL_PERIODS,
  suggestMealPeriod,
  type CartItem,
  type MealPeriod,
  type MemberProfile,
} from '../types';

interface CartSheetProps {
  cart: CartItem[];
  member: MemberProfile;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onUpdateQty: (dishId: string, delta: number) => void;
  onClearCart: () => void;
  onSubmitOrder: (payload: {
    mealPeriod: MealPeriod;
    mealDate: string;
    note: string;
    syncGrocery: boolean;
  }) => Promise<void>;
}

const QUICK_NOTES = ['少盐少油', '多加点汤汁', '米饭多煮点', '晚半小时开饭', '稍微嫩一点'];

export const CartSheet: React.FC<CartSheetProps> = ({
  cart,
  member,
  open,
  onOpen,
  onClose,
  onUpdateQty,
  onClearCart,
  onSubmitOrder,
}) => {
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>(suggestMealPeriod);
  const [mealDate, setMealDate] = useState<string>(formatTodayDate);
  const [note, setNote] = useState('');
  const [syncGrocery, setSyncGrocery] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const funSummary = aggregateFunPrices(
    cart.map((c) => ({ funPrice: c.dish.funPrice, quantity: c.quantity })),
  );

  if (totalCount === 0) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onSubmitOrder({
        mealPeriod,
        mealDate,
        note: note.trim().slice(0, 240),
        syncGrocery,
      });
      setNote('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Cart Bar above bottom navigation */}
      {!open && (
        <div className="fixed bottom-[72px] left-0 right-0 z-30 px-3 pointer-events-none">
          <div className="max-w-[456px] mx-auto pointer-events-auto">
            <div className="bg-[#3A271B] text-[#FFF9F0] rounded-full px-3 py-2 shadow-xl shadow-[#3A271B]/30 flex items-center justify-between gap-2 border border-[#5B3F2D]">
              <button
                type="button"
                onClick={onOpen}
                className="flex items-center gap-2.5 flex-1 min-w-0 text-left pl-1"
              >
                <div className="relative w-10 h-10 rounded-full bg-[#D95B38] flex items-center justify-center shrink-0 shadow">
                  <ShoppingBasket className="w-5 h-5 text-white" />
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#F7C65E] text-[#3A271B] text-[11px] font-extrabold flex items-center justify-center">
                    {totalCount}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">
                    已选 {totalCount} 道菜
                  </p>
                  <p className="text-[11px] text-[#E9D5C0] truncate">
                    {funSummary}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={onOpen}
                className="px-4 py-2 rounded-full bg-[#D95B38] hover:bg-[#C64B28] text-white text-xs font-bold shrink-0 active:scale-95 transition"
              >
                去下单
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-up Checkout Sheet */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center">
          <div className="w-full max-w-[480px] max-h-[90vh] bg-[#FFF9F0] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl animate-slide-up border-t border-[#E5D3BE]">
            <div className="px-5 py-3.5 bg-[#FFFDF9] border-b border-[#EFE2D2] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">🧺</span>
                <h2 className="text-base font-bold font-serif-warm text-[#3A271B]">
                  确认本顿点单（{totalCount} 道）
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    onClose();
                  }}
                  className="text-xs text-[#9A806D] flex items-center gap-1 px-2 py-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>清空</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-[#F3E9DC] text-[#6B5140] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Dishes in cart */}
              <div className="space-y-2.5">
                {cart.map(({ dish, quantity }) => (
                  <div
                    key={dish.id}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FFFDF9] border border-[#EADAC6]"
                  >
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#EFE2D2]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#3A271B] truncate">
                        {dish.name}
                      </p>
                      <p className="text-xs text-[#D95B38] font-medium mt-0.5">
                        {dish.funPrice}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(dish.id, -1)}
                        className="w-7 h-7 rounded-full border border-[#DFC7AC] text-[#6B5140] flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold w-4 text-center">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(dish.id, 1)}
                        className="w-7 h-7 rounded-full bg-[#D95B38] text-white flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Fun price pledge box */}
              <div className="p-3.5 rounded-2xl bg-[#FEF5E7] border border-[#F0D3A8]">
                <p className="text-[11px] font-bold text-[#A45609] mb-1">
                  💝 本单暖心约定（应付给罗大厨）
                </p>
                <p className="text-sm font-bold text-[#3A271B] leading-relaxed">
                  {funSummary}
                </p>
              </div>

              {/* Meal period & date */}
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
                    用餐时段
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {MEAL_PERIODS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setMealPeriod(p)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          mealPeriod === p
                            ? 'bg-[#D95B38] text-white border-[#D95B38]'
                            : 'bg-[#FFFDF9] text-[#6B5140] border-[#E5D3BE]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#8E7360]" />
                    <span>用餐日期</span>
                  </label>
                  <input
                    type="date"
                    value={mealDate}
                    onChange={(e) => setMealDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm text-[#3A271B]"
                  />
                </div>
              </div>

              {/* Auto-attached taste profile preview */}
              <div className="p-3 rounded-2xl bg-[#FFF3EE] border border-[#F3C8B8]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#B83E1D] mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>已自动附带「{member.nickname}」的口味档案给大厨</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6B3B28]">
                  <span className="px-2 py-0.5 rounded-full bg-white/80 border border-[#F0CFC2]">
                    辣度：{member.spiceLevel}
                  </span>
                  {member.dislikes.length > 0 ? (
                    member.dislikes.map((d) => (
                      <span
                        key={d}
                        className="px-2 py-0.5 rounded-full bg-white/80 border border-[#F0CFC2]"
                      >
                        忌：{d}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-white/80 border border-[#F0CFC2]">
                      不挑食
                    </span>
                  )}
                  {member.allergies && (
                    <span className="px-2 py-0.5 rounded-full bg-[#D95B38] text-white font-semibold">
                      过敏：{member.allergies}
                    </span>
                  )}
                </div>
              </div>

              {/* Custom note */}
              <div>
                <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
                  给大厨的额外备注（可选）
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="想多加点什么、几点开饭都可以写在这里～"
                  maxLength={240}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm focus:outline-none focus:border-[#D95B38] mb-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_NOTES.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() =>
                        setNote((prev) =>
                          prev.includes(chip)
                            ? prev
                            : prev
                              ? `${prev}，${chip}`
                              : chip,
                        )
                      }
                      className="px-2.5 py-1 rounded-full bg-[#FFFDF9] border border-[#EADAC6] text-[11px] text-[#7D6352]"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sync grocery toggle */}
              <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#EEF7EF] border border-[#C9E2CC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncGrocery}
                  onChange={(e) => setSyncGrocery(e.target.checked)}
                  className="w-4 h-4 accent-[#4D8B55]"
                />
                <span className="text-xs font-medium text-[#2E6334]">
                  自动将所点菜品的食材同步到「买菜清单」
                </span>
              </label>
            </div>

            <div className="p-4 bg-[#FFFDF9] border-t border-[#EFE2D2] pb-safe">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="w-full py-3.5 rounded-2xl bg-[#D95B38] hover:bg-[#C24B29] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? '正在传菜到后厨...' : '提交点单，通知罗大厨！'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
