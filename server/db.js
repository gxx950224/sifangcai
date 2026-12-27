import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'xiaoluo.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS kitchen_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    kitchen_name TEXT NOT NULL,
    announcement TEXT NOT NULL,
    head_chef_uid TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS members (
    uid TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    nickname TEXT NOT NULL,
    avatar TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('chef', 'family')),
    spice_level TEXT NOT NULL CHECK (spice_level IN ('不辣', '微辣', '中辣', '重辣')),
    dislikes_json TEXT NOT NULL DEFAULT '[]',
    allergies TEXT NOT NULL DEFAULT '',
    favorite_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (uid) REFERENCES members(uid) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS dishes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL,
    fun_price TEXT NOT NULL,
    cook_time_minutes INTEGER NOT NULL,
    spice_level TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    ingredients_json TEXT NOT NULL DEFAULT '[]',
    available INTEGER NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    ordered_by_uid TEXT NOT NULL,
    ordered_by_name TEXT NOT NULL,
    ordered_by_avatar TEXT NOT NULL,
    meal_period TEXT NOT NULL,
    meal_date TEXT NOT NULL,
    items_json TEXT NOT NULL,
    fun_price_summary TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    taste_snapshot_json TEXT NOT NULL,
    status TEXT NOT NULL,
    reviewed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS grocery_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    amount TEXT NOT NULL,
    source TEXT NOT NULL,
    dish_names_json TEXT NOT NULL DEFAULT '[]',
    checked INTEGER NOT NULL DEFAULT 0,
    meal_date TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL UNIQUE,
    reviewer_uid TEXT NOT NULL,
    reviewer_name TEXT NOT NULL,
    reviewer_avatar TEXT NOT NULL,
    flowers INTEGER NOT NULL,
    liked_dish_ids_json TEXT NOT NULL DEFAULT '[]',
    liked_dish_names_json TEXT NOT NULL DEFAULT '[]',
    praise TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_uid ON sessions(uid);
  CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_grocery_created_at ON grocery_items(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);
`);

export function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function mapSettings(row) {
  if (!row) return null;
  return {
    kitchenName: row.kitchen_name,
    announcement: row.announcement,
    headChefUid: row.head_chef_uid,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMember(row) {
  if (!row) return null;
  return {
    uid: row.uid,
    username: row.username,
    nickname: row.nickname,
    avatar: row.avatar,
    role: row.role,
    spiceLevel: row.spice_level,
    dislikes: safeJsonParse(row.dislikes_json, []),
    allergies: row.allergies,
    favoriteNote: row.favorite_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDish(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    imageUrl: row.image_url,
    funPrice: row.fun_price,
    cookTimeMinutes: row.cook_time_minutes,
    spiceLevel: row.spice_level,
    tags: safeJsonParse(row.tags_json, []),
    ingredients: safeJsonParse(row.ingredients_json, []),
    available: Boolean(row.available),
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOrder(row) {
  return {
    id: row.id,
    orderedByUid: row.ordered_by_uid,
    orderedByName: row.ordered_by_name,
    orderedByAvatar: row.ordered_by_avatar,
    mealPeriod: row.meal_period,
    mealDate: row.meal_date,
    items: safeJsonParse(row.items_json, []),
    funPriceSummary: row.fun_price_summary,
    note: row.note,
    memberTasteSnapshot: safeJsonParse(row.taste_snapshot_json, {
      spiceLevel: '微辣',
      dislikes: [],
      allergies: '',
    }),
    status: row.status,
    reviewed: Boolean(row.reviewed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapGroceryItem(row) {
  return {
    id: row.id,
    name: row.name,
    amount: row.amount,
    source: row.source,
    dishNames: safeJsonParse(row.dish_names_json, []),
    checked: Boolean(row.checked),
    mealDate: row.meal_date,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapReview(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    reviewerUid: row.reviewer_uid,
    reviewerName: row.reviewer_name,
    reviewerAvatar: row.reviewer_avatar,
    flowers: row.flowers,
    likedDishIds: safeJsonParse(row.liked_dish_ids_json, []),
    likedDishNames: safeJsonParse(row.liked_dish_names_json, []),
    praise: row.praise,
    createdAt: row.created_at,
  };
}
