const {
  api,
  setToken,
  isPlaceholderBase,
  AVATAR_OPTIONS,
  SPICE_LEVELS,
} = require('../../utils/api');

const app = getApp();

Page({
  data: {
    mode: 'login',
    username: '',
    password: '',
    nickname: '',
    avatar: '👨‍🍳',
    spiceLevel: '微辣',
    avatarOptions: AVATAR_OPTIONS,
    spiceLevels: SPICE_LEVELS,
    submitting: false,
    errorMsg: '',
    needDomainConfig: false,
  },

  onLoad() {
    this.setData({ needDomainConfig: isPlaceholderBase() });
  },

  switchMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode, errorMsg: '' });
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value });
  },

  pickAvatar(e) {
    this.setData({ avatar: e.currentTarget.dataset.avatar });
  },

  pickSpice(e) {
    this.setData({ spiceLevel: e.currentTarget.dataset.level });
  },

  async handleSubmit() {
    const { mode, username, password, nickname, avatar, spiceLevel } = this.data;
    const cleanUser = username.trim();
    this.setData({ errorMsg: '' });

    if (cleanUser.length < 2) {
      this.setData({ errorMsg: '请输入至少 2 位自定义账号（字母、数字或中文都可以）' });
      return;
    }
    if (password.length < 6) {
      this.setData({ errorMsg: '密码至少需要 6 位哦' });
      return;
    }

    this.setData({ submitting: true });
    try {
      const res =
        mode === 'login'
          ? await api.login({ username: cleanUser, password })
          : await api.register({
              username: cleanUser,
              password,
              nickname: nickname.trim() || cleanUser,
              avatar,
              spiceLevel,
            });
      if (res.token) setToken(res.token);
      app.globalData.member = res.member;
      await app.refreshBootstrap();
      wx.switchTab({ url: '/pages/menu/menu' });
    } catch (err) {
      this.setData({ errorMsg: (err && err.message) || '登录失败，请稍后重试' });
    } finally {
      this.setData({ submitting: false });
    }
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
});
