package models

import (
	"time"
	"gorm.io/gorm"
)

// Product 商品（茶叶）模型
type Product struct {
	ID          uint           `json:"id" gorm:"primaryKey"`
	Name        string         `json:"name" gorm:"size:200;not null"`
	CategoryID  uint           `json:"category_id" gorm:"index"`
	Description string         `json:"description" gorm:"type:text"`
	Content     string         `json:"content" gorm:"type:longtext"` // 详细内容（富文本）
	Price       float64        `json:"price" gorm:"type:decimal(10,2)"`
	OriginPrice float64        `json:"origin_price" gorm:"type:decimal(10,2)"`
	Stock       int            `json:"stock" gorm:"default:0"`
	Sales       int            `json:"sales" gorm:"default:0"`
	Images      string         `json:"images" gorm:"type:text"` // JSON数组存储图片URL
	CoverImage  string         `json:"cover_image" gorm:"size:500"`
	Weight      string         `json:"weight" gorm:"size:50"` // 规格重量
	Origin      string         `json:"origin" gorm:"size:100"` // 产地
	Status      int            `json:"status" gorm:"default:1"` // 0:下架 1:上架 2:推荐
	SortOrder   int            `json:"sort_order" gorm:"default:0"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `json:"-" gorm:"index"`
	
	// 关联
	Category ProductCategory `json:"category,omitempty" gorm:"foreignKey:CategoryID"`
}

// ProductCategory 商品分类
type ProductCategory struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	Name      string    `json:"name" gorm:"size:100;not null"`
	Icon      string    `json:"icon" gorm:"size:500"`
	SortOrder int       `json:"sort_order" gorm:"default:0"`
	Status    int       `json:"status" gorm:"default:1"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Course 课程模型
type Course struct {
	ID          uint           `json:"id" gorm:"primaryKey"`
	Name        string         `json:"name" gorm:"size:200;not null"`
	CategoryID  uint           `json:"category_id" gorm:"index"`
	Description string         `json:"description" gorm:"type:text"`
	Content     string         `json:"content" gorm:"type:longtext"` // 课程内容
	Price       float64        `json:"price" gorm:"type:decimal(10,2)"`
	AccessTimes int            `json:"access_times" gorm:"default:1"` // 购买后可访问次数
	ValidDays   int            `json:"valid_days" gorm:"default:365"` // 有效期天数
	CoverImage  string         `json:"cover_image" gorm:"size:500"`
	VideoURL    string         `json:"video_url" gorm:"size:500"` // 视频地址
	Duration    int            `json:"duration"` // 课程时长（分钟）
	Status      int            `json:"status" gorm:"default:1"` // 0:下架 1:上架 2:推荐
	SortOrder   int            `json:"sort_order" gorm:"default:0"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `json:"-" gorm:"index"`
	
	// 关联
	Category CourseCategory `json:"category,omitempty" gorm:"foreignKey:CategoryID"`
}

// CourseCategory 课程分类
type CourseCategory struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	Name      string    `json:"name" gorm:"size:100;not null"`
	Icon      string    `json:"icon" gorm:"size:500"`
	SortOrder int       `json:"sort_order" gorm:"default:0"`
	Status    int       `json:"status" gorm:"default:1"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Order 订单模型
type Order struct {
	ID            uint           `json:"id" gorm:"primaryKey"`
	OrderNo       string         `json:"order_no" gorm:"uniqueIndex;size:50"`
	UserID        uint           `json:"user_id" gorm:"index"`
	Type          int            `json:"type"` // 1:商品 2:课程
	Status        int            `json:"status" gorm:"default:0"` // 0:待支付 1:已支付 2:已发货 3:已完成 4:已取消
	TotalAmount   float64        `json:"total_amount" gorm:"type:decimal(10,2)"`
	PayAmount     float64        `json:"pay_amount" gorm:"type:decimal(10,2)"`
	PayType       int            `json:"pay_type"` // 1:微信支付
	PayTime       *time.Time     `json:"pay_time"`
	PayTradeNo    string         `json:"pay_trade_no" gorm:"size:100"`
	Remark        string         `json:"remark" gorm:"size:500"`
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `json:"-" gorm:"index"`
	
	// 关联
	Items []OrderItem `json:"items,omitempty"`
}

// OrderItem 订单项
type OrderItem struct {
	ID          uint    `json:"id" gorm:"primaryKey"`
	OrderID     uint    `json:"order_id" gorm:"index"`
	ProductID   *uint   `json:"product_id"`
	CourseID    *uint   `json:"course_id"`
	ProductName string  `json:"product_name" gorm:"size:200"`
	ProductImage string `json:"product_image" gorm:"size:500"`
	Price       float64 `json:"price" gorm:"type:decimal(10,2)"`
	Quantity    int     `json:"quantity"`
	TotalPrice  float64 `json:"total_price" gorm:"type:decimal(10,2)"`
}

// Admin 管理员模型
type Admin struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	Username  string    `json:"username" gorm:"uniqueIndex;size:50"`
	Password  string    `json:"-" gorm:"size:100"`
	Nickname  string    `json:"nickname" gorm:"size:100"`
	Avatar    string    `json:"avatar" gorm:"size:500"`
	Status    int       `json:"status" gorm:"default:1"`
	LastLogin *time.Time `json:"last_login"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
