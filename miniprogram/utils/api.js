const { API_BASE } = require('../config');

const TOKEN_KEY = 'xiaoluo_token';

function getBaseUrl() {
  return String(API_BASE || '').replace(/\/+$/, '');
}

function isPlaceholderBase() {
  return !getBaseUrl() || getBaseUrl().includes('yourdomain.com');
}

function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function setToken(token) {
  if (token) wx.setStorageSync(TOKEN_KEY, token);
}

function clearToken() {
  wx.removeStorageSync(TOKEN_KEY);
}

/**
 * Resolves dish image URLs cleanly:
 * - Static hand-drawn presets (/images/*.webp) map to local instant /assets/images/*.jpg
 * - Server-uploaded dish photos (/uploads/...) resolve to `${API_BASE}/uploads/...`
 */
function resolveImageUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '/assets/images/dish-meat.jpg';
  if (url.startsWith('/assets/')) return url;
  if (url.startsWith('/images/')) {
    return url.replace(/^\/images\//, '/assets/images/').replace(/\.webp$/, '.jpg');
  }
  if (url.startsWith('/uploads/')) {
    return `${getBaseUrl()}${url}`;
  }
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:image/')) {
    return url;
  }
  return '/assets/images/dish-meat.jpg';
}

function request(path, method = 'GET', data) {
  return new Promise((resolve, reject) => {
    if (isPlaceholderBase()) {
      const err = new Error('请先在 miniprogram/config.js 中填入你的阿里云 HTTPS 域名');
      err.statusCode = 0;
      reject(err);
      return;
    }

    const token = getToken();
    const header = { 'Content-Type': 'application/json' };
    if (token) header.Authorization = `Bearer ${token}`;

    wx.request({
      url: `${getBaseUrl()}${path}`,
      method,
      data,
      header,
      timeout: 15000,
      success(res) {
        const body = res.data || {};
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(body);
        } else {
          const err = new Error(
            (typeof body === 'object' && body.error) || `请求失败 (${res.statusCode})`,
          );
          err.statusCode = res.statusCode;
          reject(err);
        }
      },
      fail(e) {
        const err = new Error(
          e && e.errMsg && e.errMsg.includes('domain')
            ? '请检查小程序后台「request 合法域名」配置，或在开发者工具开启不校验域名'
            : '网络连接失败，请检查阿里云服务是否正常运行',
        );
        err.statusCode = 0;
        reject(err);
      },
    });
  });
}

function ensurePrivacyAuthorized() {
  return new Promise((resolve, reject) => {
    if (typeof wx.getPrivacySetting !== 'function') {
      resolve(true);
      return;
    }
    wx.getPrivacySetting({
      success(res) {
        if (!res.needAuthorization) {
          resolve(true);
          return;
        }
        if (typeof wx.requirePrivacyAuthorize === 'function') {
          wx.requirePrivacyAuthorize({
            success: () => resolve(true),
            fail: () => reject(new Error('请先同意小程序隐私保护指引后再上传照片')),
          });
        } else {
          resolve(true);
        }
      },
      fail: () => resolve(true),
    });
  });
}

function chooseAndUploadDishImage() {
  return ensurePrivacyAuthorized().then(
    () =>
      new Promise((resolve, reject) => {
        wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          sizeType: ['compressed'],
          success(pickRes) {
            const tempPath =
              pickRes.tempFiles &&
              pickRes.tempFiles[0] &&
              pickRes.tempFiles[0].tempFilePath;
            if (!tempPath) {
              reject(new Error('未选择图片'));
              return;
            }
            wx.compressImage({
              src: tempPath,
              quality: 65,
              compressedWidth: 640,
              success(compRes) {
                uploadLocalFileAsBase64(compRes.tempFilePath || tempPath, resolve, reject);
              },
              fail() {
                uploadLocalFileAsBase64(tempPath, resolve, reject);
              },
            });
          },
          fail(err) {
            if (err && err.errMsg && err.errMsg.includes('cancel')) {
              resolve(null);
            } else {
              reject(new Error('选择图片失败，请在小程序隐私指引中允许相册权限'));
            }
          },
        });
      }),
  );
}

function uploadLocalFileAsBase64(filePath, resolve, reject) {
  const fs = wx.getFileSystemManager();
  fs.readFile({
    filePath,
    encoding: 'base64',
    success(readRes) {
      const lower = String(filePath).toLowerCase();
      const mime = lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg';
      const dataUrl = `data:${mime};base64,${readRes.data}`;
      request('/api/upload', 'POST', { dataUrl })
        .then((res) => resolve(res.imageUrl))
        .catch(reject);
    },
    fail() {
      reject(new Error('读取图片失败'));
    },
  });
}

const api = {
  me: () => request('/api/auth/me', 'GET'),
  register: (payload) => request('/api/auth/register', 'POST', payload),
  login: (payload) => request('/api/auth/login', 'POST', payload),
  logout: () => request('/api/auth/logout', 'POST'),
  bootstrap: () => request('/api/bootstrap', 'GET'),
  updateSettings: (payload) => request('/api/settings', 'PATCH', payload),
  updateMyProfile: (payload) => request('/api/members/me', 'PATCH', payload),
  updateMemberRole: (uid, role) =>
    request(`/api/members/${encodeURIComponent(uid)}/role`, 'PATCH', { role }),
  resetMemberPassword: (uid, newPassword) =>
    request(`/api/members/${encodeURIComponent(uid)}/reset-password`, 'POST', { newPassword }),
  createDish: (payload) => request('/api/dishes', 'POST', payload),
  seedDemoDishes: () => request('/api/dishes/seed-demo', 'POST'),
  updateDish: (id, payload) =>
    request(`/api/dishes/${encodeURIComponent(id)}`, 'PATCH', payload),
  deleteDish: (id) => request(`/api/dishes/${encodeURIComponent(id)}`, 'DELETE'),
  createOrder: (payload) => request('/api/orders', 'POST', payload),
  updateOrderStatus: (id, status) =>
    request(`/api/orders/${encodeURIComponent(id)}/status`, 'PATCH', { status }),
  addManualGrocery: (name, amount) =>
    request('/api/grocery', 'POST', { name, amount }),
  syncGroceryFromOrders: () => request('/api/grocery/sync-orders', 'POST'),
  toggleGrocery: (id, checked) =>
    request(`/api/grocery/${encodeURIComponent(id)}`, 'PATCH', { checked }),
  deleteGrocery: (id) =>
    request(`/api/grocery/${encodeURIComponent(id)}`, 'DELETE'),
  clearCheckedGrocery: () => request('/api/grocery/clear-checked', 'POST'),
  createReview: (payload) => request('/api/reviews', 'POST', payload),
};

const DISH_CATEGORIES = ['拿手硬菜', '荤菜', '素菜', '汤羹', '主食', '甜品饮品'];
const CATEGORY_ICONS = {
  全部: '📖',
  拿手硬菜: '🥘',
  荤菜: '🍖',
  素菜: '🥬',
  汤羹: '🍲',
  主食: '🍜',
  甜品饮品: '🍡',
};
const SPICE_LEVELS = ['不辣', '微辣', '中辣', '重辣'];
const MEAL_PERIODS = ['午餐', '晚餐', '早餐', '夜宵'];
const AVATAR_OPTIONS = ['👨‍🍳', '👩‍🍳', '👩', '👨', '👧', '👦', '👵', '👴', '🐱', '🐶', '🐰', '🐼'];
const FUN_PRICE_PRESETS = [
  '❤️ 1 颗爱心',
  '💬 夸大厨一句',
  '🧹 负责洗碗',
  '💆 捏肩 5 分钟',
  '🧋 请喝一杯奶茶',
  '😘 亲亲大厨一下',
  '🗑️ 负责倒垃圾',
  '🍉 餐后切水果',
];
const QUICK_DISLIKES = ['香菜', '葱花', '生姜', '大蒜', '洋葱', '肥肉', '动物内脏', '青椒', '少盐', '少油', '少糖', '不要味精'];
const QUICK_DISH_TAGS = ['招牌', '下饭', '快手', '孩子爱吃', '清淡养胃', '解馋', '宴客硬菜', '暖胃'];
const QUICK_PRAISES = [
  '色香味俱全，比馆子还好吃！',
  '辛苦罗大厨掌勺，光盘行动！',
  '太香了，明天还想点这道！',
  '家里有大厨就是幸福，给你比心 ❤️',
  '火候刚刚好，太合我口味啦！',
];
const QUICK_ORDER_NOTES = ['少盐少油', '多加点汤汁', '米饭多煮点', '晚半小时开饭', '稍微嫩一点'];
const ILLUSTRATION_PRESETS = [
  { label: '红烧肉 / 荤菜', value: '/images/dish-meat.webp', preview: '/assets/images/dish-meat.jpg' },
  { label: '家常时蔬 / 素菜', value: '/images/dish-veggie.webp', preview: '/assets/images/dish-veggie.jpg' },
  { label: '砂锅靓汤 / 汤羹', value: '/images/dish-soup.webp', preview: '/assets/images/dish-soup.jpg' },
  { label: '手工面点 / 主食', value: '/images/dish-staple.webp', preview: '/assets/images/dish-staple.jpg' },
  { label: '桂花圆子 / 甜饮', value: '/images/dish-sweet.webp', preview: '/assets/images/dish-sweet.jpg' },
];
const ORDER_STATUS_META = {
  pending: { label: '待确认', color: '#B86814', bg: '#FEF0DC', step: 1 },
  prepping: { label: '备菜中', color: '#2D6EA3', bg: '#E5F2FC', step: 2 },
  cooking: { label: '火热炒制中', color: '#C84A27', bg: '#FDE9E2', step: 3 },
  ready: { label: '开饭啦！', color: '#2E7437', bg: '#E4F5E6', step: 4 },
  completed: { label: '已光盘', color: '#6B5748', bg: '#F1E8DC', step: 4 },
  cancelled: { label: '已取消', color: '#8C7B70', bg: '#EFEAE5', step: 0 },
};

function formatTodayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function suggestMealPeriod() {
  const h = new Date().getHours();
  if (h < 10) return '早餐';
  if (h < 14) return '午餐';
  if (h < 21) return '晚餐';
  return '夜宵';
}

function formatClock(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatShortDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

function aggregateFunPrices(items) {
  const counts = {};
  const keys = [];
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const key = (it.funPrice && String(it.funPrice).trim()) || '❤️ 1 颗爱心';
    if (!counts[key]) {
      counts[key] = 0;
      keys.push(key);
    }
    counts[key] += it.quantity || 1;
  }
  return keys
    .map((k) => (counts[k] > 1 ? `${k} ×${counts[k]}` : k))
    .join(' + ');
}

const PREVIEW_SAMPLE_DISHES = [
  {
    id: 'preview-1',
    name: '秘制慢炖红烧肉',
    category: '拿手硬菜',
    description: '冰糖炒出琥珀焦糖色，小火慢焖一小时，肥而不腻入口即化。',
    imageUrl: '/images/dish-meat.webp',
    funPrice: '🧹 负责洗碗',
    cookTimeMinutes: 60,
    spiceLevel: '不辣',
    tags: ['招牌', '下饭'],
    ingredients: [
      { name: '带皮五花肉', amount: '500g' },
      { name: '冰糖', amount: '30g' },
      { name: '小葱', amount: '1把' },
    ],
    available: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'preview-2',
    name: '家常番茄炒蛋',
    category: '素菜',
    description: '沙瓤西红柿炒出浓郁茄汁，裹满嫩滑炒蛋，拌米饭绝配。',
    imageUrl: '/images/dish-veggie.webp',
    funPrice: '❤️ 1 颗爱心',
    cookTimeMinutes: 12,
    spiceLevel: '不辣',
    tags: ['快手', '孩子爱吃'],
    ingredients: [
      { name: '西红柿', amount: '3个' },
      { name: '鸡蛋', amount: '4个' },
    ],
    available: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'preview-3',
    name: '甜玉米胡萝卜排骨汤',
    category: '汤羹',
    description: '砂锅慢煲，清甜不油腻，喝上一碗浑身暖呼呼。',
    imageUrl: '/images/dish-soup.webp',
    funPrice: '💆 捏肩 5 分钟',
    cookTimeMinutes: 50,
    spiceLevel: '不辣',
    tags: ['清淡养胃', '暖胃'],
    ingredients: [
      { name: '猪肋排', amount: '400g' },
      { name: '甜玉米', amount: '1根' },
      { name: '胡萝卜', amount: '1根' },
    ],
    available: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'preview-4',
    name: '桂花酒酿小圆子',
    category: '甜品饮品',
    description: '糯叽叽小圆子配甜酒酿与干桂花，饭后暖心小甜品。',
    imageUrl: '/images/dish-sweet.webp',
    funPrice: '💬 夸大厨一句',
    cookTimeMinutes: 15,
    spiceLevel: '不辣',
    tags: ['暖胃', '解馋'],
    ingredients: [
      { name: '糯米小圆子', amount: '150g' },
      { name: '甜酒酿', amount: '3勺' },
    ],
    available: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

module.exports = {
  api,
  getToken,
  setToken,
  clearToken,
  isPlaceholderBase,
  resolveImageUrl,
  chooseAndUploadDishImage,
  PREVIEW_SAMPLE_DISHES,
  DISH_CATEGORIES,
  CATEGORY_ICONS,
  SPICE_LEVELS,
  MEAL_PERIODS,
  AVATAR_OPTIONS,
  FUN_PRICE_PRESETS,
  QUICK_DISLIKES,
  QUICK_DISH_TAGS,
  QUICK_PRAISES,
  QUICK_ORDER_NOTES,
  ILLUSTRATION_PRESETS,
  ORDER_STATUS_META,
  formatTodayDate,
  suggestMealPeriod,
  formatClock,
  formatShortDate,
  aggregateFunPrices,
};
