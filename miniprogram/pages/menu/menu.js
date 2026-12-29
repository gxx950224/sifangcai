const {
  api,
  resolveImageUrl,
  PREVIEW_SAMPLE_DISHES,
  DISH_CATEGORIES,
  CATEGORY_ICONS,
  MEAL_PERIODS,
  QUICK_ORDER_NOTES,
  formatTodayDate,
  suggestMealPeriod,
  aggregateFunPrices,
} = require('../../utils/api');

const app = getApp();

Page({
  data: {
    loggedIn: false,
    member: { nickname: '家人', avatar: '🍽️', role: 'family', spiceLevel: '微辣', dislikes: [], allergies: '' },
    isChef: false,
    kitchenName: '小罗私房菜',
    announcement: '家庭私房菜谱与点菜备忘，今天想吃点什么？',
    dishes: [],
    categoryTabs: [],
    selectedCategory: '全部',
    search: '',
    filteredDishes: [],
    cartItems: [],
    cartCount: 0,
    cartFunSummary: '',
    cartOpen: false,
    mealPeriods: MEAL_PERIODS,
    mealPeriod: suggestMealPeriod(),
    mealDate: formatTodayDate(),
    orderNote: '',
    quickOrderNotes: QUICK_ORDER_NOTES,
    syncGrocery: true,
    submittingOrder: false,
    detailDish: null,
    randomOpen: false,
    randomMode: 'single',
    pickedDishes: [],
    seeding: false,
  },

  async onShow() {
    await app.tryRestoreSession();
    this.syncView();
  },

  async onPullDownRefresh() {
    try {
      await app.tryRestoreSession();
      this.syncView();
    } finally {
      wx.stopPullDownRefresh();
    }
  },

  onShareAppMessage() {
    return {
      title: `${this.data.kitchenName}开伙啦！来看看今天想吃哪几道菜 🥘`,
      path: '/pages/menu/menu',
      imageUrl: '/assets/images/kitchen-banner.jpg',
    };
  },

  goLogin() {
    app.goLogin();
  },

  syncView() {
    const g = app.globalData;
    const loggedIn = Boolean(g.member);
    const member = g.member || this.data.member;
    const settings = g.settings;
    const dishes = loggedIn ? g.dishes || [] : PREVIEW_SAMPLE_DISHES;
    const orders = loggedIn ? g.orders || [] : [];
    const reviews = loggedIn ? g.reviews || [] : [];
    const cart = loggedIn ? g.cart || [] : [];

    const likeMap = {};
    reviews.forEach((r) => {
      (r.likedDishIds || []).forEach((id) => {
        likeMap[id] = (likeMap[id] || 0) + 1;
      });
    });

    const orderMap = {};
    orders.forEach((o) => {
      if (o.status === 'cancelled') return;
      (o.items || []).forEach((it) => {
        orderMap[it.dishId] = (orderMap[it.dishId] || 0) + (it.quantity || 1);
      });
    });

    const cartQtyMap = {};
    cart.forEach((c) => {
      cartQtyMap[c.dish.id] = c.quantity;
    });

    const catCounts = { 全部: dishes.length };
    DISH_CATEGORIES.forEach((c) => {
      catCounts[c] = 0;
    });
    dishes.forEach((d) => {
      catCounts[d.category] = (catCounts[d.category] || 0) + 1;
    });

    const categoryTabs = ['全部', ...DISH_CATEGORIES].map((name) => ({
      name,
      icon: CATEGORY_ICONS[name] || '🍽️',
      count: catCounts[name] || 0,
    }));

    const q = this.data.search.trim().toLowerCase();
    const sel = this.data.selectedCategory;
    const filteredDishes = dishes
      .filter((d) => {
        if (sel !== '全部' && d.category !== sel) return false;
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          (d.description || '').toLowerCase().includes(q) ||
          (d.tags || []).some((t) => t.toLowerCase().includes(q)) ||
          (d.ingredients || []).some((i) => i.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.available !== b.available) return a.available ? -1 : 1;
        return String(b.createdAt).localeCompare(String(a.createdAt));
      })
      .map((d) => {
        const likes = likeMap[d.id] || 0;
        const cnt = orderMap[d.id] || 0;
        return {
          ...d,
          displayImage: resolveImageUrl(d.imageUrl),
          displayTags: (d.tags || []).slice(0, 2),
          statText: likes > 0 ? `🌺${likes}` : cnt > 0 ? `选过${cnt}次` : '',
          cartQty: cartQtyMap[d.id] || 0,
        };
      });

    const cartItems = cart.map((c) => ({
      id: c.dish.id,
      dish: c.dish,
      quantity: c.quantity,
      displayImage: resolveImageUrl(c.dish.imageUrl),
    }));
    const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
    const cartFunSummary = aggregateFunPrices(
      cart.map((c) => ({ funPrice: c.dish.funPrice, quantity: c.quantity })),
    );

    const kitchenName = (settings && settings.kitchenName) || '小罗私房菜';
    wx.setNavigationBarTitle({ title: kitchenName });

    this.setData({
      loggedIn,
      member,
      isChef: loggedIn && member.role === 'chef',
      kitchenName,
      announcement:
        (settings && settings.announcement) ||
        '家庭私房菜谱与点菜备忘，今天想吃点什么？',
      dishes,
      categoryTabs,
      filteredDishes,
      cartItems,
      cartCount,
      cartFunSummary,
    });
  },

  noop() {},

  selectCategory(e) {
    this.setData({ selectedCategory: e.currentTarget.dataset.cat }, () => this.syncView());
  },

  onSearchInput(e) {
    this.setData({ search: e.detail.value }, () => this.syncView());
  },

  clearSearch() {
    this.setData({ search: '' }, () => this.syncView());
  },

  incDish(e) {
    if (!this.data.loggedIn) {
      wx.showToast({ title: '请先登录家人账号开始选菜', icon: 'none' });
      setTimeout(() => app.goLogin(), 400);
      return;
    }
    const id = e.currentTarget.dataset.id;
    const dish = (app.globalData.dishes || []).find((d) => d.id === id);
    if (!dish) return;
    app.updateCart(dish, 1);
    this.syncView();
  },

  decDish(e) {
    const id = e.currentTarget.dataset.id;
    const dish = (app.globalData.dishes || []).find((d) => d.id === id);
    if (!dish) return;
    app.updateCart(dish, -1);
    if (app.globalData.cart.length === 0) this.setData({ cartOpen: false });
    this.syncView();
  },

  openCart() {
    this.setData({
      cartOpen: true,
      mealPeriod: suggestMealPeriod(),
      mealDate: formatTodayDate(),
    });
  },

  closeCart() {
    this.setData({ cartOpen: false });
  },

  clearCart() {
    app.clearCart();
    this.setData({ cartOpen: false });
    this.syncView();
  },

  pickMealPeriod(e) {
    this.setData({ mealPeriod: e.currentTarget.dataset.period });
  },

  onMealDateChange(e) {
    this.setData({ mealDate: e.detail.value });
  },

  onOrderNoteInput(e) {
    this.setData({ orderNote: e.detail.value });
  },

  appendQuickNote(e) {
    const chip = e.currentTarget.dataset.note;
    const prev = this.data.orderNote;
    if (prev.includes(chip)) return;
    this.setData({ orderNote: prev ? `${prev}，${chip}` : chip });
  },

  toggleSyncGrocery() {
    this.setData({ syncGrocery: !this.data.syncGrocery });
  },

  async submitOrder() {
    const cart = app.globalData.cart || [];
    if (cart.length === 0) return;
    this.setData({ submittingOrder: true });
    try {
      await api.createOrder({
        items: cart.map((c) => ({ dishId: c.dish.id, quantity: c.quantity })),
        mealPeriod: this.data.mealPeriod,
        mealDate: this.data.mealDate,
        note: this.data.orderNote.trim(),
        syncGrocery: this.data.syncGrocery,
      });
      app.clearCart();
      this.setData({ cartOpen: false, orderNote: '' });
      await app.refreshBootstrap();
      this.syncView();
      wx.showToast({ title: '今日菜单已发给大厨 🍳', icon: 'success' });
      setTimeout(() => {
        wx.switchTab({ url: '/pages/orders/orders' });
      }, 600);
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '发送失败', icon: 'none' });
    } finally {
      this.setData({ submittingOrder: false });
    }
  },

  openDetail(e) {
    const id = e.currentTarget.dataset.id;
    const dish = this.data.filteredDishes.find((d) => d.id === id);
    if (dish) this.setData({ detailDish: dish });
  },

  closeDetail() {
    this.setData({ detailDish: null });
  },

  addDetailToCart() {
    if (!this.data.loggedIn) {
      this.setData({ detailDish: null });
      app.goLogin();
      return;
    }
    const d = this.data.detailDish;
    if (!d) return;
    app.updateCart(d, 1);
    this.setData({ detailDish: null });
    this.syncView();
    wx.showToast({ title: '已加入今日菜单', icon: 'none' });
  },

  openRandomModal() {
    this.setData({ randomOpen: true, pickedDishes: [] });
  },

  closeRandomModal() {
    this.setData({ randomOpen: false });
  },

  setRandomMode(e) {
    this.setData({ randomMode: e.currentTarget.dataset.mode, pickedDishes: [] });
  },

  rollRandom() {
    const available = (this.data.dishes || []).filter((d) => d.available);
    if (available.length === 0) {
      wx.showToast({ title: '暂时还没有可点的菜品哦', icon: 'none' });
      return;
    }
    let chosen = [];
    if (this.data.randomMode === 'single') {
      chosen = [available[Math.floor(Math.random() * available.length)]];
    } else {
      const used = {};
      const pickByCats = (cats) => {
        const pool = available.filter((d) => cats.includes(d.category) && !used[d.id]);
        if (pool.length === 0) return;
        const item = pool[Math.floor(Math.random() * pool.length)];
        chosen.push(item);
        used[item.id] = true;
      };
      pickByCats(['拿手硬菜', '荤菜']);
      pickByCats(['素菜']);
      pickByCats(['汤羹', '甜品饮品', '主食']);
      while (chosen.length < Math.min(3, available.length)) {
        const rest = available.filter((d) => !used[d.id]);
        if (rest.length === 0) break;
        const item = rest[Math.floor(Math.random() * rest.length)];
        chosen.push(item);
        used[item.id] = true;
      }
    }
    this.setData({
      pickedDishes: chosen.map((d) => ({
        ...d,
        displayImage: resolveImageUrl(d.imageUrl),
      })),
    });
  },

  addPickedToCart() {
    if (!this.data.loggedIn) {
      this.setData({ randomOpen: false });
      wx.showToast({ title: '登录后即可保存今日菜单', icon: 'none' });
      setTimeout(() => app.goLogin(), 400);
      return;
    }
    this.data.pickedDishes.forEach((d) => app.updateCart(d, 1));
    this.setData({ randomOpen: false });
    this.syncView();
    wx.showToast({ title: `已加入 ${this.data.pickedDishes.length} 道菜 🧺`, icon: 'none' });
  },

  goAddDish() {
    app.globalData.editingDish = null;
    wx.navigateTo({ url: '/pages/dish-editor/dish-editor' });
  },

  async importDemo() {
    this.setData({ seeding: true });
    try {
      await api.seedDemoDishes();
      await app.refreshBootstrap();
      this.syncView();
      wx.showToast({ title: '已摆好 4 道演示菜', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '导入失败', icon: 'none' });
    } finally {
      this.setData({ seeding: false });
    }
  },
});
