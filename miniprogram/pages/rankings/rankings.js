const { resolveImageUrl, formatShortDate } = require('../../utils/api');

const app = getApp();

Page({
  data: {
    loggedIn: false,
    kitchenName: '小罗私房菜',
    chefBadge: '🔥',
    chefTitle: '新晋私房小当家',
    chefNextText: '再收获 5 朵小红花晋级下一称号',
    totalFlowers: 0,
    cookedOrders: 0,
    dishCount: 0,
    topDishes: [],
    reviews: [],
  },

  async onShow() {
    await this.loadRankings();
  },

  goLogin() {
    app.goLogin();
  },

  async loadRankings() {
    const loggedIn = await app.tryRestoreSession();
    this.setData({ loggedIn });
    if (!loggedIn) return;
    this.syncView();
  },

  async onPullDownRefresh() {
    try {
      await this.loadRankings();
    } finally {
      wx.stopPullDownRefresh();
    }
  },

  syncView() {
    const g = app.globalData;
    const settings = g.settings;
    const dishes = g.dishes || [];
    const orders = g.orders || [];
    const reviews = g.reviews || [];

    const cookedOrders = orders.filter((o) =>
      ['ready', 'completed'].includes(o.status),
    ).length;
    const totalFlowers = reviews.reduce((s, r) => s + (r.flowers || 0), 0);

    let rank = { badge: '🔥', title: '新晋私房小当家', next: 5 };
    if (totalFlowers >= 50) rank = { badge: '👑', title: '罗氏传奇厨神', next: null };
    else if (totalFlowers >= 20) rank = { badge: '🌟', title: '家庭米其林三星主厨', next: 50 };
    else if (totalFlowers >= 5) rank = { badge: '👨‍🍳', title: '暖心掌勺大厨', next: 20 };

    const scoreMap = {};
    dishes.forEach((d) => {
      scoreMap[d.id] = {
        dishId: d.id,
        name: d.name,
        displayImage: resolveImageUrl(d.imageUrl),
        orders: 0,
        likes: 0,
      };
    });

    orders.forEach((o) => {
      if (o.status === 'cancelled') return;
      (o.items || []).forEach((it) => {
        if (!scoreMap[it.dishId]) {
          scoreMap[it.dishId] = {
            dishId: it.dishId,
            name: it.name,
            displayImage: resolveImageUrl(it.imageUrl),
            orders: 0,
            likes: 0,
          };
        }
        scoreMap[it.dishId].orders += it.quantity || 1;
      });
    });

    reviews.forEach((r) => {
      (r.likedDishIds || []).forEach((id, idx) => {
        if (!scoreMap[id]) {
          scoreMap[id] = {
            dishId: id,
            name: (r.likedDishNames && r.likedDishNames[idx]) || '私房美味',
            displayImage: '/assets/images/dish-meat.jpg',
            orders: 0,
            likes: 0,
          };
        }
        scoreMap[id].likes += 1;
      });
    });

    const topDishes = Object.keys(scoreMap)
      .map((k) => scoreMap[k])
      .filter((d) => d.orders > 0 || d.likes > 0)
      .sort((a, b) => b.likes * 2 + b.orders - (a.likes * 2 + a.orders))
      .slice(0, 8);

    const displayReviews = reviews
      .slice()
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map((r) => ({
        ...r,
        dateText: formatShortDate(r.createdAt),
        flowersText: '🌺'.repeat(Math.max(1, Math.min(5, r.flowers || 5))),
      }));

    this.setData({
      kitchenName: (settings && settings.kitchenName) || '小罗私房菜',
      chefBadge: rank.badge,
      chefTitle: rank.title,
      chefNextText: rank.next
        ? `再收获 ${Math.max(0, rank.next - totalFlowers)} 朵小红花晋级下一称号`
        : '全家一致认证的最高厨艺殿堂！',
      totalFlowers,
      cookedOrders,
      dishCount: dishes.length,
      topDishes,
      reviews: displayReviews,
    });
  },
});
