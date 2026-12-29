import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  db,
  UPLOADS_DIR,
  mapDish,
  mapGroceryItem,
  mapMember,
  mapOrder,
  mapReview,
  mapSettings,
} from './server/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';
const SESSION_COOKIE = 'xiaoluo_sid';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const VALID_CATEGORIES = new Set(['拿手硬菜', '荤菜', '素菜', '汤羹', '主食', '甜品饮品']);
const VALID_SPICES = new Set(['不辣', '微辣', '中辣', '重辣']);
const VALID_MEAL_PERIODS = new Set(['早餐', '午餐', '晚餐', '夜宵']);

const DEMO_DISHES = [
  {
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
      { name: '生姜', amount: '1块' },
      { name: '八角香叶', amount: '少许' },
    ],
  },
  {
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
      { name: '小葱', amount: '2根' },
    ],
  },
  {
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
      { name: '枸杞', amount: '1小把' },
    ],
  },
  {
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
      { name: '干桂花', amount: '少许' },
    ],
  },
];

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// --- Password & session crypto helpers ---
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

function setSessionCookie(req, res, token) {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
  const flags = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
}

function createSession(uid) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  db.prepare(
    'INSERT INTO sessions (token_hash, uid, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(sha256(token), uid, expiresAt, now.toISOString());
  return token;
}

function extractSessionToken(req) {
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req);
  return cookies[SESSION_COOKIE] || '';
}

function getAuthenticatedMember(req) {
  const token = extractSessionToken(req);
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT m.*, s.expires_at FROM sessions s
       JOIN members m ON m.uid = s.uid
       WHERE s.token_hash = ?`,
    )
    .get(sha256(token));
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
    return null;
  }
  return mapMember(row);
}

function requireAuth(req, res, next) {
  const member = getAuthenticatedMember(req);
  if (!member) {
    res.status(401).json({ error: '请先登录后再操作' });
    return;
  }
  req.member = member;
  next();
}

function requireChef(req, res, next) {
  if (!req.member || req.member.role !== 'chef') {
    res.status(403).json({ error: '仅大厨可以执行此操作' });
    return;
  }
  next();
}

// --- Server-Sent Events (SSE) realtime broadcast ---
const sseClients = new Set();

function broadcastSync(scope = 'all') {
  const payload = `data: ${JSON.stringify({ type: 'sync', scope, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': ping\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 25000).unref();

// --- Shared helpers ---
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function sanitizeImageUrl(raw) {
  const s = String(raw || '').trim();
  if (/^\/(images|uploads)\/[A-Za-z0-9._-]+$/.test(s)) return s;
  if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 350000) {
    return s;
  }
  return '/images/dish-meat.webp';
}

function aggregateFunPrices(items) {
  const counts = new Map();
  for (const item of items) {
    const key = String(item.funPrice || '❤️ 1 颗爱心').trim() || '❤️ 1 颗爱心';
    counts.set(key, (counts.get(key) || 0) + Number(item.quantity || 1));
  }
  return Array.from(counts.entries())
    .map(([label, qty]) => (qty > 1 ? `${label} ×${qty}` : label))
    .join(' + ')
    .slice(0, 240);
}

function mergeIngredientsToGrocery(entries, actorUid) {
  const now = new Date().toISOString();
  const existingRows = db
    .prepare('SELECT * FROM grocery_items WHERE checked = 0')
    .all()
    .map(mapGroceryItem);
  const existingByName = new Map();
  for (const item of existingRows) {
    existingByName.set(item.name.trim().toLowerCase(), item);
  }

  let createdCount = 0;
  db.exec('BEGIN');
  try {
    for (const entry of entries) {
      const ingredients = Array.isArray(entry.ingredients) ? entry.ingredients : [];
      for (const ing of ingredients) {
        const cleanName = String(ing?.name || '').trim().slice(0, 50);
        if (!cleanName) continue;
        const cleanAmt = String(ing?.amount || '').trim().slice(0, 30) || '适量';
        const key = cleanName.toLowerCase();
        const existing = existingByName.get(key);

        if (existing) {
          const nextDishes = Array.from(
            new Set([...existing.dishNames, entry.dishName]),
          ).slice(0, 20);
          const amtParts = existing.amount
            ? existing.amount.split(' + ').map((x) => x.trim())
            : [];
          if (!amtParts.includes(cleanAmt)) amtParts.push(cleanAmt);
          const nextAmount = amtParts.join(' + ').slice(0, 60);
          db.prepare(
            'UPDATE grocery_items SET dish_names_json = ?, amount = ?, updated_at = ? WHERE id = ?',
          ).run(JSON.stringify(nextDishes), nextAmount, now, existing.id);
          existing.dishNames = nextDishes;
          existing.amount = nextAmount;
        } else {
          const id = crypto.randomUUID();
          const dishNames = [entry.dishName];
          db.prepare(
            `INSERT INTO grocery_items
             (id, name, amount, source, dish_names_json, checked, meal_date, created_by, created_at, updated_at)
             VALUES (?, ?, ?, 'order', ?, 0, ?, ?, ?, ?)`,
          ).run(
            id,
            cleanName,
            cleanAmt,
            JSON.stringify(dishNames),
            entry.mealDate || todayStr(),
            actorUid,
            now,
            now,
          );
          existingByName.set(key, {
            id,
            name: cleanName,
            amount: cleanAmt,
            source: 'order',
            dishNames,
            checked: false,
            mealDate: entry.mealDate || todayStr(),
            createdBy: actorUid,
            createdAt: now,
            updatedAt: now,
          });
          createdCount += 1;
        }
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return createdCount;
}

// --- API Routes ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'xiaoluo-kitchen-selfhosted' });
});

app.post('/api/auth/register', (req, res) => {
  const rawUsername = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const nickname = String(req.body?.nickname || '').trim().slice(0, 30);
  const avatar = String(req.body?.avatar || '👨‍🍳').trim().slice(0, 16) || '👨‍🍳';
  const spiceLevel = VALID_SPICES.has(req.body?.spiceLevel)
    ? req.body.spiceLevel
    : '微辣';

  if (!/^[a-z0-9._\u4e00-\u9fa5-]{2,32}$/i.test(rawUsername)) {
    res.status(400).json({ error: '账号支持 2-32 位字母、数字、中文或下划线' });
    return;
  }
  if (password.length < 6 || password.length > 72) {
    res.status(400).json({ error: '密码长度需在 6-72 位之间' });
    return;
  }

  const existing = db
    .prepare('SELECT uid FROM members WHERE username = ?')
    .get(rawUsername);
  if (existing) {
    res.status(409).json({ error: '这个账号已经被家人注册过啦，请直接登录或换一个账号名' });
    return;
  }

  const uid = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);
  const finalNick = nickname || rawUsername;

  let role = 'family';
  db.exec('BEGIN IMMEDIATE');
  try {
    const settingsRow = db
      .prepare('SELECT head_chef_uid FROM kitchen_settings WHERE id = 1')
      .get();
    if (!settingsRow) {
      db.prepare(
        `INSERT INTO kitchen_settings (id, kitchen_name, announcement, head_chef_uid, created_at, updated_at)
         VALUES (1, ?, ?, ?, ?, ?)`,
      ).run(
        '小罗私房菜',
        '今天想吃点什么？点好单罗大厨马上系围裙开火～',
        uid,
        now,
        now,
      );
      role = 'chef';
    }

    db.prepare(
      `INSERT INTO members
       (uid, username, password_hash, nickname, avatar, role, spice_level, dislikes_json, allergies, favorite_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]', '', '', ?, ?)`,
    ).run(uid, rawUsername, passwordHash, finalNick, avatar, role, spiceLevel, now, now);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    if (String(err?.message || '').includes('UNIQUE')) {
      res.status(409).json({ error: '这个账号已经被注册啦' });
      return;
    }
    throw err;
  }

  const token = createSession(uid);
  setSessionCookie(req, res, token);
  const member = mapMember(db.prepare('SELECT * FROM members WHERE uid = ?').get(uid));
  broadcastSync('members');
  res.status(201).json({ member, token });
});

app.post('/api/auth/login', (req, res) => {
  const rawUsername = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!rawUsername || !password) {
    res.status(400).json({ error: '请输入账号和密码' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM members WHERE username = ?')
    .get(rawUsername);
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: '账号或密码不正确，请检查后再试' });
    return;
  }

  const token = createSession(row.uid);
  setSessionCookie(req, res, token);
  res.json({ member: mapMember(row), token });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractSessionToken(req);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const member = getAuthenticatedMember(req);
  if (!member) {
    res.status(401).json({ member: null });
    return;
  }
  res.json({ member });
});

app.get('/api/events', requireAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);

  sseClients.add(res);
  req.on('close', () => {
    sseClients.delete(res);
  });
});

app.get('/api/bootstrap', requireAuth, (_req, res) => {
  const settings = mapSettings(
    db.prepare('SELECT * FROM kitchen_settings WHERE id = 1').get(),
  );
  const members = db
    .prepare('SELECT * FROM members ORDER BY created_at ASC')
    .all()
    .map(mapMember);
  const dishes = db
    .prepare('SELECT * FROM dishes ORDER BY created_at DESC')
    .all()
    .map(mapDish);
  const orders = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC')
    .all()
    .map(mapOrder);
  const groceryItems = db
    .prepare('SELECT * FROM grocery_items ORDER BY created_at DESC')
    .all()
    .map(mapGroceryItem);
  const reviews = db
    .prepare('SELECT * FROM reviews ORDER BY created_at DESC')
    .all()
    .map(mapReview);

  res.json({ settings, members, dishes, orders, groceryItems, reviews });
});

app.post('/api/upload', requireAuth, requireChef, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const match = dataUrl.match(/^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: '仅支持 WebP / JPEG / PNG 图片格式' });
    return;
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 500 * 1024) {
    res.status(400).json({ error: '图片过大，请重新选择' });
    return;
  }
  const filename = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  res.json({ imageUrl: `/uploads/${filename}` });
});

app.patch('/api/settings', requireAuth, requireChef, (req, res) => {
  const kitchenName =
    String(req.body?.kitchenName || '小罗私房菜').trim().slice(0, 40) || '小罗私房菜';
  const announcement = String(req.body?.announcement || '').trim().slice(0, 160);
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE kitchen_settings SET kitchen_name = ?, announcement = ?, updated_at = ? WHERE id = 1',
  ).run(kitchenName, announcement, now);
  broadcastSync('settings');
  res.json({
    settings: mapSettings(
      db.prepare('SELECT * FROM kitchen_settings WHERE id = 1').get(),
    ),
  });
});

app.patch('/api/members/me', requireAuth, (req, res) => {
  const nickname =
    String(req.body?.nickname || req.member.nickname).trim().slice(0, 30) ||
    req.member.username;
  const avatar =
    String(req.body?.avatar || req.member.avatar).trim().slice(0, 16) || '🍽️';
  const spiceLevel = VALID_SPICES.has(req.body?.spiceLevel)
    ? req.body.spiceLevel
    : req.member.spiceLevel;
  const dislikes = Array.isArray(req.body?.dislikes)
    ? req.body.dislikes
        .map((x) => String(x || '').trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 15)
    : req.member.dislikes;
  const allergies = String(req.body?.allergies ?? req.member.allergies)
    .trim()
    .slice(0, 120);
  const favoriteNote = String(req.body?.favoriteNote ?? req.member.favoriteNote)
    .trim()
    .slice(0, 160);
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE members
     SET nickname = ?, avatar = ?, spice_level = ?, dislikes_json = ?, allergies = ?, favorite_note = ?, updated_at = ?
     WHERE uid = ?`,
  ).run(
    nickname,
    avatar,
    spiceLevel,
    JSON.stringify(dislikes),
    allergies,
    favoriteNote,
    now,
    req.member.uid,
  );
  broadcastSync('members');
  res.json({
    member: mapMember(
      db.prepare('SELECT * FROM members WHERE uid = ?').get(req.member.uid),
    ),
  });
});

app.patch('/api/members/:uid/role', requireAuth, requireChef, (req, res) => {
  const targetUid = req.params.uid;
  const nextRole = req.body?.role;
  if (nextRole !== 'chef' && nextRole !== 'family') {
    res.status(400).json({ error: '无效的角色值' });
    return;
  }
  const settings = db
    .prepare('SELECT head_chef_uid FROM kitchen_settings WHERE id = 1')
    .get();
  if (settings && settings.head_chef_uid === targetUid) {
    res.status(403).json({ error: '不能取消创始主厨的大厨权限' });
    return;
  }
  const now = new Date().toISOString();
  const info = db
    .prepare('UPDATE members SET role = ?, updated_at = ? WHERE uid = ?')
    .run(nextRole, now, targetUid);
  if (info.changes === 0) {
    res.status(404).json({ error: '未找到该家庭成员' });
    return;
  }
  broadcastSync('members');
  res.json({ ok: true });
});

app.post('/api/members/:uid/reset-password', requireAuth, requireChef, (req, res) => {
  const targetUid = req.params.uid;
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 6 || newPassword.length > 72) {
    res.status(400).json({ error: '新密码需在 6-72 位之间' });
    return;
  }
  const now = new Date().toISOString();
  const info = db
    .prepare('UPDATE members SET password_hash = ?, updated_at = ? WHERE uid = ?')
    .run(hashPassword(newPassword), now, targetUid);
  if (info.changes === 0) {
    res.status(404).json({ error: '未找到该家庭成员' });
    return;
  }
  db.prepare('DELETE FROM sessions WHERE uid = ?').run(targetUid);
  res.json({ ok: true });
});

// --- Dishes ---
app.post('/api/dishes', requireAuth, requireChef, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 40);
  if (!name) {
    res.status(400).json({ error: '请填写菜品名称' });
    return;
  }
  const category = VALID_CATEGORIES.has(req.body?.category)
    ? req.body.category
    : '荤菜';
  const description = String(req.body?.description || '').trim().slice(0, 160);
  const imageUrl = sanitizeImageUrl(req.body?.imageUrl);
  const funPrice =
    String(req.body?.funPrice || '❤️ 1 颗爱心').trim().slice(0, 30) || '❤️ 1 颗爱心';
  const cookTimeMinutes = Math.max(
    1,
    Math.min(360, Math.round(Number(req.body?.cookTimeMinutes) || 20)),
  );
  const spiceLevel = VALID_SPICES.has(req.body?.spiceLevel)
    ? req.body.spiceLevel
    : '不辣';
  const tags = Array.isArray(req.body?.tags)
    ? req.body.tags.map((t) => String(t || '').trim().slice(0, 16)).filter(Boolean).slice(0, 6)
    : [];
  const ingredients = Array.isArray(req.body?.ingredients)
    ? req.body.ingredients
        .map((i) => ({
          name: String(i?.name || '').trim().slice(0, 40),
          amount: String(i?.amount || '').trim().slice(0, 30) || '适量',
        }))
        .filter((i) => i.name.length > 0)
        .slice(0, 25)
    : [];
  const available = req.body?.available === false ? 0 : 1;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO dishes
     (id, name, category, description, image_url, fun_price, cook_time_minutes, spice_level, tags_json, ingredients_json, available, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    name,
    category,
    description,
    imageUrl,
    funPrice,
    cookTimeMinutes,
    spiceLevel,
    JSON.stringify(tags),
    JSON.stringify(ingredients),
    available,
    req.member.uid,
    now,
    now,
  );
  broadcastSync('dishes');
  res.status(201).json({
    dish: mapDish(db.prepare('SELECT * FROM dishes WHERE id = ?').get(id)),
  });
});

app.post('/api/dishes/seed-demo', requireAuth, requireChef, (req, res) => {
  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    for (const d of DEMO_DISHES) {
      db.prepare(
        `INSERT INTO dishes
         (id, name, category, description, image_url, fun_price, cook_time_minutes, spice_level, tags_json, ingredients_json, available, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      ).run(
        crypto.randomUUID(),
        d.name,
        d.category,
        d.description,
        d.imageUrl,
        d.funPrice,
        d.cookTimeMinutes,
        d.spiceLevel,
        JSON.stringify(d.tags),
        JSON.stringify(d.ingredients),
        req.member.uid,
        now,
        now,
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  broadcastSync('dishes');
  res.json({ ok: true });
});

app.patch('/api/dishes/:id', requireAuth, requireChef, (req, res) => {
  const existingRow = db.prepare('SELECT * FROM dishes WHERE id = ?').get(req.params.id);
  if (!existingRow) {
    res.status(404).json({ error: '未找到该菜品' });
    return;
  }
  const existing = mapDish(existingRow);
  const name =
    req.body?.name !== undefined
      ? String(req.body.name).trim().slice(0, 40) || existing.name
      : existing.name;
  const category = VALID_CATEGORIES.has(req.body?.category)
    ? req.body.category
    : existing.category;
  const description =
    req.body?.description !== undefined
      ? String(req.body.description).trim().slice(0, 160)
      : existing.description;
  const imageUrl =
    req.body?.imageUrl !== undefined
      ? sanitizeImageUrl(req.body.imageUrl)
      : existing.imageUrl;
  const funPrice =
    req.body?.funPrice !== undefined
      ? String(req.body.funPrice).trim().slice(0, 30) || existing.funPrice
      : existing.funPrice;
  const cookTimeMinutes =
    req.body?.cookTimeMinutes !== undefined
      ? Math.max(1, Math.min(360, Math.round(Number(req.body.cookTimeMinutes) || 20)))
      : existing.cookTimeMinutes;
  const spiceLevel = VALID_SPICES.has(req.body?.spiceLevel)
    ? req.body.spiceLevel
    : existing.spiceLevel;
  const tags = Array.isArray(req.body?.tags)
    ? req.body.tags.map((t) => String(t || '').trim().slice(0, 16)).filter(Boolean).slice(0, 6)
    : existing.tags;
  const ingredients = Array.isArray(req.body?.ingredients)
    ? req.body.ingredients
        .map((i) => ({
          name: String(i?.name || '').trim().slice(0, 40),
          amount: String(i?.amount || '').trim().slice(0, 30) || '适量',
        }))
        .filter((i) => i.name.length > 0)
        .slice(0, 25)
    : existing.ingredients;
  const available =
    req.body?.available !== undefined
      ? req.body.available
        ? 1
        : 0
      : existing.available
        ? 1
        : 0;

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE dishes
     SET name = ?, category = ?, description = ?, image_url = ?, fun_price = ?, cook_time_minutes = ?,
         spice_level = ?, tags_json = ?, ingredients_json = ?, available = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    name,
    category,
    description,
    imageUrl,
    funPrice,
    cookTimeMinutes,
    spiceLevel,
    JSON.stringify(tags),
    JSON.stringify(ingredients),
    available,
    now,
    req.params.id,
  );
  broadcastSync('dishes');
  res.json({
    dish: mapDish(db.prepare('SELECT * FROM dishes WHERE id = ?').get(req.params.id)),
  });
});

app.delete('/api/dishes/:id', requireAuth, requireChef, (req, res) => {
  db.prepare('DELETE FROM dishes WHERE id = ?').run(req.params.id);
  broadcastSync('dishes');
  res.json({ ok: true });
});

// --- Orders ---
app.post('/api/orders', requireAuth, (req, res) => {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (rawItems.length === 0 || rawItems.length > 30) {
    res.status(400).json({ error: '请至少选择一道菜品（单次最多 30 道）' });
    return;
  }

  const orderItems = [];
  for (const entry of rawItems) {
    const dishId = String(entry?.dishId || '');
    const qty = Math.max(1, Math.min(20, Math.round(Number(entry?.quantity) || 1)));
    const dishRow = db.prepare('SELECT * FROM dishes WHERE id = ?').get(dishId);
    if (!dishRow) continue;
    const dish = mapDish(dishRow);
    orderItems.push({
      dishId: dish.id,
      name: dish.name,
      imageUrl: dish.imageUrl,
      funPrice: dish.funPrice,
      quantity: qty,
      ingredients: dish.ingredients,
    });
  }

  if (orderItems.length === 0) {
    res.status(400).json({ error: '所选菜品已下架或不存在' });
    return;
  }

  const mealPeriod = VALID_MEAL_PERIODS.has(req.body?.mealPeriod)
    ? req.body.mealPeriod
    : '晚餐';
  const rawDate = String(req.body?.mealDate || todayStr());
  const mealDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayStr();
  const note = String(req.body?.note || '').trim().slice(0, 240);
  const syncGrocery = req.body?.syncGrocery !== false;

  const funPriceSummary = aggregateFunPrices(orderItems);
  const tasteSnapshot = {
    spiceLevel: req.member.spiceLevel,
    dislikes: req.member.dislikes,
    allergies: req.member.allergies,
  };

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO orders
     (id, ordered_by_uid, ordered_by_name, ordered_by_avatar, meal_period, meal_date, items_json,
      fun_price_summary, note, taste_snapshot_json, status, reviewed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?)`,
  ).run(
    id,
    req.member.uid,
    req.member.nickname,
    req.member.avatar,
    mealPeriod,
    mealDate,
    JSON.stringify(orderItems),
    funPriceSummary,
    note,
    JSON.stringify(tasteSnapshot),
    now,
    now,
  );

  if (syncGrocery) {
    mergeIngredientsToGrocery(
      orderItems.map((item) => ({
        dishName: item.name,
        ingredients: item.ingredients,
        mealDate,
      })),
      req.member.uid,
    );
  }

  broadcastSync('orders');
  res.status(201).json({
    order: mapOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(id)),
  });
});

app.patch('/api/orders/:id/status', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!row) {
    res.status(404).json({ error: '未找到该订单' });
    return;
  }
  const order = mapOrder(row);
  const nextStatus = String(req.body?.status || '');
  const now = new Date().toISOString();

  const chefTransitions = {
    pending: 'prepping',
    prepping: 'cooking',
    cooking: 'ready',
  };

  const isChefAdvance =
    req.member.role === 'chef' && chefTransitions[order.status] === nextStatus;
  const isOwnerCancel =
    order.orderedByUid === req.member.uid &&
    order.status === 'pending' &&
    nextStatus === 'cancelled';

  if (!isChefAdvance && !isOwnerCancel) {
    res.status(403).json({ error: '当前状态不允许此操作' });
    return;
  }

  db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    now,
    order.id,
  );
  broadcastSync('orders');
  res.json({
    order: mapOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id)),
  });
});

// --- Grocery ---
app.post('/api/grocery', requireAuth, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 50);
  if (!name) {
    res.status(400).json({ error: '请输入食材名称' });
    return;
  }
  const amount = String(req.body?.amount || '适量').trim().slice(0, 60) || '适量';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO grocery_items
     (id, name, amount, source, dish_names_json, checked, meal_date, created_by, created_at, updated_at)
     VALUES (?, ?, ?, 'manual', '[]', 0, ?, ?, ?, ?)`,
  ).run(id, name, amount, todayStr(), req.member.uid, now, now);
  broadcastSync('grocery');
  res.status(201).json({
    item: mapGroceryItem(
      db.prepare('SELECT * FROM grocery_items WHERE id = ?').get(id),
    ),
  });
});

app.post('/api/grocery/sync-orders', requireAuth, (req, res) => {
  const activeOrders = db
    .prepare("SELECT * FROM orders WHERE status IN ('pending', 'prepping', 'cooking')")
    .all()
    .map(mapOrder);
  const entries = [];
  for (const o of activeOrders) {
    for (const item of o.items) {
      entries.push({
        dishName: item.name,
        ingredients: item.ingredients || [],
        mealDate: o.mealDate,
      });
    }
  }
  const added = mergeIngredientsToGrocery(entries, req.member.uid);
  broadcastSync('grocery');
  res.json({ added });
});

app.patch('/api/grocery/:id', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT * FROM grocery_items WHERE id = ?')
    .get(req.params.id);
  if (!row) {
    res.status(404).json({ error: '未找到该食材项' });
    return;
  }
  const checked = req.body?.checked ? 1 : 0;
  const now = new Date().toISOString();
  db.prepare('UPDATE grocery_items SET checked = ?, updated_at = ? WHERE id = ?').run(
    checked,
    now,
    req.params.id,
  );
  broadcastSync('grocery');
  res.json({
    item: mapGroceryItem(
      db.prepare('SELECT * FROM grocery_items WHERE id = ?').get(req.params.id),
    ),
  });
});

app.delete('/api/grocery/:id', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT * FROM grocery_items WHERE id = ?')
    .get(req.params.id);
  if (!row) {
    res.status(404).json({ error: '未找到该食材项' });
    return;
  }
  if (req.member.role !== 'chef' && row.created_by !== req.member.uid) {
    res.status(403).json({ error: '仅大厨或添加人可删除该项' });
    return;
  }
  db.prepare('DELETE FROM grocery_items WHERE id = ?').run(req.params.id);
  broadcastSync('grocery');
  res.json({ ok: true });
});

app.post('/api/grocery/clear-checked', requireAuth, (req, res) => {
  let info;
  if (req.member.role === 'chef') {
    info = db.prepare('DELETE FROM grocery_items WHERE checked = 1').run();
  } else {
    info = db
      .prepare('DELETE FROM grocery_items WHERE checked = 1 AND created_by = ?')
      .run(req.member.uid);
  }
  broadcastSync('grocery');
  res.json({ deleted: info.changes });
});

// --- Reviews (atomic 1-review-per-order) ---
app.post('/api/reviews', requireAuth, (req, res) => {
  const orderId = String(req.body?.orderId || '').trim();
  const flowers = Math.max(1, Math.min(5, Math.round(Number(req.body?.flowers) || 5)));
  const likedDishIds = Array.isArray(req.body?.likedDishIds)
    ? Array.from(new Set(req.body.likedDishIds.map((x) => String(x)))).slice(0, 30)
    : [];
  const likedDishNames = Array.isArray(req.body?.likedDishNames)
    ? req.body.likedDishNames.map((x) => String(x || '').slice(0, 40)).slice(0, 30)
    : [];
  const praise =
    String(req.body?.praise || '超级好吃，辛苦大厨啦！').trim().slice(0, 240) ||
    '超级好吃，辛苦大厨啦！';

  const now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!orderRow) {
      db.exec('ROLLBACK');
      res.status(404).json({ error: '未找到对应订单' });
      return;
    }
    if (orderRow.ordered_by_uid !== req.member.uid) {
      db.exec('ROLLBACK');
      res.status(403).json({ error: '只能评价自己点的订单哦' });
      return;
    }
    if (orderRow.status !== 'ready' || orderRow.reviewed) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: '该订单尚未出餐或已经评价过了' });
      return;
    }

    db.prepare(
      `INSERT INTO reviews
       (id, order_id, reviewer_uid, reviewer_name, reviewer_avatar, flowers, liked_dish_ids_json, liked_dish_names_json, praise, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      orderId,
      orderId,
      req.member.uid,
      req.member.nickname,
      req.member.avatar,
      flowers,
      JSON.stringify(likedDishIds),
      JSON.stringify(likedDishNames),
      praise,
      now,
    );
    db.prepare(
      "UPDATE orders SET reviewed = 1, status = 'completed', updated_at = ? WHERE id = ?",
    ).run(now, orderId);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  broadcastSync('reviews');
  res.status(201).json({
    review: mapReview(db.prepare('SELECT * FROM reviews WHERE id = ?').get(orderId)),
  });
});

// --- Static uploads & compiled H5 SPA ---
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '365d',
    immutable: true,
    dotfiles: 'deny',
  }),
);

const distDir = path.join(__dirname, 'dist');
app.use(
  express.static(distDir, {
    maxAge: '1d',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  }),
);

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: '服务器开了个小差，请稍后再试' });
});

app.listen(port, host, () => {
  console.log(`小罗私房菜（自托管版）已启动：http://${host}:${port}`);
});
