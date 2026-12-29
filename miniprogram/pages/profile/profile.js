const {
  api,
  resolveImageUrl,
  AVATAR_OPTIONS,
  SPICE_LEVELS,
  QUICK_DISLIKES,
} = require('../../utils/api');

const app = getApp();

Page({
  data: {
    loggedIn: false,
    member: {},
    isChef: false,
    dishes: [],
    familyList: [],
    kitchenName: '小罗私房菜',
    announcement: '',
    savingSettings: false,
    nickname: '',
    avatar: '🍽️',
    spiceLevel: '微辣',
    dislikes: [],
    dislikeOptions: [],
    customDislike: '',
    allergies: '',
    favoriteNote: '',
    savingProfile: false,
    avatarOptions: AVATAR_OPTIONS,
    spiceLevels: SPICE_LEVELS,
  },

  async onShow() {
    await this.loadProfile();
  },

  goLogin() {
    app.goLogin();
  },

  openPrivacy() {
    if (typeof wx.openPrivacyContract === 'function') {
      wx.openPrivacyContract({
        fail: () => wx.showToast({ title: '请在微信最新版中查看隐私指引', icon: 'none' }),
      });
    } else {
      wx.showToast({ title: '本小程序仅用于家庭内部菜谱备忘', icon: 'none' });
    }
  },

  async loadProfile() {
    const loggedIn = await app.tryRestoreSession();
    this.setData({ loggedIn });
    if (!loggedIn) {
      this.setData({ member: {}, isChef: false, dishes: [], familyList: [] });
      return;
    }
    this.syncView(true);
  },

  async onPullDownRefresh() {
    try {
      await this.loadProfile();
    } finally {
      wx.stopPullDownRefresh();
    }
  },

  buildDislikeOptions(dislikes) {
    const all = QUICK_DISLIKES.slice();
    (dislikes || []).forEach((d) => {
      if (!all.includes(d)) all.push(d);
    });
    return all.map((label) => ({
      label,
      selected: (dislikes || []).includes(label),
    }));
  },

  syncView(resetForm) {
    const g = app.globalData;
    const member = g.member || {};
    const settings = g.settings || {};
    const dishes = (g.dishes || []).map((d) => ({
      ...d,
      displayImage: resolveImageUrl(d.imageUrl),
    }));
    const familyList = (g.members || []).map((m) => {
      const isFounding = settings.headChefUid === m.uid;
      return {
        ...m,
        isMe: m.uid === member.uid,
        isFounding,
        roleText: isFounding ? '👑 创始主厨' : m.role === 'chef' ? '👨‍🍳 家庭大厨' : '🍽️ 家庭成员',
      };
    });

    const patch = {
      member,
      isChef: member.role === 'chef',
      dishes,
      familyList,
    };

    if (resetForm) {
      const dislikes = member.dislikes || [];
      patch.kitchenName = settings.kitchenName || '小罗私房菜';
      patch.announcement = settings.announcement || '';
      patch.nickname = member.nickname || '';
      patch.avatar = member.avatar || '🍽️';
      patch.spiceLevel = member.spiceLevel || '微辣';
      patch.dislikes = dislikes;
      patch.dislikeOptions = this.buildDislikeOptions(dislikes);
      patch.allergies = member.allergies || '';
      patch.favoriteNote = member.favoriteNote || '';
    }

    this.setData(patch);
  },

  onKitchenNameInput(e) { this.setData({ kitchenName: e.detail.value }); },
  onAnnouncementInput(e) { this.setData({ announcement: e.detail.value }); },
  onNicknameInput(e) { this.setData({ nickname: e.detail.value }); },
  onCustomDislikeInput(e) { this.setData({ customDislike: e.detail.value }); },
  onAllergiesInput(e) { this.setData({ allergies: e.detail.value }); },
  onFavoriteNoteInput(e) { this.setData({ favoriteNote: e.detail.value }); },

  pickAvatar(e) { this.setData({ avatar: e.currentTarget.dataset.av }); },
  pickSpice(e) { this.setData({ spiceLevel: e.currentTarget.dataset.lvl }); },

  toggleDislike(e) {
    const val = e.currentTarget.dataset.val;
    let next = this.data.dislikes.slice();
    if (next.includes(val)) next = next.filter((d) => d !== val);
    else if (next.length < 15) next.push(val);
    this.setData({ dislikes: next, dislikeOptions: this.buildDislikeOptions(next) });
  },

  addCustomDislike() {
    const val = this.data.customDislike.trim().slice(0, 16);
    if (!val || this.data.dislikes.includes(val) || this.data.dislikes.length >= 15) return;
    const next = [...this.data.dislikes, val];
    this.setData({
      dislikes: next,
      dislikeOptions: this.buildDislikeOptions(next),
      customDislike: '',
    });
  },

  async saveSettings() {
    this.setData({ savingSettings: true });
    try {
      await api.updateSettings({
        kitchenName: this.data.kitchenName.trim() || '小罗私房菜',
        announcement: this.data.announcement.trim(),
      });
      await app.refreshBootstrap();
      this.syncView(false);
      wx.showToast({ title: '厨房设置已更新 ✨', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    } finally {
      this.setData({ savingSettings: false });
    }
  },

  async saveProfile() {
    this.setData({ savingProfile: true });
    try {
      const res = await api.updateMyProfile({
        nickname: this.data.nickname.trim() || this.data.member.username,
        avatar: this.data.avatar,
        spiceLevel: this.data.spiceLevel,
        dislikes: this.data.dislikes,
        allergies: this.data.allergies.trim(),
        favoriteNote: this.data.favoriteNote.trim(),
      });
      app.globalData.member = res.member;
      await app.refreshBootstrap();
      this.syncView(true);
      wx.showToast({ title: '口味档案已保存 😋', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    } finally {
      this.setData({ savingProfile: false });
    }
  },

  goAddDish() {
    app.globalData.editingDish = null;
    wx.navigateTo({ url: '/pages/dish-editor/dish-editor' });
  },

  goEditDish(e) {
    const id = e.currentTarget.dataset.id;
    const dish = (app.globalData.dishes || []).find((d) => d.id === id);
    if (!dish) return;
    app.globalData.editingDish = dish;
    wx.navigateTo({ url: '/pages/dish-editor/dish-editor' });
  },

  async toggleDishAvailable(e) {
    const id = e.currentTarget.dataset.id;
    const dish = (app.globalData.dishes || []).find((d) => d.id === id);
    if (!dish) return;
    try {
      await api.updateDish(dish.id, { available: !dish.available });
      await app.refreshBootstrap();
      this.syncView(false);
      wx.showToast({ title: dish.available ? '已标记今日暂歇' : '已恢复今日可做', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '更新失败', icon: 'none' });
    }
  },

  deleteDish(e) {
    const id = e.currentTarget.dataset.id;
    const dish = (app.globalData.dishes || []).find((d) => d.id === id);
    if (!dish) return;
    wx.showModal({
      title: '删除菜品',
      content: `确定要从菜谱里删除「${dish.name}」吗？`,
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await api.deleteDish(dish.id);
          await app.refreshBootstrap();
          this.syncView(false);
          wx.showToast({ title: '已删除', icon: 'none' });
        } catch (err) {
          wx.showToast({ title: (err && err.message) || '删除失败', icon: 'none' });
        }
      },
    });
  },

  async toggleMemberChef(e) {
    const { uid, role } = e.currentTarget.dataset;
    const nextRole = role === 'chef' ? 'family' : 'chef';
    try {
      await api.updateMemberRole(uid, nextRole);
      await app.refreshBootstrap();
      this.syncView(false);
      wx.showToast({
        title: nextRole === 'chef' ? '已设为大厨 👨‍🍳' : '已调整为家庭成员',
        icon: 'none',
      });
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
    }
  },

  resetMemberPassword(e) {
    const { uid, name } = e.currentTarget.dataset;
    wx.showModal({
      title: `重置「${name}」的密码`,
      editable: true,
      placeholderText: '请输入 6 位以上新密码',
      success: async (res) => {
        if (!res.confirm) return;
        const pwd = String(res.content || '').trim();
        if (pwd.length < 6) {
          wx.showToast({ title: '新密码至少 6 位哦', icon: 'none' });
          return;
        }
        try {
          await api.resetMemberPassword(uid, pwd);
          wx.showToast({ title: '密码已重置 🔑', icon: 'success' });
        } catch (err) {
          wx.showToast({ title: (err && err.message) || '重置失败', icon: 'none' });
        }
      },
    });
  },

  async handleSignOut() {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    app.resetState();
    this.setData({
      loggedIn: false,
      member: {},
      isChef: false,
      dishes: [],
      familyList: [],
    });
    wx.showToast({ title: '已退出家人账号', icon: 'none' });
  },
});
