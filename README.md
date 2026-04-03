# 茗茶轩 - 茶叶知识付费小程序

一个完整的茶叶电商+知识付费小程序系统，包含微信小程序前端、Go+Gin后端API和React后台管理系统。

## 项目结构

```
tea-shop/
├── tea-backend/          # Go + Gin 后端API
├── tea-miniapp/          # 微信小程序前端
└── tea-admin/            # React后台管理系统
```

## 功能特性

### 用户端（微信小程序）
- 微信一键登录，获取用户信息
- 手机号绑定
- 商品浏览、分类筛选
- 购物车功能
- 订单管理
- 茶艺课程购买和学习
- 课程次数管理

### 管理端（React后台）
- 仪表盘数据统计
- 商品管理（CRUD）
- 课程管理（CRUD）
- 订单管理
- 用户管理
- 课程权限管理（添加/扣减次数）
- 系统设置

## 技术栈

### 后端
- **语言**: Go 1.21+
- **框架**: Gin
- **数据库**: MySQL
- **缓存**: Redis
- **微信SDK**: silenceper/wechat/v2
- **ORM**: GORM

### 小程序前端
- **框架**: 微信小程序原生
- **样式**: WXSS

### 后台管理
- **框架**: React 18 + TypeScript
- **UI组件**: shadcn/ui
- **样式**: Tailwind CSS
- **图表**: Recharts
- **路由**: React Router

## 快速开始

### 1. 后端部署

```bash
cd tea-backend

# 复制配置文件
cp .env.example .env

# 编辑.env文件，配置数据库和微信参数
vi .env

# 安装依赖
go mod download

# 运行（开发模式）
go run main.go

# 编译（生产模式）
go build -o tea-backend main.go
./tea-backend
```

### 2. 数据库配置

创建MySQL数据库：

```sql
CREATE DATABASE tea_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

后端启动时会自动迁移数据库表结构。

### 3. 微信小程序配置

1. 登录[微信公众平台](https://mp.weixin.qq.com/)
2. 注册小程序账号，获取 AppID 和 AppSecret
3. 在 `tea-miniapp/app.js` 中配置 `apiBaseUrl`
4. 使用微信开发者工具导入 `tea-miniapp` 目录

### 4. 后台管理系统部署

```bash
cd tea-admin

# 安装依赖
npm install

# 开发模式
npm run dev

# 生产构建
npm run build
```

## 环境变量配置

### 后端 (.env)

```env
# 服务器配置
PORT=8080
ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tea_shop

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# 微信小程序配置
WECHAT_APPID=your_appid
WECHAT_SECRET=your_secret

# JWT配置
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE_HOURS=720

# 文件上传配置
UPLOAD_PATH=./uploads
MAX_UPLOAD_SIZE=10
```

## API接口列表

### 用户相关
- `POST /api/login` - 微信登录
- `GET /api/user/info` - 获取用户信息
- `PUT /api/user/info` - 更新用户信息
- `POST /api/user/bind-phone` - 绑定手机号
- `GET /api/user/courses` - 获取我的课程

### 商品相关
- `GET /api/products` - 商品列表
- `GET /api/products/:id` - 商品详情
- `GET /api/product-categories` - 商品分类

### 课程相关
- `GET /api/courses` - 课程列表
- `GET /api/courses/:id` - 课程详情
- `POST /api/courses/:id/access` - 访问课程（扣减次数）
- `GET /api/course-categories` - 课程分类

### 订单相关
- `POST /api/orders` - 创建订单
- `GET /api/orders` - 订单列表
- `GET /api/orders/:id` - 订单详情
- `PUT /api/orders/:id/cancel` - 取消订单
- `POST /api/orders/:id/pay` - 支付订单

### 管理端API
- `POST /api/admin/login` - 管理员登录
- `GET /api/admin/dashboard` - 仪表盘数据
- `GET/POST/PUT/DELETE /api/admin/products` - 商品管理
- `GET/POST/PUT/DELETE /api/admin/courses` - 课程管理
- `GET/PUT /api/admin/orders` - 订单管理
- `GET/PUT /api/admin/users` - 用户管理
- `GET/POST /api/admin/user-course-accesses` - 课程权限管理

## 核心功能说明

### 课程权限管理

用户购买课程后，系统会自动创建课程访问权限记录：
- `remain_times`: 剩余学习次数
- `total_times`: 总学习次数
- `valid_start_at`: 有效期开始
- `valid_end_at`: 有效期结束

每次用户访问课程内容时，系统会检查：
1. 是否在有效期内
2. 剩余次数是否大于0

满足条件后扣减一次学习次数。

### 管理员扣减次数

管理员可以在后台管理系统中：
1. 为用户添加课程权限
2. 扣减用户的课程学习次数

## 开发计划

- [x] 基础架构搭建
- [x] 用户认证模块
- [x] 商品管理模块
- [x] 课程管理模块
- [x] 订单管理模块
- [x] 课程权限管理
- [ ] 微信支付集成
- [ ] 消息通知
- [ ] 数据统计报表
- [ ] 多规格商品

## 贡献指南

欢迎提交Issue和Pull Request。

## 许可证

MIT License
