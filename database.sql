-- 茗茶轩数据库初始化脚本
-- 创建数据库
CREATE DATABASE IF NOT EXISTS tea_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE tea_shop;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    open_id VARCHAR(100) NOT NULL UNIQUE,
    union_id VARCHAR(100) DEFAULT '',
    nickname VARCHAR(100) DEFAULT '',
    avatar VARCHAR(500) DEFAULT '',
    phone VARCHAR(20) DEFAULT '',
    status TINYINT DEFAULT 1 COMMENT '0:禁用 1:正常',
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_phone (phone),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 用户课程访问权限表
CREATE TABLE IF NOT EXISTS user_course_accesses (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    course_id INT UNSIGNED NOT NULL,
    remain_times INT DEFAULT 0 COMMENT '剩余次数',
    total_times INT DEFAULT 0 COMMENT '总次数',
    valid_start_at TIMESTAMP NULL,
    valid_end_at TIMESTAMP NULL,
    last_access_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_course (user_id, course_id),
    INDEX idx_remain_times (remain_times)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 商品分类表
CREATE TABLE IF NOT EXISTS product_categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(500) DEFAULT '',
    sort_order INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 商品表
CREATE TABLE IF NOT EXISTS products (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category_id INT UNSIGNED DEFAULT 0,
    description TEXT,
    content LONGTEXT,
    price DECIMAL(10,2) DEFAULT 0.00,
    origin_price DECIMAL(10,2) DEFAULT 0.00,
    stock INT DEFAULT 0,
    sales INT DEFAULT 0,
    images TEXT COMMENT 'JSON数组',
    cover_image VARCHAR(500) DEFAULT '',
    weight VARCHAR(50) DEFAULT '' COMMENT '规格重量',
    origin VARCHAR(100) DEFAULT '' COMMENT '产地',
    status TINYINT DEFAULT 1 COMMENT '0:下架 1:上架 2:推荐',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_category (category_id),
    INDEX idx_status (status),
    INDEX idx_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 课程分类表
CREATE TABLE IF NOT EXISTS course_categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(500) DEFAULT '',
    sort_order INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 课程表
CREATE TABLE IF NOT EXISTS courses (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category_id INT UNSIGNED DEFAULT 0,
    description TEXT,
    content LONGTEXT,
    price DECIMAL(10,2) DEFAULT 0.00,
    access_times INT DEFAULT 1 COMMENT '购买后可访问次数',
    valid_days INT DEFAULT 365 COMMENT '有效期天数',
    cover_image VARCHAR(500) DEFAULT '',
    video_url VARCHAR(500) DEFAULT '',
    duration INT DEFAULT 0 COMMENT '课程时长（分钟）',
    status TINYINT DEFAULT 1 COMMENT '0:下架 1:上架 2:推荐',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_category (category_id),
    INDEX idx_status (status),
    INDEX idx_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(50) NOT NULL UNIQUE,
    user_id INT UNSIGNED NOT NULL,
    type TINYINT DEFAULT 1 COMMENT '1:商品 2:课程',
    status TINYINT DEFAULT 0 COMMENT '0:待支付 1:已支付 2:已发货 3:已完成 4:已取消',
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    pay_amount DECIMAL(10,2) DEFAULT 0.00,
    pay_type TINYINT DEFAULT 0 COMMENT '1:微信支付',
    pay_time TIMESTAMP NULL,
    pay_trade_no VARCHAR(100) DEFAULT '',
    remark VARCHAR(500) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_user (user_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 订单项表
CREATE TABLE IF NOT EXISTS order_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NULL,
    course_id INT UNSIGNED NULL,
    product_name VARCHAR(200) DEFAULT '',
    product_image VARCHAR(500) DEFAULT '',
    price DECIMAL(10,2) DEFAULT 0.00,
    quantity INT DEFAULT 1,
    total_price DECIMAL(10,2) DEFAULT 0.00,
    INDEX idx_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 管理员表
CREATE TABLE IF NOT EXISTS admins (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    nickname VARCHAR(100) DEFAULT '',
    avatar VARCHAR(500) DEFAULT '',
    status TINYINT DEFAULT 1,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 插入默认管理员 (密码: admin123)
INSERT INTO admins (username, password, nickname) VALUES 
('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '系统管理员')
ON DUPLICATE KEY UPDATE id=id;

-- 插入默认商品分类
INSERT INTO product_categories (name, sort_order) VALUES 
('绿茶', 1),
('红茶', 2),
('乌龙茶', 3),
('普洱茶', 4),
('白茶', 5)
ON DUPLICATE KEY UPDATE id=id;

-- 插入默认课程分类
INSERT INTO course_categories (name, sort_order) VALUES 
('茶艺基础', 1),
('茶叶知识', 2),
('茶道文化', 3),
('冲泡技巧', 4)
ON DUPLICATE KEY UPDATE id=id;

-- 插入示例商品
INSERT INTO products (name, category_id, description, price, origin_price, stock, cover_image, origin, weight, status) VALUES
('西湖龙井', 1, '中国十大名茶之一，产于浙江杭州西湖一带', 288.00, 388.00, 100, 'https://via.placeholder.com/400x400/2E7D32/fff?text=龙井', '浙江杭州', '250g', 1),
('武夷大红袍', 3, '乌龙茶中的极品，产于福建武夷山', 588.00, 788.00, 50, 'https://via.placeholder.com/400x400/8B4513/fff?text=大红袍', '福建武夷山', '500g', 1),
('云南普洱熟茶', 4, '云南大叶种晒青毛茶发酵而成', 168.00, 228.00, 200, 'https://via.placeholder.com/400x400/3E2723/fff?text=普洱', '云南', '357g', 1)
ON DUPLICATE KEY UPDATE id=id;

-- 插入示例课程
INSERT INTO courses (name, category_id, description, price, access_times, valid_days, cover_image, duration, status) VALUES
('茶艺入门：如何泡好一杯茶', 1, '从零开始学习茶艺，掌握基本冲泡技巧', 99.00, 10, 365, 'https://via.placeholder.com/400x300/2E7D32/fff?text=茶艺入门', 45, 1),
('绿茶品鉴与冲泡', 2, '深入了解绿茶的特点和冲泡方法', 68.00, 5, 180, 'https://via.placeholder.com/400x300/4CAF50/fff?text=绿茶品鉴', 30, 1),
('中国茶文化历史', 3, '探索中国五千年茶文化的源远流长', 128.00, 20, 365, 'https://via.placeholder.com/400x300/795548/fff?text=茶文化', 60, 1)
ON DUPLICATE KEY UPDATE id=id;
