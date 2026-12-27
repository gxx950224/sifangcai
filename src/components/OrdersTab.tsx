import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Flame,
  Heart,
  ShoppingCart,
  Utensils,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  QUICK_PRAISES,
  type MemberProfile,
  type Order,
  type OrderStatus,
} from '../types';

interface OrdersTabProps {
  member: MemberProfile;
  orders: Order[];
  onAdvanceStatus: (order: Order, nextStatus: OrderStatus) => Promise<void>;
  onCancelOrder: (order: Order) => Promise<void>;
  onSubmitReview: (payload: {
    order: Order;
    flowers: number;
    likedDishIds: string[];
    likedDishNames: string[];
    praise: string;
  }) => Promise<void>;
  onGoGrocery: () => void;
}

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: '待接单' },
  { key: 'prepping', label: '备菜' },
  { key: 'cooking', label: '炒制' },
  { key: 'ready', label: '开饭啦' },
];

export const OrdersTab: React.FC<OrdersTabProps> = ({
  member,
  orders,
  onAdvanceStatus,
  onCancelOrder,
  onSubmitReview,
  onGoGrocery,
}) => {
  const [filter, setFilter] = useState<'active' | 'done' | 'all'>('active');
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [flowers, setFlowers] = useState(5);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [praise, setPraise] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const isChef = member.role === 'chef';

  const activeCount = useMemo(
    () =>
      orders.filter((o) =>
        ['pending', 'prepping', 'cooking', 'ready'].includes(o.status),
      ).length,
    [orders],
  );

  const filtered = useMemo(() => {
    const sorted = [...orders].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    if (filter === 'active') {
      return sorted.filter((o) =>
        ['pending', 'prepping', 'cooking', 'ready'].includes(o.status),
      );
    }
    if (filter === 'done') {
      return sorted.filter((o) => ['completed', 'cancelled'].includes(o.status));
    }
    return sorted;
  }, [orders, filter]);

  const openReviewModal = (order: Order) => {
    setReviewOrder(order);
    setFlowers(5);
    setLikedIds(order.items.map((i) => i.dishId));
    setPraise('');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setSubmittingReview(true);
    try {
      const likedNames = reviewOrder.items
        .filter((i) => likedIds.includes(i.dishId))
        .map((i) => i.name);
      await onSubmitReview({
        order: reviewOrder,
        flowers,
        likedDishIds: likedIds,
        likedDishNames: likedNames,
        praise: praise.trim() || '超级好吃，辛苦大厨啦！',
      });
      setReviewOrder(null);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="px-4 pt-4 pb-28 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold font-serif-warm text-[#3A271B] flex items-center gap-2">
            <span>👨‍🍳 后厨接单看板</span>
          </h1>
          <p className="text-xs text-[#8E7360] mt-0.5">
            {isChef
              ? '点单实时同步，接单、备菜、通知开饭一键搞定'
              : '实时查看大厨做菜进度，开饭后记得送小红花哦'}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoGrocery}
          className="px-3 py-1.5 rounded-full bg-[#EEF7EF] border border-[#C5DFC8] text-[#2F6A37] text-xs font-bold flex items-center gap-1"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>买菜清单</span>
        </button>
      </div>

      {/* Filter pills */}
      <div className="grid grid-cols-3 p-1 rounded-2xl bg-[#F2E6D6]">
        {[
          { key: 'active', label: `进行中 (${activeCount})` },
          { key: 'done', label: '已完成' },
          { key: 'all', label: '全部记录' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key as 'active' | 'done' | 'all')}
            className={`py-2 rounded-xl text-xs font-bold transition ${
              filter === tab.key
                ? 'bg-[#FFFDF9] text-[#D95B38] shadow-sm'
                : 'text-[#7D6352]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Order list */}
      {filtered.length === 0 ? (
        <div className="hand-card rounded-3xl p-8 text-center space-y-2">
          <div className="text-4xl">🍽️</div>
          <p className="text-sm font-bold text-[#5A3E2B]">
            {filter === 'active' ? '后厨暂时空闲中' : '还没有历史点单记录'}
          </p>
          <p className="text-xs text-[#8E7360]">
            去首页菜单挑几道爱吃的菜提交点单吧～
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const isOwner = order.orderedByUid === member.uid;
            const taste = order.memberTasteSnapshot;
            const hasTasteAlert =
              (taste?.dislikes && taste.dislikes.length > 0) ||
              Boolean(taste?.allergies);

            return (
              <div key={order.id} className="hand-card rounded-2xl p-4 space-y-3">
                {/* Card top */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-9 h-9 rounded-2xl bg-[#FFF3E3] border border-[#EADAC6] flex items-center justify-center text-lg shrink-0">
                      {order.orderedByAvatar}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#3A271B] truncate">
                        {order.orderedByName} 点了 {order.mealPeriod}
                      </p>
                      <p className="text-[11px] text-[#8E7360]">
                        {order.mealDate} ·{' '}
                        {new Date(order.createdAt).toLocaleTimeString('zh-CN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${meta.bg} ${meta.color}`}
                  >
                    {meta.label}
                  </span>
                </div>

                {/* Progress bar */}
                {order.status !== 'cancelled' && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {STEPS.map((s, idx) => {
                      const active = meta.step >= idx + 1;
                      return (
                        <div key={s.key} className="text-center">
                          <div
                            className={`h-1.5 rounded-full mb-1 transition-colors ${
                              active ? 'bg-[#D95B38]' : 'bg-[#EFE3D4]'
                            }`}
                          />
                          <span
                            className={`text-[10px] font-medium ${
                              active ? 'text-[#B83E1D]' : 'text-[#A48874]'
                            }`}
                          >
                            {s.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Highlighted member taste/dislikes reminder for chef */}
                <div
                  className={`p-2.5 rounded-xl text-xs border ${
                    hasTasteAlert
                      ? 'bg-[#FFF3EE] border-[#F3C5B4] text-[#9E2F12]'
                      : 'bg-[#FAF4EB] border-[#EFE2D2] text-[#6B5140]'
                  }`}
                >
                  <div className="flex items-center gap-1 font-bold mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>食客口味档案：辣度「{taste?.spiceLevel || '微辣'}」</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {taste?.dislikes?.map((d) => (
                      <span
                        key={d}
                        className="px-2 py-0.5 rounded-full bg-white/90 text-[11px] font-semibold text-[#B83E1D] border border-[#F0CFC2]"
                      >
                        忌口：{d}
                      </span>
                    ))}
                    {taste?.allergies && (
                      <span className="px-2 py-0.5 rounded-full bg-[#D95B38] text-white text-[11px] font-bold">
                        过敏警示：{taste.allergies}
                      </span>
                    )}
                    {!hasTasteAlert && (
                      <span className="text-[11px] text-[#8E7360]">无特殊忌口</span>
                    )}
                  </div>
                </div>

                {/* Dish list */}
                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={`${item.dishId}-${idx}`} className="flex items-center gap-2.5">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-11 h-11 rounded-xl object-cover border border-[#EFE2D2] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#3A271B] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#B86814]">{item.funPrice}</p>
                      </div>
                      <span className="text-xs font-bold text-[#5A3E2B]">
                        ×{item.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Fun price & custom note */}
                <div className="p-2.5 rounded-xl bg-[#FEF7EC] border border-[#F2DEC0] space-y-1 text-xs">
                  <p className="font-semibold text-[#9A550A]">
                    💝 暖心约定：{order.funPriceSummary}
                  </p>
                  {order.note && (
                    <p className="text-[#5A3E2B]">📝 备注：{order.note}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {isChef && order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(order, 'prepping')}
                      className="flex-1 py-2.5 rounded-xl bg-[#2D6EA3] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                    >
                      <ChefHat className="w-4 h-4" />
                      <span>接单 · 开始备菜</span>
                    </button>
                  )}
                  {isChef && order.status === 'prepping' && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(order, 'cooking')}
                      className="flex-1 py-2.5 rounded-xl bg-[#D95B38] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                    >
                      <Flame className="w-4 h-4" />
                      <span>起锅烧油 · 制作中</span>
                    </button>
                  )}
                  {isChef && order.status === 'cooking' && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(order, 'ready')}
                      className="flex-1 py-2.5 rounded-xl bg-[#4D8B55] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                    >
                      <Utensils className="w-4 h-4" />
                      <span>出锅上桌 · 通知开饭！</span>
                    </button>
                  )}

                  {isOwner && order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onCancelOrder(order)}
                      className="px-3.5 py-2.5 rounded-xl bg-[#F3E9DC] text-[#7D6352] text-xs font-semibold"
                    >
                      取消点单
                    </button>
                  )}

                  {isOwner && order.status === 'ready' && !order.reviewed && (
                    <button
                      type="button"
                      onClick={() => openReviewModal(order)}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#D95B38] to-[#E89B3C] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98]"
                    >
                      <Heart className="w-4 h-4 fill-white" />
                      <span>吃饱啦 · 给大厨送小红花</span>
                    </button>
                  )}

                  {order.reviewed && (
                    <div className="w-full py-2 rounded-xl bg-[#EEF7EF] text-[#2F6A37] text-xs font-semibold flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>已光盘并给大厨送上小红花 🌺</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review & Little Red Flowers Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-[480px] bg-[#FFF9F0] rounded-t-3xl p-5 space-y-4 shadow-2xl animate-slide-up pb-safe max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-serif-warm text-[#3A271B]">
                🌺 给大厨送小红花 & 夸夸
              </h2>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="w-8 h-8 rounded-full bg-[#F3E9DC] text-[#6B5140] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Flower rating 1-5 */}
            <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#EADAC6] text-center">
              <p className="text-xs font-bold text-[#6B5140] mb-2">
                今天这顿饭想送给罗大厨几朵小红花？
              </p>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFlowers(n)}
                    className={`text-3xl transition-transform ${
                      n <= flowers ? 'scale-110' : 'opacity-30 grayscale'
                    }`}
                  >
                    🌺
                  </button>
                ))}
              </div>
              <p className="text-xs font-bold text-[#D95B38] mt-2">
                送上 {flowers} 朵小红花！
              </p>
            </div>

            {/* Dish likes */}
            <div>
              <p className="text-xs font-bold text-[#5A3E2B] mb-2">
                给特别好吃的菜点个赞（会计入家庭人气菜榜）
              </p>
              <div className="flex flex-wrap gap-2">
                {reviewOrder.items.map((item) => {
                  const selected = likedIds.includes(item.dishId);
                  return (
                    <button
                      key={item.dishId}
                      type="button"
                      onClick={() =>
                        setLikedIds((prev) =>
                          selected
                            ? prev.filter((id) => id !== item.dishId)
                            : [...prev, item.dishId],
                        )
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        selected
                          ? 'bg-[#FDEAE2] border-[#D95B38] text-[#B83E1D]'
                          : 'bg-[#FFFDF9] border-[#E5D3BE] text-[#7D6352]'
                      }`}
                    >
                      {selected ? '❤️ ' : '🤍 '}
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Praise input & quick chips */}
            <div>
              <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
                写句彩虹屁夸夸大厨吧
              </label>
              <textarea
                rows={2}
                value={praise}
                onChange={(e) => setPraise(e.target.value)}
                placeholder="辛苦大厨做饭，今天太幸福啦！"
                maxLength={240}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm focus:outline-none focus:border-[#D95B38] resize-none mb-2"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRAISES.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setPraise(chip)}
                    className="px-2.5 py-1 rounded-full bg-[#FFFDF9] border border-[#EADAC6] text-[11px] text-[#7D6352]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3.5 rounded-2xl bg-[#D95B38] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25 disabled:opacity-60"
            >
              {submittingReview ? '正在送出小红花...' : '确认送出小红花 🌺'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
