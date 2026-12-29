const { api } = require('../../utils/api');

const app = getApp();

Page({
  data: {
    loggedIn: false,
    newName: '',
    newAmount: '',
    activeOrdersCount: 0,
    pendingItems: [],
    checkedItems: [],
  },

  async onShow() {
    await this.loadGrocery();
  },

  goLogin() {
    app.goLogin();
  },

  async loadGrocery() {
    const loggedIn = await app.tryRestoreSession();
    this.setData({ loggedIn });
    if (!loggedIn) {
      this.setData({ activeOrdersCount: 0, pendingItems: [], checkedItems: [] });
      return;
    }
    this.syncView();
  },

  async onPullDownRefresh() {
    await this.loadGrocery();
    wx.stopPullDownRefresh();
  },

  syncView() {
    const member = app.globalData.member || {};
    const items = app.globalData.groceryItems || [];
    const orders = app.globalData.orders || [];
    const activeOrdersCount = orders.filter((o) =>
      ['pending', 'prepping', 'cooking'].includes(o.status),
    ).length;

    const enrich = (i) => ({
      ...i,
      dishesText: (i.dishNames || []).join('、'),
      canDelete: member.role === 'chef' || i.createdBy === member.uid,
    });

    const pendingItems = items
      .filter((i) => !i.checked)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map(enrich);

    const checkedItems = items
      .filter((i) => i.checked)
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
      .map(enrich);

    this.setData({ activeOrdersCount, pendingItems, checkedItems });
  },

  onNameInput(e) {
    this.setData({ newName: e.detail.value });
  },

  onAmountInput(e) {
    this.setData({ newAmount: e.detail.value });
  },

  async addManual() {
    if (!this.data.loggedIn) {
      app.goLogin();
      return;
    }
    const name = this.data.newName.trim();
    if (!name) return;
    try {
      await api.addManualGrocery(name, this.data.newAmount.trim() || '适量');
      this.setData({ newName: '', newAmount: '' });
      await app.refreshBootstrap();
      this.syncView();
      wx.showToast({ title: '已加入备忘', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '添加失败', icon: 'none' });
    }
  },

  async syncOrders() {
    if (!this.data.loggedIn) {
      app.goLogin();
      return;
    }
    try {
      const res = await api.syncGroceryFromOrders();
      await app.refreshBootstrap();
      this.syncView();
      wx.showToast({
        title: res.added > 0 ? `已合并新增 ${res.added} 项食材` : '今日菜单食材已全部在备忘里',
        icon: 'none',
      });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '同步失败', icon: 'none' });
    }
  },

  async toggleItem(e) {
    const { id, checked } = e.currentTarget.dataset;
    try {
      await api.toggleGrocery(id, !checked);
      await app.refreshBootstrap();
      this.syncView();
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '更新失败', icon: 'none' });
    }
  },

  async deleteItem(e) {
    const { id } = e.currentTarget.dataset;
    try {
      await api.deleteGrocery(id);
      await app.refreshBootstrap();
      this.syncView();
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '删除失败', icon: 'none' });
    }
  },

  async clearChecked() {
    try {
      const res = await api.clearCheckedGrocery();
      await app.refreshBootstrap();
      this.syncView();
      if (res.deleted > 0) {
        wx.showToast({ title: `已清理 ${res.deleted} 项已买食材`, icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '清理失败', icon: 'none' });
    }
  },
});
