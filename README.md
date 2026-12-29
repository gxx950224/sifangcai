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

## 二、微信小程序正式发布替换指南（`miniprogram/` 目录）

仓库里的 `miniprogram/` 已针对**个人主体微信小程序正式提审（方案 B）**完成全部合规与体验改造，预填 AppID `wxad635466cb1afa7c`：
- **免强登游客浏览**：首次打开即可自由浏览 4 道示例手绘私房菜、菜品详情和 🎲 随机抽菜，选菜/同步时再引导登录。
- **隐私合规就绪**：已开启 `"__usePrivacyCheck__": true`，上传实拍图前自动调用 `wx.getPrivacySetting` / `wx.requirePrivacyAuthorize`，登录页与「我的」页提供《小程序隐私保护指引》直达入口。
- **个人主体友好文案**：全站采用非商业「家庭菜谱与点菜备忘」定位，无任何商业交易、商品售卖或支付相关文案。
- **专属手绘头像**：已内置 512×512 高清头像 [`deploy/miniprogram-avatar.png`](./deploy/miniprogram-avatar.png)，可直接上传替换原头像。

### 发布操作步骤
1. **填上你的阿里云 HTTPS 域名**：
   打开 `miniprogram/config.js`，把 `API_BASE` 改成你配置好 HTTPS 的阿里云域名（如 `https://menu.yourdomain.com`）。
2. **微信后台修改名称、头像、备案与类目**：
   - **基础信息 → 编辑**：名称改为「小罗私房菜」，头像上传 `deploy/miniprogram-avatar.png`，简介填写「家庭自用菜谱记录与点菜备忘工具，记录一家人爱吃的家常菜与口味偏好」。
   - **备案状态 → 变更**：改名后同步提交微信小程序备案名称变更。
   - **服务类目**：补充个人主体可用类目 `工具 > 备忘录` 或 `生活服务 > 菜谱`（可移除不再需要的旧类目）。
   - **用户隐私保护指引**：确认包含「收集你选中的照片或视频信息」（用于大厨上传菜品实拍图）。
   - **开发管理 → 开发设置 → 服务器域名**：在 `request 合法域名` 中填入 `https://menu.yourdomain.com` 并保存。
3. **微信开发者工具上传并提审**：
   - 打开微信开发者工具 → **导入项目** → 目录选择 **`miniprogram`** 文件夹 → 确认 AppID 为 `wxad635466cb1afa7c`。
   - 点击 **上传**，在微信公众平台「版本管理」点击 **提交审核**，并在审核备注中填写：
     > `家庭自用菜谱记录与点菜备忘工具，支持示例菜谱免登录浏览及家庭成员账号同步，无任何商业交易、商品售卖或线上支付功能。`
   - 审核通过后点击 **发布** 即可正式上线！
   - （可选）在「版本管理」开启体验版并把家人加为体验成员，也可在改名/备案审核期间提前用起来。

---

## 日常备份与更新
- **备份**：定期备份服务器的 `./data/` 目录即可保留全部菜谱、实拍图、订单和夸夸墙。
- **更新后端**：
  ```bash
  git pull && docker compose up -d --build
  ```
