# 小罗私房菜 · 家庭点餐（阿里云 H5 + 微信小程序双端版）

专为中国大陆阿里云服务器 + 自有域名打造的**零 Google / 零外网依赖**家庭点餐系统，支持 **手机网页 H5** 与 **原生微信小程序** 双端共用同一份数据库与账号：
- **单进程零编译持久化**：基于 Node.js 22 内置 `node:sqlite` 数据库（免 C++ 编译），数据与上传实拍图全部保存在本地 `./data/` 目录。
- **双端无缝登录**：内置自定义账号密码（`scrypt` 加盐哈希），同时兼容网页 `HttpOnly Cookie` 与小程序 `Bearer Token`，首位注册成员自动成为创始主厨。
- **全套温馨手绘风功能**：双栏点餐、趣味互动标价、「今天吃什么」随机抽菜、后厨接单看板、家庭口味与忌口提醒、共享买菜清单、大厨实拍图上传、餐后送小红花与夸夸榜。

---

## 一、阿里云服务器后端部署（H5 + 小程序接口）

### 方式 1：Docker Compose 一键部署（推荐）
```bash
git clone https://github.com/gxx950224/sifangcai.git xiaoluo-kitchen
cd xiaoluo-kitchen
docker compose up -d --build
```
验证启动：
```bash
curl http://127.0.0.1:3080/api/health
# 返回 {"ok":true,"service":"xiaoluo-kitchen-selfhosted"} 即正常
```

### 方式 2：不用 Docker（Node.js >= 22.5 + PM2）
```bash
npm config set registry https://registry.npmmirror.com
npm install
npm run build
PORT=3080 DATA_DIR=./data node server.js
```

### 绑定已备案域名并开启 HTTPS（小程序必需）
- 在阿里云 DNS 给域名添加 **A 记录** 指向服务器公网 IP，安全组放行 `80` / `443`。
- 使用 [`deploy/nginx-xiaoluo.conf`](./deploy/nginx-xiaoluo.conf)（配 `certbot --nginx` 申请免费 SSL）或 [`deploy/Caddyfile`](./deploy/Caddyfile)（自动 HTTPS）反向代理到 `http://127.0.0.1:3080`。

---

## 二、微信小程序导入与替换上线（`miniprogram/` 目录）

仓库里的 `miniprogram/` 已为你预填 AppID `wxad635466cb1afa7c` 与全部 7 张轻量手绘插画和底栏图标：

1. **填上你的阿里云域名**：
   打开 `miniprogram/config.js`，把 `API_BASE` 改成你配置好 HTTPS 的阿里云域名（如 `https://menu.yourdomain.com`）。
2. **微信后台配置合法域名**：
   登录微信公众平台 / 微信开发者平台 → 开发管理 → 开发设置 → 服务器域名 → 在 **`request 合法域名`** 中填入 `https://menu.yourdomain.com` 并保存。
3. **微信后台检查隐私与类目（按需）**：
   - 隐私保护指引：确保包含「收集你选中的照片或视频信息」（大厨上传菜品实拍图时用到）。
   - 如果只给家里人用：在「成员管理」把家人加为**体验成员**，上传体验版即可免审核长期使用！
   - 如果要正式发布替换原「PoopFit」：在「基础信息 → 编辑」改名为「小罗私房菜」并换头像，改名后在「备案状态 → 变更」同步更新小程序备案名称，并补充 `工具 > 备忘录` 或 `生活服务 > 菜谱` 类目后再提审。
4. **微信开发者工具导入上传**：
   打开微信开发者工具 → **导入项目** → 目录选择本仓库下的 **`miniprogram`** 文件夹 → 确认 AppID 为 `wxad635466cb1afa7c` → 点击 **预览 / 上传** 即可！

---

## 日常备份与更新
- **备份**：定期备份服务器的 `./data/` 目录即可保留全部菜谱、实拍图、订单和夸夸墙。
- **更新后端**：
  ```bash
  git pull && docker compose up -d --build
  ```
