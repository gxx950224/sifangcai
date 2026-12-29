const {
  api,
  resolveImageUrl,
  chooseAndUploadDishImage,
  DISH_CATEGORIES,
  FUN_PRICE_PRESETS,
  ILLUSTRATION_PRESETS,
  QUICK_DISH_TAGS,
  SPICE_LEVELS,
} = require('../../utils/api');

const app = getApp();

Page({
  data: {
    editingId: '',
    name: '',
    category: '荤菜',
    description: '',
    imageUrl: '/images/dish-meat.webp',
    displayImage: '/assets/images/dish-meat.jpg',
    funPrice: '❤️ 1 颗爱心',
    cookTimeMinutes: '20',
    spiceLevel: '不辣',
    tags: ['下饭'],
    tagOptions: [],
    ingredients: [{ idx: 1, name: '', amount: '' }],
    available: true,
    uploading: false,
    saving: false,
    categories: DISH_CATEGORIES,
    funPricePresets: FUN_PRICE_PRESETS,
    illustrationPresets: ILLUSTRATION_PRESETS,
    spiceLevels: SPICE_LEVELS,
  },

  nextIdx: 2,

  onLoad() {
    const dish = app.globalData.editingDish;
    if (dish) {
      wx.setNavigationBarTitle({ title: '编辑拿手菜' });
      const tags = dish.tags || [];
      const ings = (dish.ingredients && dish.ingredients.length > 0
        ? dish.ingredients
        : [{ name: '', amount: '' }]
      ).map((i, k) => ({ idx: k + 1, name: i.name || '', amount: i.amount || '' }));
      this.nextIdx = ings.length + 1;
      this.setData({
        editingId: dish.id,
        name: dish.name || '',
        category: dish.category || '荤菜',
        description: dish.description || '',
        imageUrl: dish.imageUrl || '/images/dish-meat.webp',
        displayImage: resolveImageUrl(dish.imageUrl),
        funPrice: dish.funPrice || '❤️ 1 颗爱心',
        cookTimeMinutes: String(dish.cookTimeMinutes || 20),
        spiceLevel: dish.spiceLevel || '不辣',
        tags,
        tagOptions: this.buildTagOptions(tags),
        ingredients: ings,
        available: dish.available !== false,
      });
    } else {
      wx.setNavigationBarTitle({ title: '上传一道新菜' });
      this.setData({ tagOptions: this.buildTagOptions(['下饭']) });
    }
  },

  buildTagOptions(tags) {
    return QUICK_DISH_TAGS.map((label) => ({
      label,
      selected: (tags || []).includes(label),
    }));
  },

  onNameInput(e) { this.setData({ name: e.detail.value }); },
  onFunPriceInput(e) { this.setData({ funPrice: e.detail.value }); },
  onCookTimeInput(e) { this.setData({ cookTimeMinutes: e.detail.value }); },
  onDescInput(e) { this.setData({ description: e.detail.value }); },
  onAvailableChange(e) { this.setData({ available: Boolean(e.detail.value) }); },

  pickCategory(e) { this.setData({ category: e.currentTarget.dataset.val }); },
  pickFunPrice(e) { this.setData({ funPrice: e.currentTarget.dataset.val }); },
  pickSpice(e) { this.setData({ spiceLevel: e.currentTarget.dataset.val }); },

  pickPresetImage(e) {
    const val = e.currentTarget.dataset.val;
    this.setData({ imageUrl: val, displayImage: resolveImageUrl(val) });
  },

  async pickPhoto() {
    this.setData({ uploading: true });
    try {
      const uploadedUrl = await chooseAndUploadDishImage();
      if (uploadedUrl) {
        this.setData({
          imageUrl: uploadedUrl,
          displayImage: resolveImageUrl(uploadedUrl),
        });
        wx.showToast({ title: '实拍图已上传 ✓', icon: 'success' });
      }
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '上传失败', icon: 'none' });
    } finally {
      this.setData({ uploading: false });
    }
  },

  toggleTag(e) {
    const val = e.currentTarget.dataset.val;
    let next = this.data.tags.slice();
    if (next.includes(val)) next = next.filter((t) => t !== val);
    else if (next.length < 6) next.push(val);
    this.setData({ tags: next, tagOptions: this.buildTagOptions(next) });
  },

  addIngredient() {
    if (this.data.ingredients.length >= 20) return;
    const next = [...this.data.ingredients, { idx: this.nextIdx++, name: '', amount: '' }];
    this.setData({ ingredients: next });
  },

  removeIngredient(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.ingredients.filter((_, i) => i !== idx);
    this.setData({ ingredients: next });
  },

  onIngInput(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const field = e.currentTarget.dataset.field;
    const val = e.detail.value;
    const next = this.data.ingredients.map((item, i) =>
      i === idx ? { ...item, [field]: val } : item,
    );
    this.setData({ ingredients: next });
  },

  async handleSave() {
    const name = this.data.name.trim();
    if (!name) {
      wx.showToast({ title: '请填写菜品名称', icon: 'none' });
      return;
    }

    const cleanIngredients = this.data.ingredients
      .map((i) => ({
        name: String(i.name || '').trim().slice(0, 40),
        amount: String(i.amount || '').trim().slice(0, 30) || '适量',
      }))
      .filter((i) => i.name.length > 0);

    const payload = {
      name: name.slice(0, 40),
      category: this.data.category,
      description: this.data.description.trim().slice(0, 160),
      imageUrl: this.data.imageUrl,
      funPrice: (this.data.funPrice.trim() || '❤️ 1 颗爱心').slice(0, 30),
      cookTimeMinutes: Math.max(1, Math.min(360, Number(this.data.cookTimeMinutes) || 20)),
      spiceLevel: this.data.spiceLevel,
      tags: this.data.tags.slice(0, 6),
      ingredients: cleanIngredients.slice(0, 25),
      available: this.data.available,
    };

    this.setData({ saving: true });
    try {
      if (this.data.editingId) {
        await api.updateDish(this.data.editingId, payload);
      } else {
        await api.createDish(payload);
      }
      await app.refreshBootstrap();
      wx.showToast({
        title: this.data.editingId ? '修改已保存' : '已上架新菜 🎉',
        icon: 'success',
      });
      setTimeout(() => wx.navigateBack(), 500);
    } catch (err) {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
});
