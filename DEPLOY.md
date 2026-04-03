# 茗茶轩小程序 - 部署指南

## 一、后端部署

### 1. 环境准备

- Go 1.21+
- MySQL 5.7+
- Redis 6.0+
- Linux/CentOS/Ubuntu 服务器

### 2. 安装依赖

```bash
# CentOS
yum install -y git golang mysql-server redis

# Ubuntu
apt-get update
apt-get install -y git golang mysql-server redis-server
```

### 3. 数据库配置

```bash
# 登录MySQL
mysql -u root -p

# 创建数据库
CREATE DATABASE tea_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 创建用户（可选）
CREATE USER 'tea'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON tea_shop.* TO 'tea'@'localhost';
FLUSH PRIVILEGES;
```

### 4. 部署后端服务

```bash
# 克隆代码
cd /opt
git clone <your-repo-url> tea-shop
cd tea-shop/tea-backend

# 配置环境变量
cp .env.example .env
vi .env

# 编译
go build -o tea-backend main.go

# 创建systemd服务
vi /etc/systemd/system/tea-backend.service
```

systemd服务文件内容：

```ini
[Unit]
Description=Tea Shop Backend
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/tea-shop/tea-backend
ExecStart=/opt/tea-shop/tea-backend/tea-backend
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
# 启动服务
systemctl daemon-reload
systemctl enable tea-backend
systemctl start tea-backend
systemctl status tea-backend
```

### 5. Nginx配置（反向代理）

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    
    location /uploads {
        alias /opt/tea-shop/tea-backend/uploads;
    }
}
```

## 二、微信小程序部署

### 1. 配置小程序后台

登录[微信公众平台](https://mp.weixin.qq.com/)：
- 开发 → 开发管理 → 开发设置
- 记录 AppID 和 AppSecret
- 配置服务器域名（request合法域名）

### 2. 修改小程序配置

编辑 `tea-miniapp/app.js`：

```javascript
globalData: {
  apiBaseUrl: 'https://api.yourdomain.com/api', // 修改为实际域名
  // ...
}
```

### 3. 上传代码

1. 使用微信开发者工具打开 `tea-miniapp` 目录
2. 点击右上角"上传"按钮
3. 填写版本号和项目备注
4. 上传成功后，登录微信公众平台
5. 版本管理 → 提交审核

### 4. 配置业务域名

在小程序后台配置业务域名，确保可以正常访问图片等资源。

## 三、后台管理系统部署

### 1. 构建生产包

```bash
cd tea-admin

# 安装依赖
npm install

# 修改API地址
vi src/contexts/AuthContext.tsx
# 修改 API_BASE_URL 为实际域名

# 构建
npm run build
```

### 2. 部署到Nginx

```bash
# 复制构建文件
cp -r dist/* /var/www/admin/

# Nginx配置
vi /etc/nginx/conf.d/admin.conf
```

```nginx
server {
    listen 80;
    server_name admin.yourdomain.com;
    root /var/www/admin;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 3. 配置HTTPS（推荐）

使用 Let's Encrypt 免费证书：

```bash
# 安装certbot
yum install -y certbot python3-certbot-nginx

# 申请证书
certbot --nginx -d admin.yourdomain.com -d api.yourdomain.com

# 自动续期
certbot renew --dry-run
```

## 四、微信小程序配置检查清单

### 1. 服务器域名配置
- [ ] request合法域名: `https://api.yourdomain.com`
- [ ] uploadFile合法域名: `https://api.yourdomain.com`
- [ ] downloadFile合法域名: `https://api.yourdomain.com`

### 2. 业务域名配置
- [ ] 配置图片等静态资源域名

### 3. 用户隐私保护指引
- [ ] 配置《用户隐私保护指引》
- [ ] 声明收集的用户信息（昵称、头像、手机号）

### 4. 接口设置
- [ ] 获取手机号接口权限
- [ ] 用户信息接口权限

## 五、常见问题

### 1. 跨域问题

确保后端CORS配置正确：

```go
// main.go
corsConfig := cors.DefaultConfig()
corsConfig.AllowOrigins = []string{"*"}
corsConfig.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
corsConfig.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization"}
r.Use(cors.New(corsConfig))
```

### 2. 图片上传失败

检查：
- 上传目录权限：`chmod 755 /opt/tea-shop/tea-backend/uploads`
- Nginx配置中的uploads路径

### 3. 微信支付配置

如需接入微信支付：
1. 申请微信支付商户号
2. 配置支付密钥和证书
3. 在 `.env` 中配置：
   ```
   WECHAT_MCH_ID=your_mch_id
   WECHAT_API_KEY=your_api_key
   WECHAT_NOTIFY_URL=https://api.yourdomain.com/api/pay/notify
   ```

## 六、维护命令

```bash
# 查看后端日志
journalctl -u tea-backend -f

# 重启后端服务
systemctl restart tea-backend

# 查看Nginx日志
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# 备份数据库
mysqldump -u root -p tea_shop > backup.sql

# 恢复数据库
mysql -u root -p tea_shop < backup.sql
```

## 七、安全建议

1. **修改默认密码**：首次登录后立即修改管理员密码
2. **定期备份**：设置定时任务备份数据库
3. **防火墙配置**：只开放必要的端口（80, 443, 22）
4. **日志监控**：配置日志告警，及时发现异常
5. **HTTPS**：生产环境必须使用HTTPS

## 八、联系方式

如有问题，请提交Issue或联系开发团队。
