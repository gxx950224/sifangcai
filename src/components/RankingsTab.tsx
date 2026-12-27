import React, { useMemo } from 'react';
import { Award, Flame, Heart, MessageSquareHeart } from 'lucide-react';
import type { Dish, KitchenSettings, Order, Review } from '../types';

interface RankingsTabProps {
  settings: KitchenSettings | null;
  dishes: Dish[];
  orders: Order[];
  reviews: Review[];
}

export const RankingsTab: React.FC<RankingsTabProps> = ({
  settings,
  dishes,
  orders,
  reviews,
}) => {
  const kitchenName = settings?.kitchenName || '小罗私房菜';

  const stats = useMemo(() => {
    const cookedOrders = orders.filter((o) =>
      ['ready', 'completed'].includes(o.status),
    ).length;
    const totalFlowers = reviews.reduce((sum, r) => sum + (r.flowers || 0), 0);

    const dishScoreMap = new Map<
      string,
      { dishId: string; name: string; imageUrl: string; orders: number; likes: number }
    >();

    for (const d of dishes) {
      dishScoreMap.set(d.id, {
        dishId: d.id,
        name: d.name,
        imageUrl: d.imageUrl,
        orders: 0,
        likes: 0,
      });
    }

    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      for (const item of o.items) {
        const entry = dishScoreMap.get(item.dishId) || {
          dishId: item.dishId,
          name: item.name,
          imageUrl: item.imageUrl,
          orders: 0,
          likes: 0,
        };
        entry.orders += item.quantity;
        dishScoreMap.set(item.dishId, entry);
      }
    }

    for (const r of reviews) {
      r.likedDishIds.forEach((dishId, idx) => {
        const existing = dishScoreMap.get(dishId);
        if (existing) {
          existing.likes += 1;
        } else {
          dishScoreMap.set(dishId, {
            dishId,
            name: r.likedDishNames[idx] || '私房美味',
            imageUrl: '/images/dish-meat.webp',
            orders: 0,
            likes: 1,
          });
        }
      });
    }

    const topDishes = Array.from(dishScoreMap.values())
      .filter((d) => d.orders > 0 || d.likes > 0)
      .sort((a, b) => b.likes * 2 + b.orders - (a.likes * 2 + a.orders))
      .slice(0, 8);

    const sortedReviews = [...reviews].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );

    return { cookedOrders, totalFlowers, topDishes, sortedReviews };
  }, [dishes, orders, reviews]);

  const chefRank =
    stats.totalFlowers >= 50
      ? { title: '罗氏传奇厨神', next: null, badge: '👑' }
      : stats.totalFlowers >= 20
        ? { title: '家庭米其林三星主厨', next: 50, badge: '🌟' }
        : stats.totalFlowers >= 5
          ? { title: '暖心掌勺大厨', next: 20, badge: '👨‍🍳' }
          : { title: '新晋私房小当家', next: 5, badge: '🔥' };

  return (
    <div className="px-4 pt-4 pb-28 space-y-5">
      <div>
        <h1 className="text-xl font-bold font-serif-warm text-[#3A271B]">
          🏆 家庭人气榜 & 夸夸墙
        </h1>
        <p className="text-xs text-[#8E7360] mt-0.5">
          记录每一顿热气腾腾的饭菜与家人的夸奖
        </p>
      </div>

      {/* Chef honor card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#D95B38] via-[#DC6E3B] to-[#E89B3C] p-5 text-white shadow-lg shadow-[#D95B38]/25 relative overflow-hidden">
        <div className="absolute -right-5 -top-5 text-8xl opacity-15 select-none">
          🌺
        </div>
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-5 h-5" />
          <span className="text-xs font-bold tracking-wider opacity-90">
            {kitchenName} · 主厨荣誉墙
          </span>
        </div>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-2xl font-extrabold font-serif-warm">
              {chefRank.badge} {chefRank.title}
            </p>
            <p className="text-xs opacity-90 mt-1">
              {chefRank.next
                ? `再收获 ${Math.max(0, chefRank.next - stats.totalFlowers)} 朵小红花晋级下一称号`
                : '全家一致认证的最高厨艺殿堂！'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-white/25 text-center">
          <div>
            <p className="text-lg font-extrabold">{stats.totalFlowers}</p>
            <p className="text-[11px] opacity-85">收获小红花</p>
          </div>
          <div>
            <p className="text-lg font-extrabold">{stats.cookedOrders}</p>
            <p className="text-[11px] opacity-85">已出餐顿数</p>
          </div>
          <div>
            <p className="text-lg font-extrabold">{dishes.length}</p>
            <p className="text-[11px] opacity-85">拿手私房菜</p>
          </div>
        </div>
      </div>

      {/* Popular dishes */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[#3A271B] flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-[#D95B38]" />
          <span>全家最受欢迎菜品 Top 榜</span>
        </h2>

        {stats.topDishes.length === 0 ? (
          <div className="hand-card rounded-2xl p-6 text-center text-xs text-[#8E7360]">
            大家开始点单并送小红花后，这里会自动生成家庭最爱排行榜哦～
          </div>
        ) : (
          <div className="space-y-2">
            {stats.topDishes.map((item, idx) => (
              <div
                key={item.dishId}
                className="hand-card rounded-2xl p-2.5 flex items-center gap-3"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    idx === 0
                      ? 'bg-[#F7C65E] text-[#6B3E00]'
                      : idx === 1
                        ? 'bg-[#E5E0D8] text-[#574D44]'
                        : idx === 2
                          ? 'bg-[#E5B896] text-[#6A3918]'
                          : 'bg-[#F5ECE0] text-[#8E7360]'
                  }`}
                >
                  {idx + 1}
                </div>
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[#EFE2D2] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#3A271B] truncate">
                    {item.name}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5 text-[11px] text-[#8E7360]">
                    <span>被点 {item.orders} 次</span>
                    <span className="text-[#D95B38] font-semibold inline-flex items-center gap-0.5">
                      <Heart className="w-3 h-3 fill-[#D95B38]" /> {item.likes} 赞
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Family praise wall */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[#3A271B] flex items-center gap-1.5">
          <MessageSquareHeart className="w-4 h-4 text-[#D95B38]" />
          <span>家人夸夸留言墙</span>
        </h2>

        {stats.sortedReviews.length === 0 ? (
          <div className="hand-card rounded-2xl p-6 text-center text-xs text-[#8E7360]">
            吃完大厨做的饭后，在「后厨」页面点「送大厨小红花」，夸夸留言会贴在这面墙上！
          </div>
        ) : (
          <div className="space-y-2.5">
            {stats.sortedReviews.map((r) => (
              <div key={r.id} className="hand-card rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{r.reviewerAvatar}</span>
                    <div>
                      <p className="text-xs font-bold text-[#3A271B]">
                        {r.reviewerName}
                      </p>
                      <p className="text-[10px] text-[#9A806D]">
                        {new Date(r.createdAt).toLocaleDateString('zh-CN')}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm tracking-tight">
                    {'🌺'.repeat(Math.max(1, Math.min(5, r.flowers)))}
                  </div>
                </div>
                <p className="text-xs text-[#4A3323] leading-relaxed bg-[#FFF9F0] p-2.5 rounded-xl border border-[#EFE2D2]">
                  “{r.praise}”
                </p>
                {r.likedDishNames.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {r.likedDishNames.map((dishName, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-full bg-[#FDEAE2] text-[#B83E1D] text-[10px] font-semibold"
                      >
                        ❤️ {dishName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
