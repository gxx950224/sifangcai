const {
  api,
  resolveImageUrl,
  ORDER_STATUS_META,
  QUICK_PRAISES,
  formatClock,
} = require('../../utils/api');

const app = getApp();

Page({
  data: {
    loggedIn: false,
    isChef: false,
    filter: 'active',
    activeCount: 0,
    filteredOrders: [],
    reviewOrder: null,
    reviewFlowers: 5,
    flowerChoices: [1, 2, 3, 4, 5],
    reviewDishChoices: [],
    reviewPraise: '',
    quickPraises: QUICK_PRAISES,
    submittingReview: false,
  },

  pollTimer: null,

  async onShow() {
    const loggedIn = await app.tryRestoreSession();
    this.setData({ loggedIn });
    if (!loggedIn) {
      this.stopPolling();
      this.setData({ isChef: false, activeCount: 0, filteredOrders: [] });
      return;
    }
    this.syncView();
    this.startPolling();
  },

  onHide() {
    this.stopPolling();
  },

  onUnload() {
    this.stopPolling();
  },

  goLogin() {
    app.goLogin();
  },

  startPolling() {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      if (!this.data.loggedIn) return;
      app.refreshBootstrap().then(() => this.syncView()).catch(() => {});
    }, 12000);
  },

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  },

  async loadOrders() {
    const loggedIn = await app.tryRestoreSession();
    this.setData({ loggedIn });
    if (!loggedIn) {
      this.stopPolling();
      this.setData({ isChef: false, activeCount: 0, filteredOrders: [] });
      return;
    }
    this.syncView();
  },

  async onPullDownRefresh() {
    await this.loadOrders();
    wx.stopPullDownRefresh();
  },

  syncView() {
    const member = app.globalData.member || {};
    const orders = (app.globalData.orders || []).slice().sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
    const activeCount = orders.filter((o) =>
      ['pending', 'prepping', 'cooking', 'ready'].includes(o.status),
    ).length;

    const filter = this.data.filter;
    const filtered = orders
      .filter((o) => {
        if (filter === 'active') return ['pending', 'prepping', 'cooking', 'ready'].includes(o.status);
        if (filter === 'done') return ['completed', 'cancelled'].includes(o.status);
        return true;
      })
      .map((o) => {
        const meta = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.pending;
        const taste = o.memberTasteSnapshot || {};
        const dislikes = taste.dislikes || [];
        const allergies = taste.allergies || '';
        return {
          ...o,
          isOwner: o.orderedByUid === member.uid,
          clockText: formatClock(o.createdAt),
          statusLabel: meta.label,
          statusColor: meta.color,
          statusBg: meta.bg,
          step: meta.step,
          tasteSpice: taste.spiceLevel || '微辣',
          tasteDislikes: dislikes,
          tasteAllergies: allergies,
          hasTasteAlert: dislikes.length > 0 || Boolean(allergies),
          displayItems: (o.items || []).map((it) => ({
            ...it,
            displayImage: resolveImageUrl(it.imageUrl),
          })),
        };
      });

    this.setData({
      isChef: member.role === 'chef',
      activeCount,
      filteredOrders: filtered,
    });
  },

  noop() {},

  setFilter(e) {
    this.setData({ filter: e.currentTarget.dataset.f }, () => this.syncView());
  },

  goGrocery() {
    wx.switchTab({ url: '/pages/grocery/grocery' });
  },

  async advanceStatus(e) {
    const { id, next } = e.currentTarget.dataset;
    try {
      await api.updateOrderStatus(id, next);
      await app.refreshBootstrap();
      this.syncView();
      const tips = {
        prepping: '收到，开始备菜啦 🔪',
        cooking: '起锅烧油，满屋飘香中 🔥',
        ready: '已通知全家人开饭啦 🍚',
      };
      wx.showToast({ title: tips[next] || '已更新', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
    }
  },

  async cancelOrder(e) {
    const { id } = e.currentTarget.dataset;
    try {
      await api.updateOrderStatus(id, 'cancelled');
      await app.refreshBootstrap();
      this.syncView();
      wx.showToast({ title: '已取消本顿菜单', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '取消失败', icon: 'none' });
    }
  },

  openReview(e) {
    const { id } = e.currentTarget.dataset;
    const order = (app.globalData.orders || []).find((o) => o.id === id);
    if (!order) return;
    const seen = {};
    const reviewDishChoices = [];
    (order.items || []).forEach((it) => {
      if (seen[it.dishId]) return;
      seen[it.dishId] = true;
      reviewDishChoices.push({ dishId: it.dishId, name: it.name, liked: true });
    });
    this.setData({
      reviewOrder: order,
      reviewFlowers: 5,
      reviewDishChoices,
      reviewPraise: '',
    });
  },

  closeReview() {
    this.setData({ reviewOrder: null });
  },

  pickFlowers(e) {
    this.setData({ reviewFlowers: Number(e.currentTarget.dataset.n) });
  },

  toggleReviewDish(e) {
    const id = e.currentTarget.dataset.id;
    const next = this.data.reviewDishChoices.map((d) =>
      d.dishId === id ? { ...d, liked: !d.liked } : d,
    );
    this.setData({ reviewDishChoices: next });
  },

  onPraiseInput(e) {
    this.setData({ reviewPraise: e.detail.value });
  },

  pickQuickPraise(e) {
    this.setData({ reviewPraise: e.currentTarget.dataset.text });
  },

  async submitReview() {
    const order = this.data.reviewOrder;
    if (!order) return;
    const liked = this.data.reviewDishChoices.filter((d) => d.liked);
    this.setData({ submittingReview: true });
    try {
      await api.createReview({
        orderId: order.id,
        flowers: this.data.reviewFlowers,
        likedDishIds: liked.map((d) => d.dishId),
        likedDishNames: liked.map((d) => d.name),
        praise: this.data.reviewPraise.trim() || '超级好吃，辛苦大厨啦！',
      });
      this.setData({ reviewOrder: null });
      await app.refreshBootstrap();
      this.syncView();
      wx.showToast({ title: `已送出 ${this.data.reviewFlowers} 朵小红花 🌺`, icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '提交失败', icon: 'none' });
    } finally {
      this.setData({ submittingReview: false });
    }
  },
});
