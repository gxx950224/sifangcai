# 小罗私房菜 · 家庭点餐 H5（国内自托管免 VPN 版）

专为中国大陆阿里云服务器 + 自有域名打造的**零 Google / 零外网依赖**全栈家庭点餐 H5：
- **单进程零依赖持久化**：基于 Node.js 22 内置 `node:sqlite` 数据库（免 C++ 编译），数据与上传实拍图全部保存在本地 `./data/` 目录。
- **内置自定义账号密码**：支持中文/英文短账号 + 密码登录注册（`scrypt` 加盐哈希 + `HttpOnly` 会话 Cookie），首位注册成员自动成为创始主厨，主厨可管理菜谱、调整家人大厨权限、一键帮家人重置密码。
- **多台手机实时同步**：基于服务端 SSE 实时推送，下单、接单、出餐、勾选买菜清单实时同步。
- **零外部 CDN**：7 张手绘水彩插画与全部样式已打包内嵌，微信内直接打开秒加载。

---

## 方式一：Docker Compose 一键部署（推荐）

### 1. 拉取代码并启动服务
```bash
git clone https://github.com/gxx950224/sifangcai.git xiaoluo-kitchen
cd xiaoluo-kitchen
docker compose up -d --build
```

> 若阿里云拉取 `node:22-slim` 基础镜像较慢，可先在 `/etc/docker/daemon.json` 配置阿里云容器镜像加速器。
> 验证启动成功：
> ```bash
> curl http://127.0.0.1:3080/api/health
> # 返回 {"ok":true,"service":"xiaoluo-kitchen-selfhosted"} 即正常
> ```

### 2. 绑定你的域名并开启 HTTPS

#### 方案 A：Nginx（或宝塔面板反向代理）
1. 在阿里云 DNS 解析里，把你的域名（例如 `menu.yourdomain.com`）添加一条 **A 记录** 指向阿里云服务器公网 IP，并确保阿里云安全组放行 `80` 和 `443` 端口。
2. 复制 [`deploy/nginx-xiaoluo.conf`](./deploy/nginx-xiaoluo.conf) 到 `/etc/nginx/conf.d/xiaoluo.conf`，把 `menu.yourdomain.com` 替换成你的域名：
   ```bash
   sudo nginx -t && sudo nginx -s reload
   ```
3. 申请免费 HTTPS 证书（可选但强烈推荐，微信内打开更顺畅）：
   ```bash
   sudo certbot --nginx -d menu.yourdomain.com
   ```
   *(如果用宝塔面板：新建网站 → 反向代理目标填 `http://127.0.0.1:3080`，并在配置文件的 `/api/events` 加上 `proxy_buffering off;` 即可)*

#### 方案 B：Caddy（自动 HTTPS，最省事）
修改 [`deploy/Caddyfile`](./deploy/Caddyfile) 里的域名后运行即可自动签发证书。

---

## 方式二：不用 Docker，直接用 Node.js 22 + PM2 运行

确保服务器已安装 **Node.js >= 22.5**（`node -v` 查看）：
```bash
npm config set registry https://registry.npmmirror.com
npm install
npm run build
PORT=3080 DATA_DIR=./data node server.js
# 推荐使用 PM2 后台守护：
# npx pm2 start server.js --name xiaoluo-kitchen --env production
```

---

## 日常备份与更新
- **备份**：所有菜谱、实拍图、订单、口味档案和夸夸墙都在 `./data/` 目录下，定期打包备份 `./data/` 即可。
- **更新代码**：
  ```bash
  git pull && docker compose up -d --build
  ```
