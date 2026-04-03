package handlers

import (
	"tea-backend/models"
	"tea-backend/utils"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// AdminHandler 管理员处理器
type AdminHandler struct {
	db *gorm.DB
}

// NewAdminHandler 创建管理员处理器
func NewAdminHandler(db *gorm.DB) *AdminHandler {
	return &AdminHandler{db: db}
}

// AdminLoginRequest 管理员登录请求
type AdminLoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

// CreateAdminRequest 创建管理员请求
type CreateAdminRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required,min=6"`
	Nickname string `json:"nickname"`
}

// AdminLogin 管理员登录
func (h *AdminHandler) AdminLogin(c *gin.Context) {
	var req AdminLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	var admin models.Admin
	if err := h.db.Where("username = ? AND status = 1", req.Username).First(&admin).Error; err != nil {
		utils.Error(c, utils.CodeUnauthorized, "用户名或密码错误")
		return
	}

	// 验证密码
	if err := bcrypt.CompareHashAndPassword([]byte(admin.Password), []byte(req.Password)); err != nil {
		utils.Error(c, utils.CodeUnauthorized, "用户名或密码错误")
		return
	}

	// 更新最后登录时间
	now := time.Now()
	admin.LastLogin = &now
	h.db.Save(&admin)

	// 生成JWT令牌
	token, err := utils.GenerateToken(admin.ID, admin.Username, "admin")
	if err != nil {
		utils.ServerError(c, "生成令牌失败")
		return
	}

	utils.Success(c, gin.H{
		"token": token,
		"admin": gin.H{
			"id":       admin.ID,
			"username": admin.Username,
			"nickname": admin.Nickname,
			"avatar":   admin.Avatar,
		},
	})
}

// GetAdminInfo 获取管理员信息
func (h *AdminHandler) GetAdminInfo(c *gin.Context) {
	userID, _ := c.Get("userID")

	var admin models.Admin
	if err := h.db.First(&admin, userID).Error; err != nil {
		utils.NotFound(c, "管理员不存在")
		return
	}

	utils.Success(c, gin.H{
		"id":        admin.ID,
		"username":  admin.Username,
		"nickname":  admin.Nickname,
		"avatar":    admin.Avatar,
		"last_login": admin.LastLogin,
	})
}

// CreateAdmin 创建管理员
func (h *AdminHandler) CreateAdmin(c *gin.Context) {
	var req CreateAdminRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 检查用户名是否已存在
	var existingAdmin models.Admin
	if err := h.db.Where("username = ?", req.Username).First(&existingAdmin).Error; err == nil {
		utils.Error(c, utils.CodeAlreadyExists, "用户名已存在")
		return
	}

	// 加密密码
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		utils.ServerError(c, "密码加密失败")
		return
	}

	admin := models.Admin{
		Username: req.Username,
		Password: string(hashedPassword),
		Nickname: req.Nickname,
		Status:   1,
	}

	if err := h.db.Create(&admin).Error; err != nil {
		utils.ServerError(c, "创建管理员失败")
		return
	}

	utils.Success(c, gin.H{
		"id":       admin.ID,
		"username": admin.Username,
		"nickname": admin.Nickname,
	})
}

// UpdateAdminPassword 更新管理员密码
func (h *AdminHandler) UpdateAdminPassword(c *gin.Context) {
	userID, _ := c.Get("userID")

	var req struct {
		OldPassword string `json:"old_password" binding:"required"`
		NewPassword string `json:"new_password" binding:"required,min=6"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	var admin models.Admin
	if err := h.db.First(&admin, userID).Error; err != nil {
		utils.NotFound(c, "管理员不存在")
		return
	}

	// 验证旧密码
	if err := bcrypt.CompareHashAndPassword([]byte(admin.Password), []byte(req.OldPassword)); err != nil {
		utils.Error(c, utils.CodeBadRequest, "原密码错误")
		return
	}

	// 加密新密码
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		utils.ServerError(c, "密码加密失败")
		return
	}

	admin.Password = string(hashedPassword)
	if err := h.db.Save(&admin).Error; err != nil {
		utils.ServerError(c, "更新密码失败")
		return
	}

	utils.Success(c, nil)
}

// GetDashboardStats 获取仪表盘统计数据
func (h *AdminHandler) GetDashboardStats(c *gin.Context) {
	// 用户统计
	var userCount int64
	h.db.Model(&models.User{}).Count(&userCount)

	// 今日新增用户
	var todayUserCount int64
	today := time.Now().Format("2006-01-02")
	h.db.Model(&models.User{}).Where("DATE(created_at) = ?", today).Count(&todayUserCount)

	// 商品统计
	var productCount int64
	h.db.Model(&models.Product{}).Count(&productCount)

	// 课程统计
	var courseCount int64
	h.db.Model(&models.Course{}).Count(&courseCount)

	// 订单统计
	var orderCount int64
	var orderTotalAmount float64
	h.db.Model(&models.Order{}).Where("status = ?", 1).Count(&orderCount)
	h.db.Model(&models.Order{}).Where("status = ?", 1).Select("COALESCE(SUM(pay_amount), 0)").Scan(&orderTotalAmount)

	// 今日订单
	var todayOrderCount int64
	var todayOrderAmount float64
	h.db.Model(&models.Order{}).Where("status = ? AND DATE(created_at) = ?", 1, today).Count(&todayOrderCount)
	h.db.Model(&models.Order{}).Where("status = ? AND DATE(created_at) = ?", 1, today).Select("COALESCE(SUM(pay_amount), 0)").Scan(&todayOrderAmount)

	utils.Success(c, gin.H{
		"user_count":          userCount,
		"today_user_count":    todayUserCount,
		"product_count":       productCount,
		"course_count":        courseCount,
		"order_count":         orderCount,
		"order_total_amount":  orderTotalAmount,
		"today_order_count":   todayOrderCount,
		"today_order_amount":  todayOrderAmount,
	})
}

// GetUserList 获取用户列表
func (h *AdminHandler) GetUserList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	keyword := c.Query("keyword")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}

	query := h.db.Model(&models.User{})

	if keyword != "" {
		query = query.Where("nickname LIKE ? OR phone LIKE ?", "%"+keyword+"%", "%"+keyword+"%")
	}

	var total int64
	query.Count(&total)

	var users []models.User
	offset := (page - 1) * pageSize
	query.Order("created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&users)

	utils.Success(c, gin.H{
		"list":      users,
		"total":     total,
		"page":      page,
		"page_size": pageSize,
	})
}

// UpdateUserStatus 更新用户状态
func (h *AdminHandler) UpdateUserStatus(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "用户ID错误")
		return
	}

	var req struct {
		Status int `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	var user models.User
	if err := h.db.First(&user, id).Error; err != nil {
		utils.NotFound(c, "用户不存在")
		return
	}

	user.Status = req.Status
	if err := h.db.Save(&user).Error; err != nil {
		utils.ServerError(c, "更新用户状态失败")
		return
	}

	utils.Success(c, user)
}
