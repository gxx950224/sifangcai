import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  ChefHat,
  ShoppingCart,
  User as UserIcon,
  UtensilsCrossed,
} from 'lucide-react';
import { api } from './api';
import {
  type CartItem,
  type Dish,
  type DishCategory,
  type GroceryItem,
  type Ingredient,
  type KitchenSettings,
  type MealPeriod,
  type MemberProfile,
  type Order,
  type OrderStatus,
  type Review,
  type SpiceLevel,
} from './types';
import { AuthView } from './components/AuthView';
import { MenuTab } from './components/MenuTab';
import { OrdersTab } from './components/OrdersTab';
import { GroceryTab } from './components/GroceryTab';
import { RankingsTab } from './components/RankingsTab';
import { ProfileTab } from './components/ProfileTab';
import { CartSheet } from './components/CartSheet';
import { RandomPickerModal } from './components/RandomPickerModal';
import { DishEditorModal } from './components/DishEditorModal';

type TabKey = 'menu' | 'orders' | 'grocery' | 'rankings' | 'profile';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentMember, setCurrentMember] = useState<MemberProfile | null>(null);

  const [settings, setSettings] = useState<KitchenSettings | null>(null);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [activeTab, setActiveTab] = useState<TabKey>('menu');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [randomPickerOpen, setRandomPickerOpen] = useState(false);
  const [dishEditorOpen, setDishEditorOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 2600);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const data = await api.bootstrap();
      setSettings(data.settings);
      setMembers(data.members);
      setDishes(data.dishes);
      setOrders(data.orders);
      setGroceryItems(data.groceryItems);
      setReviews(data.reviews);
      setCurrentMember((prev) => {
        if (!prev) return prev;
        return data.members.find((m) => m.uid === prev.uid) || prev;
      });
    } catch (err) {
      if ((err as { status?: number })?.status === 401) {
        setCurrentMember(null);
      }
    }
  }, []);

  // Initial session check
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.me();
        if (mounted && res.member) {
          setCurrentMember(res.member);
        }
      } catch {
        if (mounted) setCurrentMember(null);
      } finally {
        if (mounted) setAuthReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Load full state + subscribe to realtime SSE updates once authenticated
  useEffect(() => {
    if (!currentMember) {
      setSettings(null);
      setMembers([]);
      setDishes([]);
      setOrders([]);
      setGroceryItems([]);
      setReviews([]);
      setCart([]);
      return;
    }

    refreshData();

    const es = new EventSource('/api/events', { withCredentials: true });
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload?.type === 'sync') {
          refreshData();
        }
      } catch {
        // ignore keepalive comments
      }
    };

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshData();
      }
    };
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      es.close();
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [currentMember?.uid, refreshData]);

  const dishLikeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of reviews) {
      for (const id of r.likedDishIds) {
        map[id] = (map[id] || 0) + 1;
      }
    }
    return map;
  }, [reviews]);

  const dishOrderCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      for (const item of o.items) {
        map[item.dishId] = (map[item.dishId] || 0) + item.quantity;
      }
    }
    return map;
  }, [orders]);

  const activeOrderBadge = useMemo(
    () =>
      orders.filter((o) =>
        ['pending', 'prepping', 'cooking', 'ready'].includes(o.status),
      ).length,
    [orders],
  );

  const pendingGroceryBadge = useMemo(
    () => groceryItems.filter((g) => !g.checked).length,
    [groceryItems],
  );

  const updateCartByDish = (dish: Dish, delta: number) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.dish.id === dish.id);
      if (idx === -1) {
        return delta > 0 ? [...prev, { dish, quantity: delta }] : prev;
      }
      const nextQty = prev[idx].quantity + delta;
      if (nextQty <= 0) return prev.filter((c) => c.dish.id !== dish.id);
      return prev.map((c, i) => (i === idx ? { ...c, quantity: nextQty } : c));
    });
  };

  const updateCartById = (dishId: string, delta: number) => {
    const target = cart.find((c) => c.dish.id === dishId);
    if (target) updateCartByDish(target.dish, delta);
  };

  const addDishesToCart = (selected: Dish[]) => {
    for (const d of selected) updateCartByDish(d, 1);
    showToast(`已将 ${selected.length} 道菜加入点餐车 🧺`);
  };

  const handleSaveDish = async (data: {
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
  }) => {
    if (editingDish) {
      await api.updateDish(editingDish.id, data);
      showToast(`已更新「${data.name}」`);
    } else {
      await api.createDish(data);
      showToast(`已上架新菜「${data.name}」🎉`);
    }
    setEditingDish(null);
    await refreshData();
  };

  const handleImportDemoDishes = async () => {
    await api.seedDemoDishes();
    await refreshData();
    showToast('已摆好 4 道演示家常菜，随时可编辑或删除～');
  };

  const handleSubmitOrder = async (payload: {
    mealPeriod: MealPeriod;
    mealDate: string;
    note: string;
    syncGrocery: boolean;
  }) => {
    if (cart.length === 0) return;
    await api.createOrder({
      items: cart.map((c) => ({ dishId: c.dish.id, quantity: c.quantity })),
      mealPeriod: payload.mealPeriod,
      mealDate: payload.mealDate,
      note: payload.note,
      syncGrocery: payload.syncGrocery,
    });
    setCart([]);
    setActiveTab('orders');
    await refreshData();
    showToast('点单已飞往后厨，等待罗大厨接单 🍳');
  };

  const handleAdvanceStatus = async (order: Order, nextStatus: OrderStatus) => {
    await api.updateOrderStatus(order.id, nextStatus);
    await refreshData();
    const tips: Record<string, string> = {
      prepping: '已接单，开始洗菜切菜啦 🔪',
      cooking: '起锅烧油，满屋飘香中 🔥',
      ready: '已通知全家人开饭啦 🍚',
    };
    showToast(tips[nextStatus] || '状态已更新');
  };

  const handleCancelOrder = async (order: Order) => {
    await api.updateOrderStatus(order.id, 'cancelled');
    await refreshData();
    showToast('已取消这份点单');
  };

  const handleSubmitReview = async (payload: {
    order: Order;
    flowers: number;
    likedDishIds: string[];
    likedDishNames: string[];
    praise: string;
  }) => {
    await api.createReview({
      orderId: payload.order.id,
      flowers: payload.flowers,
      likedDishIds: payload.likedDishIds,
      likedDishNames: payload.likedDishNames,
      praise: payload.praise,
    });
    await refreshData();
    showToast(`已送出 ${payload.flowers} 朵小红花，罗大厨笑开花啦 🌺`);
  };

  const handleAddManualGrocery = async (name: string, amount: string) => {
    await api.addManualGrocery(name, amount);
    await refreshData();
    showToast(`已把「${name}」加入买菜清单`);
  };

  const handleToggleGrocery = async (item: GroceryItem) => {
    await api.toggleGrocery(item.id, !item.checked);
    await refreshData();
  };

  const handleDeleteGrocery = async (item: GroceryItem) => {
    await api.deleteGrocery(item.id);
    await refreshData();
  };

  const handleClearCheckedGrocery = async () => {
    const res = await api.clearCheckedGrocery();
    await refreshData();
    if (res.deleted > 0) {
      showToast(`已清理 ${res.deleted} 项已买食材`);
    }
  };

  const handleSyncGroceryFromOrders = async () => {
    const res = await api.syncGroceryFromOrders();
    await refreshData();
    return res.added;
  };

  const handleSaveProfile = async (patch: {
    nickname: string;
    avatar: string;
    spiceLevel: SpiceLevel;
    dislikes: string[];
    allergies: string;
    favoriteNote: string;
  }) => {
    const res = await api.updateMyProfile(patch);
    setCurrentMember(res.member);
    await refreshData();
    showToast('口味档案已保存 😋');
  };

  const handleSaveSettings = async (patch: {
    kitchenName: string;
    announcement: string;
  }) => {
    await api.updateSettings(patch);
    await refreshData();
    showToast('小馆招牌与公告已更新 ✨');
  };

  const handleToggleMemberChef = async (target: MemberProfile) => {
    const nextRole = target.role === 'chef' ? 'family' : 'chef';
    await api.updateMemberRole(target.uid, nextRole);
    await refreshData();
    showToast(
      nextRole === 'chef'
        ? `已授予「${target.nickname}」大厨权限 👨‍🍳`
        : `已将「${target.nickname}」调整为家庭食客`,
    );
  };

  const handleResetMemberPassword = async (target: MemberProfile) => {
    const nextPwd = window.prompt(
      `给「${target.nickname}」（账号 ${target.username}）设置一个新密码（至少 6 位）：`,
    );
    if (!nextPwd) return;
    if (nextPwd.length < 6) {
      showToast('新密码至少需要 6 位哦');
      return;
    }
    await api.resetMemberPassword(target.uid, nextPwd);
    showToast(`已为「${target.nickname}」重置密码 🔑`);
  };

  const handleToggleDishAvailable = async (dish: Dish) => {
    await api.updateDish(dish.id, { available: !dish.available });
    await refreshData();
    showToast(
      dish.available
        ? `「${dish.name}」已标记为今日售罄`
        : `「${dish.name}」已恢复可点`,
    );
  };

  const handleDeleteDish = async (dish: Dish) => {
    if (!window.confirm(`确定要从菜谱里删除「${dish.name}」吗？`)) return;
    await api.deleteDish(dish.id);
    setCart((prev) => prev.filter((c) => c.dish.id !== dish.id));
    await refreshData();
    showToast(`已删除「${dish.name}」`);
  };

  const handleSignOut = async () => {
    await api.logout();
    setCurrentMember(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen max-w-[480px] mx-auto paper-surface flex flex-col items-center justify-center gap-3 shadow-xl">
        <div className="text-4xl animate-bounce">🥘</div>
        <p className="text-sm font-serif-warm font-bold text-[#6B5140]">
          小罗私房菜正在热锅中...
        </p>
      </div>
    );
  }

  if (!currentMember) {
    return <AuthView onAuthenticated={(m) => setCurrentMember(m)} />;
  }

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { key: 'menu', label: '点餐', icon: <UtensilsCrossed className="w-5 h-5" /> },
    {
      key: 'orders',
      label: '后厨',
      icon: <ChefHat className="w-5 h-5" />,
      badge: activeOrderBadge,
    },
    {
      key: 'grocery',
      label: '买菜',
      icon: <ShoppingCart className="w-5 h-5" />,
      badge: pendingGroceryBadge,
    },
    { key: 'rankings', label: '夸夸榜', icon: <Award className="w-5 h-5" /> },
    {
      key: 'profile',
      label: currentMember.role === 'chef' ? '大厨/我' : '我的',
      icon: <UserIcon className="w-5 h-5" />,
    },
  ];

  return (
    <div className="min-h-screen w-full max-w-[480px] mx-auto paper-surface shadow-2xl relative flex flex-col">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] px-4 py-2.5 rounded-full bg-[#3A271B]/95 text-[#FFF9F0] text-xs font-semibold shadow-xl animate-pop-in">
          {toast}
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'menu' && (
          <MenuTab
            settings={settings}
            member={currentMember}
            dishes={dishes}
            cart={cart}
            dishLikeCounts={dishLikeCounts}
            dishOrderCounts={dishOrderCounts}
            onUpdateCart={updateCartByDish}
            onOpenRandomPicker={() => setRandomPickerOpen(true)}
            onOpenAddDish={() => {
              setEditingDish(null);
              setDishEditorOpen(true);
            }}
            onImportDemoDishes={handleImportDemoDishes}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersTab
            member={currentMember}
            orders={orders}
            onAdvanceStatus={handleAdvanceStatus}
            onCancelOrder={handleCancelOrder}
            onSubmitReview={handleSubmitReview}
            onGoGrocery={() => setActiveTab('grocery')}
          />
        )}

        {activeTab === 'grocery' && (
          <GroceryTab
            member={currentMember}
            groceryItems={groceryItems}
            orders={orders}
            onAddManual={handleAddManualGrocery}
            onToggleItem={handleToggleGrocery}
            onDeleteItem={handleDeleteGrocery}
            onClearChecked={handleClearCheckedGrocery}
            onSyncFromOrders={handleSyncGroceryFromOrders}
          />
        )}

        {activeTab === 'rankings' && (
          <RankingsTab
            settings={settings}
            dishes={dishes}
            orders={orders}
            reviews={reviews}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileTab
            member={currentMember}
            members={members}
            settings={settings}
            dishes={dishes}
            onSaveProfile={handleSaveProfile}
            onSaveSettings={handleSaveSettings}
            onToggleMemberChef={handleToggleMemberChef}
            onResetMemberPassword={handleResetMemberPassword}
            onOpenAddDish={() => {
              setEditingDish(null);
              setDishEditorOpen(true);
            }}
            onEditDish={(d) => {
              setEditingDish(d);
              setDishEditorOpen(true);
            }}
            onToggleDishAvailable={handleToggleDishAvailable}
            onDeleteDish={handleDeleteDish}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {activeTab === 'menu' && (
        <CartSheet
          cart={cart}
          member={currentMember}
          open={cartOpen}
          onOpen={() => setCartOpen(true)}
          onClose={() => setCartOpen(false)}
          onUpdateQty={updateCartById}
          onClearCart={() => setCart([])}
          onSubmitOrder={handleSubmitOrder}
        />
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none">
        <div className="max-w-[480px] mx-auto bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#E8D8C5] px-2 pt-2 pb-safe grid grid-cols-5 pointer-events-auto shadow-[0_-4px_16px_rgba(99,62,34,0.06)]">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors ${
                  active ? 'text-[#D95B38]' : 'text-[#8E7360]'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D95B38] text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : null}
                </div>
                <span
                  className={`text-[10px] ${
                    active ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {randomPickerOpen && (
        <RandomPickerModal
          dishes={dishes}
          onClose={() => setRandomPickerOpen(false)}
          onAddDishes={addDishesToCart}
        />
      )}

      {dishEditorOpen && (
        <DishEditorModal
          dish={editingDish}
          onClose={() => {
            setDishEditorOpen(false);
            setEditingDish(null);
          }}
          onSave={handleSaveDish}
        />
      )}
    </div>
  );
}
