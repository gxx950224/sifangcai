const { api, getToken, clearToken } = require('./utils/api');

App({
  globalData: {
    member: null,
    settings: null,
    members: [],
    dishes: [],
    orders: [],
    groceryItems: [],
    reviews: [],
    cart: [], // [{ dish, quantity }]
    editingDish: null,
    lastSyncAt: 0,
  },

  onLaunch() {
    if (getToken()) {
      this.refreshBootstrap().catch(() => {});
    }
  },

  async ensureAuthenticated() {
    const token = getToken();
    if (!token) {
      wx.reLaunch({ url: '/pages/auth/auth' });
      return false;
    }
    if (!this.globalData.member) {
      try {
        const res = await api.me();
        if (!res.member) {
          clearToken();
          wx.reLaunch({ url: '/pages/auth/auth' });
          return false;
        }
        this.globalData.member = res.member;
      } catch (err) {
        if (err && err.statusCode === 401) {
          clearToken();
          wx.reLaunch({ url: '/pages/auth/auth' });
          return false;
        }
        throw err;
      }
    }
    return true;
  },

  async refreshBootstrap() {
    const data = await api.bootstrap();
    this.globalData.settings = data.settings || null;
    this.globalData.members = data.members || [];
    this.globalData.dishes = data.dishes || [];
    this.globalData.orders = data.orders || [];
    this.globalData.groceryItems = data.groceryItems || [];
    this.globalData.reviews = data.reviews || [];
    this.globalData.lastSyncAt = Date.now();

    if (this.globalData.member) {
      const updated = this.globalData.members.find(
        (m) => m.uid === this.globalData.member.uid,
      );
      if (updated) this.globalData.member = updated;
    } else if (getToken()) {
      try {
        const meRes = await api.me();
        this.globalData.member = meRes.member || null;
      } catch {
        // ignore
      }
    }

    // Sync live tab badges for active orders & pending groceries
    const activeOrders = this.globalData.orders.filter((o) =>
      ['pending', 'prepping', 'cooking', 'ready'].includes(o.status),
    ).length;
    const pendingGroceries = this.globalData.groceryItems.filter(
      (g) => !g.checked,
    ).length;

    if (activeOrders > 0) {
      wx.setTabBarBadge({ index: 1, text: String(activeOrders > 99 ? '99+' : activeOrders) }).catch(() => {});
    } else {
      wx.removeTabBarBadge({ index: 1 }).catch(() => {});
    }

    if (pendingGroceries > 0) {
      wx.setTabBarBadge({ index: 2, text: String(pendingGroceries > 99 ? '99+' : pendingGroceries) }).catch(() => {});
    } else {
      wx.removeTabBarBadge({ index: 2 }).catch(() => {});
    }

    return data;
  },

  updateCart(dish, delta) {
    const cart = this.globalData.cart.slice();
    const idx = cart.findIndex((c) => c.dish.id === dish.id);
    if (idx === -1) {
      if (delta > 0) cart.push({ dish, quantity: delta });
    } else {
      const next = cart[idx].quantity + delta;
      if (next <= 0) cart.splice(idx, 1);
      else cart[idx] = { dish: cart[idx].dish, quantity: next };
    }
    this.globalData.cart = cart;
    return cart;
  },

  clearCart() {
    this.globalData.cart = [];
  },

  resetState() {
    clearToken();
    this.globalData.member = null;
    this.globalData.settings = null;
    this.globalData.members = [];
    this.globalData.dishes = [];
    this.globalData.orders = [];
    this.globalData.groceryItems = [];
    this.globalData.reviews = [];
    this.globalData.cart = [];
    this.globalData.editingDish = null;
    wx.removeTabBarBadge({ index: 1 }).catch(() => {});
    wx.removeTabBarBadge({ index: 2 }).catch(() => {});
  },
});
