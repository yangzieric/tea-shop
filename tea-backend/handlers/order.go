package handlers

import (
	"fmt"
	"strconv"
	"tea-backend/models"
	"tea-backend/utils"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// OrderHandler 订单处理器
type OrderHandler struct {
	db *gorm.DB
}

// NewOrderHandler 创建订单处理器
func NewOrderHandler(db *gorm.DB) *OrderHandler {
	return &OrderHandler{db: db}
}

// CreateOrderRequest 创建订单请求
type CreateOrderRequest struct {
	Type        int                 `json:"type" binding:"required,oneof=1 2"` // 1:商品 2:课程
	Items       []OrderItemRequest  `json:"items" binding:"required,min=1"`
	Remark      string              `json:"remark"`
}

// OrderItemRequest 订单项请求
type OrderItemRequest struct {
	ProductID uint `json:"product_id"`
	CourseID  uint `json:"course_id"`
	Quantity  int  `json:"quantity"`
}

// CreateOrder 创建订单
func (h *OrderHandler) CreateOrder(c *gin.Context) {
	userID, _ := c.Get("userID")
	
	var req CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 生成订单号
	orderNo := generateOrderNo()

	var orderItems []models.OrderItem
	var totalAmount float64

	// 验证商品/课程并计算价格
	for _, item := range req.Items {
		if req.Type == 1 {
			// 商品订单
			if item.ProductID == 0 {
				utils.BadRequest(c, "商品ID不能为空")
				return
			}

			var product models.Product
			if err := h.db.First(&product, item.ProductID).Error; err != nil {
				utils.NotFound(c, fmt.Sprintf("商品不存在: %d", item.ProductID))
				return
			}

			if product.Status != 1 {
				utils.Error(c, utils.CodeBadRequest, fmt.Sprintf("商品已下架: %s", product.Name))
				return
			}

			if product.Stock < item.Quantity {
				utils.Error(c, utils.CodeBadRequest, fmt.Sprintf("商品库存不足: %s", product.Name))
				return
			}

			itemTotal := product.Price * float64(item.Quantity)
			totalAmount += itemTotal

			orderItems = append(orderItems, models.OrderItem{
				ProductID:    &item.ProductID,
				ProductName:  product.Name,
				ProductImage: product.CoverImage,
				Price:        product.Price,
				Quantity:     item.Quantity,
				TotalPrice:   itemTotal,
			})
		} else {
			// 课程订单
			if item.CourseID == 0 {
				utils.BadRequest(c, "课程ID不能为空")
				return
			}

			var course models.Course
			if err := h.db.First(&course, item.CourseID).Error; err != nil {
				utils.NotFound(c, fmt.Sprintf("课程不存在: %d", item.CourseID))
				return
			}

			if course.Status != 1 {
				utils.Error(c, utils.CodeBadRequest, fmt.Sprintf("课程已下架: %s", course.Name))
				return
			}

			itemTotal := course.Price * float64(item.Quantity)
			totalAmount += itemTotal

			orderItems = append(orderItems, models.OrderItem{
				CourseID:     &item.CourseID,
				ProductName:  course.Name,
				ProductImage: course.CoverImage,
				Price:        course.Price,
				Quantity:     item.Quantity,
				TotalPrice:   itemTotal,
			})
		}
	}

	// 创建订单
	order := models.Order{
		OrderNo:     orderNo,
		UserID:      userID.(uint),
		Type:        req.Type,
		Status:      0, // 待支付
		TotalAmount: totalAmount,
		PayAmount:   totalAmount,
		Remark:      req.Remark,
	}

	// 事务处理
	err := h.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&order).Error; err != nil {
			return err
		}

		// 设置订单项的订单ID
		for i := range orderItems {
			orderItems[i].OrderID = order.ID
		}

		if err := tx.Create(&orderItems).Error; err != nil {
			return err
		}

		// 如果是商品订单，扣减库存
		if req.Type == 1 {
			for _, item := range req.Items {
				if err := tx.Model(&models.Product{}).
					Where("id = ?", item.ProductID).
					UpdateColumn("stock", gorm.Expr("stock - ?", item.Quantity)).Error; err != nil {
					return err
				}
			}
		}

		return nil
	})

	if err != nil {
		utils.ServerError(c, "创建订单失败")
		return
	}

	// 加载订单项
	h.db.Preload("Items").First(&order, order.ID)

	utils.Success(c, order)
}

// GetOrderList 获取订单列表
func (h *OrderHandler) GetOrderList(c *gin.Context) {
	userID, _ := c.Get("userID")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	status := c.Query("status")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}

	query := h.db.Model(&models.Order{}).Where("user_id = ?", userID)

	if status != "" {
		query = query.Where("status = ?", status)
	}

	var total int64
	query.Count(&total)

	var orders []models.Order
	offset := (page - 1) * pageSize
	query.Preload("Items").
		Order("created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&orders)

	utils.Success(c, gin.H{
		"list":      orders,
		"total":     total,
		"page":      page,
		"page_size": pageSize,
	})
}

// GetOrderDetail 获取订单详情
func (h *OrderHandler) GetOrderDetail(c *gin.Context) {
	userID, _ := c.Get("userID")
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "订单ID错误")
		return
	}

	var order models.Order
	if err := h.db.Where("id = ? AND user_id = ?", id, userID).
		Preload("Items").
		First(&order).Error; err != nil {
		utils.NotFound(c, "订单不存在")
		return
	}

	utils.Success(c, order)
}

// CancelOrder 取消订单
func (h *OrderHandler) CancelOrder(c *gin.Context) {
	userID, _ := c.Get("userID")
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "订单ID错误")
		return
	}

	var order models.Order
	if err := h.db.Where("id = ? AND user_id = ?", id, userID).First(&order).Error; err != nil {
		utils.NotFound(c, "订单不存在")
		return
	}

	if order.Status != 0 {
		utils.Error(c, utils.CodeBadRequest, "订单状态不允许取消")
		return
	}

	// 恢复库存
	err = h.db.Transaction(func(tx *gorm.DB) error {
		// 恢复商品库存
		if order.Type == 1 {
			var items []models.OrderItem
			tx.Where("order_id = ?", order.ID).Find(&items)
			for _, item := range items {
				if item.ProductID != nil {
					tx.Model(&models.Product{}).
						Where("id = ?", *item.ProductID).
						UpdateColumn("stock", gorm.Expr("stock + ?", item.Quantity))
				}
			}
		}

		// 更新订单状态
		order.Status = 4 // 已取消
		return tx.Save(&order).Error
	})

	if err != nil {
		utils.ServerError(c, "取消订单失败")
		return
	}

	utils.Success(c, nil)
}

// PayOrder 支付订单（模拟）
func (h *OrderHandler) PayOrder(c *gin.Context) {
	userID, _ := c.Get("userID")
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "订单ID错误")
		return
	}

	var order models.Order
	if err := h.db.Where("id = ? AND user_id = ?", id, userID).First(&order).Error; err != nil {
		utils.NotFound(c, "订单不存在")
		return
	}

	if order.Status != 0 {
		utils.Error(c, utils.CodeBadRequest, "订单状态不允许支付")
		return
	}

	// TODO: 调用微信支付接口
	// 这里模拟支付成功

	now := time.Now()
	order.Status = 1 // 已支付
	order.PayTime = &now
	order.PayType = 1 // 微信支付
	order.PayTradeNo = generateOrderNo()

	if err := h.db.Save(&order).Error; err != nil {
		utils.ServerError(c, "支付失败")
		return
	}

	// 如果是课程订单，给用户添加课程访问权限
	if order.Type == 2 {
		h.grantCourseAccess(order.ID, userID.(uint))
	}

	utils.Success(c, order)
}

// grantCourseAccess 授予课程访问权限
func (h *OrderHandler) grantCourseAccess(orderID uint, userID uint) {
	var items []models.OrderItem
	h.db.Where("order_id = ?", orderID).Find(&items)

	for _, item := range items {
		if item.CourseID != nil {
			var course models.Course
			if err := h.db.First(&course, *item.CourseID).Error; err != nil {
				continue
			}

			// 检查是否已有权限
			var access models.UserCourseAccess
			result := h.db.Where("user_id = ? AND course_id = ?", userID, *item.CourseID).First(&access)

			accessTimes := course.AccessTimes * item.Quantity
			validEndAt := time.Now().AddDate(0, 0, course.ValidDays)

			if result.Error == nil {
				// 已存在，增加次数
				access.RemainTimes += accessTimes
				access.TotalTimes += accessTimes
				h.db.Save(&access)
			} else {
				// 创建新权限
				newAccess := models.UserCourseAccess{
					UserID:       userID,
					CourseID:     *item.CourseID,
					RemainTimes:  accessTimes,
					TotalTimes:   accessTimes,
					ValidStartAt: &[]time.Time{time.Now()}[0],
					ValidEndAt:   &validEndAt,
				}
				h.db.Create(&newAccess)
			}
		}
	}
}

// generateOrderNo 生成订单号
func generateOrderNo() string {
	return fmt.Sprintf("%s%s", time.Now().Format("20060102150405"), uuid.New().String()[:8])
}

// AdminGetOrderList 管理员获取订单列表
func (h *OrderHandler) AdminGetOrderList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	status := c.Query("status")
	orderNo := c.Query("order_no")
	userID := c.Query("user_id")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}

	query := h.db.Model(&models.Order{})

	if status != "" {
		query = query.Where("status = ?", status)
	}
	if orderNo != "" {
		query = query.Where("order_no LIKE ?", "%"+orderNo+"%")
	}
	if userID != "" {
		query = query.Where("user_id = ?", userID)
	}

	var total int64
	query.Count(&total)

	var orders []models.Order
	offset := (page - 1) * pageSize
	query.Preload("Items").
		Order("created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&orders)

	utils.Success(c, gin.H{
		"list":      orders,
		"total":     total,
		"page":      page,
		"page_size": pageSize,
	})
}

// AdminUpdateOrderStatus 管理员更新订单状态
func (h *OrderHandler) AdminUpdateOrderStatus(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "订单ID错误")
		return
	}

	var req struct {
		Status int `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	var order models.Order
	if err := h.db.First(&order, id).Error; err != nil {
		utils.NotFound(c, "订单不存在")
		return
	}

	order.Status = req.Status
	if req.Status == 1 {
		now := time.Now()
		order.PayTime = &now
	}

	if err := h.db.Save(&order).Error; err != nil {
		utils.ServerError(c, "更新订单状态失败")
		return
	}

	utils.Success(c, order)
}
