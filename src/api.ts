import type {
  Dish,
  DishCategory,
  GroceryItem,
  Ingredient,
  KitchenSettings,
  MealPeriod,
  MemberProfile,
  Order,
  OrderStatus,
  Review,
  SpiceLevel,
} from './types';

export interface BootstrapData {
  settings: KitchenSettings | null;
  members: MemberProfile[];
  dishes: Dish[];
  orders: Order[];
  groceryItems: GroceryItem[];
  reviews: Review[];
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error?: string }).error)
        : `请求失败 (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  me: () => request<{ member: MemberProfile | null }>('/api/auth/me'),

  register: (payload: {
    username: string;
    password: string;
    nickname: string;
    avatar: string;
    spiceLevel: SpiceLevel;
  }) =>
    request<{ member: MemberProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { username: string; password: string }) =>
    request<{ member: MemberProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  bootstrap: () => request<BootstrapData>('/api/bootstrap'),

  uploadDishImage: (dataUrl: string) =>
    request<{ imageUrl: string }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }),

  updateSettings: (payload: { kitchenName: string; announcement: string }) =>
    request<{ settings: KitchenSettings }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateMyProfile: (payload: {
    nickname: string;
    avatar: string;
    spiceLevel: SpiceLevel;
    dislikes: string[];
    allergies: string;
    favoriteNote: string;
  }) =>
    request<{ member: MemberProfile }>('/api/members/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateMemberRole: (uid: string, role: 'chef' | 'family') =>
    request<{ ok: boolean }>(`/api/members/${encodeURIComponent(uid)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  resetMemberPassword: (uid: string, newPassword: string) =>
    request<{ ok: boolean }>(
      `/api/members/${encodeURIComponent(uid)}/reset-password`,
      {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      },
    ),

  createDish: (payload: {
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
  }) =>
    request<{ dish: Dish }>('/api/dishes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  seedDemoDishes: () =>
    request<{ ok: boolean }>('/api/dishes/seed-demo', { method: 'POST' }),

  updateDish: (
    id: string,
    payload: Partial<{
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
    }>,
  ) =>
    request<{ dish: Dish }>(`/api/dishes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteDish: (id: string) =>
    request<{ ok: boolean }>(`/api/dishes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createOrder: (payload: {
    items: Array<{ dishId: string; quantity: number }>;
    mealPeriod: MealPeriod;
    mealDate: string;
    note: string;
    syncGrocery: boolean;
  }) =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  addManualGrocery: (name: string, amount: string) =>
    request<{ item: GroceryItem }>('/api/grocery', {
      method: 'POST',
      body: JSON.stringify({ name, amount }),
    }),

  syncGroceryFromOrders: () =>
    request<{ added: number }>('/api/grocery/sync-orders', { method: 'POST' }),

  toggleGrocery: (id: string, checked: boolean) =>
    request<{ item: GroceryItem }>(`/api/grocery/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ checked }),
    }),

  deleteGrocery: (id: string) =>
    request<{ ok: boolean }>(`/api/grocery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  clearCheckedGrocery: () =>
    request<{ deleted: number }>('/api/grocery/clear-checked', {
      method: 'POST',
    }),

  createReview: (payload: {
    orderId: string;
    flowers: number;
    likedDishIds: string[];
    likedDishNames: string[];
    praise: string;
  }) =>
    request<{ review: Review }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export async function compressImageToDataUrl(
  file: File,
  maxSize = 640,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('无法解析所选图片'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('浏览器不支持图片压缩'));
          return;
        }
        ctx.fillStyle = '#FFF8EE';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/webp', 0.78);
        if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 320000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.76);
        }
        if (dataUrl.length > 350000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
