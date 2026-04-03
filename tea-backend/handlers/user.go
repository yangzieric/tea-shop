package handlers

import (
	"encoding/json"
	"fmt"
	"tea-backend/config"
	"tea-backend/models"
	"tea-backend/utils"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/silenceper/wechat/v2/miniprogram/auth"
	"gorm.io/gorm"
)

// UserHandler 用户处理器
type UserHandler struct {
	db *gorm.DB
}

// NewUserHandler 创建用户处理器
func NewUserHandler(db *gorm.DB) *UserHandler {
	return &UserHandler{db: db}
}

// WechatLoginRequest 微信登录请求
type WechatLoginRequest struct {
	Code      string `json:"code" binding:"required"`
	Nickname  string `json:"nickname"`
	Avatar    string `json:"avatar"`
}

// BindPhoneRequest 绑定手机号请求
type BindPhoneRequest struct {
	EncryptedData string `json:"encrypted_data" binding:"required"`
	IV            string `json:"iv" binding:"required"`
}

// UpdateUserRequest 更新用户信息请求
type UpdateUserRequest struct {
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Phone    string `json:"phone"`
}

// WechatLogin 微信小程序登录
func (h *UserHandler) WechatLogin(c *gin.Context) {
	var req WechatLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 调用微信接口获取openid
	miniProgram := config.GetMiniProgram()
	authResult, err := miniProgram.GetAuth().Code2Session(req.Code)
	if err != nil {
		utils.Error(c, utils.CodeError, "微信登录失败: "+err.Error())
		return
	}

	if authResult.ErrCode != 0 {
		utils.Error(c, utils.CodeError, fmt.Sprintf("微信登录失败: %s", authResult.ErrMsg))
		return
	}

	// 查询或创建用户
	var user models.User
	result := h.db.Where("open_id = ?", authResult.OpenID).First(&user)

	if result.Error == gorm.ErrRecordNotFound {
		// 创建新用户
		user = models.User{
			OpenID:   authResult.OpenID,
			UnionID:  authResult.UnionID,
			Nickname: req.Nickname,
			Avatar:   req.Avatar,
			Status:   1,
		}
		if err := h.db.Create(&user).Error; err != nil {
			utils.ServerError(c, "创建用户失败")
			return
		}
	} else if result.Error != nil {
		utils.ServerError(c, "查询用户失败")
		return
	} else {
		// 更新用户信息
		if req.Nickname != "" {
			user.Nickname = req.Nickname
		}
		if req.Avatar != "" {
			user.Avatar = req.Avatar
		}
		now := time.Now()
		user.LastLoginAt = &now
		h.db.Save(&user)
	}

	// 生成JWT令牌
	token, err := utils.GenerateToken(user.ID, user.OpenID, "user")
	if err != nil {
		utils.ServerError(c, "生成令牌失败")
		return
	}

	// 检查是否需要绑定手机号
	needBindPhone := user.Phone == ""

	utils.Success(c, gin.H{
		"token":           token,
		"user":            user,
		"need_bind_phone": needBindPhone,
	})
}

// BindPhone 绑定手机号
func (h *UserHandler) BindPhone(c *gin.Context) {
	userID, _ := c.Get("userID")
	
	var req BindPhoneRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 获取微信用户信息（需要session_key）
	// 这里简化处理，实际应该从缓存或数据库获取session_key
	// 然后解密手机号数据

	// 简化版本：直接接收手机号（实际应该解密微信加密数据）
	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		utils.NotFound(c, "用户不存在")
		return
	}

	// TODO: 解密微信加密数据获取手机号
	// 这里使用模拟数据演示
	phone := decryptPhoneData(req.EncryptedData, req.IV)
	if phone == "" {
		utils.Error(c, utils.CodeBadRequest, "手机号解密失败")
		return
	}

	user.Phone = phone
	if err := h.db.Save(&user).Error; err != nil {
		utils.ServerError(c, "绑定手机号失败")
		return
	}

	utils.Success(c, gin.H{
		"phone": phone,
	})
}

// GetUserInfo 获取用户信息
func (h *UserHandler) GetUserInfo(c *gin.Context) {
	userID, _ := c.Get("userID")

	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		utils.NotFound(c, "用户不存在")
		return
	}

	// 获取用户的课程访问权限
	var accesses []models.UserCourseAccess
	h.db.Where("user_id = ?", userID).Preload("Course").Find(&accesses)

	utils.Success(c, gin.H{
		"user":            user,
		"course_accesses": accesses,
	})
}

// UpdateUserInfo 更新用户信息
func (h *UserHandler) UpdateUserInfo(c *gin.Context) {
	userID, _ := c.Get("userID")

	var req UpdateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		utils.NotFound(c, "用户不存在")
		return
	}

	if req.Nickname != "" {
		user.Nickname = req.Nickname
	}
	if req.Avatar != "" {
		user.Avatar = req.Avatar
	}
	if req.Phone != "" {
		user.Phone = req.Phone
	}

	if err := h.db.Save(&user).Error; err != nil {
		utils.ServerError(c, "更新失败")
		return
	}

	utils.Success(c, user)
}

// GetMyCourses 获取我的课程
func (h *UserHandler) GetMyCourses(c *gin.Context) {
	userID, _ := c.Get("userID")

	var accesses []models.UserCourseAccess
	h.db.Where("user_id = ? AND remain_times > 0", userID).
		Preload("Course", func(db *gorm.DB) *gorm.DB {
			return db.Select("id, name, cover_image, duration, description")
		}).
		Order("created_at DESC").
		Find(&accesses)

	utils.Success(c, accesses)
}

// decryptPhoneData 解密手机号数据（简化版）
func decryptPhoneData(encryptedData, iv string) string {
	// TODO: 实现微信加密数据解密
	// 需要使用session_key和微信提供的解密算法
	// 这里返回模拟数据
	return "13800138000"
}

// GetPhoneByCode 通过code获取手机号（新版本微信小程序）
func (h *UserHandler) GetPhoneByCode(c *gin.Context) {
	userID, _ := c.Get("userID")
	
	code := c.Query("code")
	if code == "" {
		utils.BadRequest(c, "code不能为空")
		return
	}

	miniProgram := config.GetMiniProgram()
	
	// 使用code获取手机号
	// 注意：这里需要实现获取access_token和调用phonenumber/getPhoneNumber接口
	// 简化处理
	phoneNumber, err := getPhoneNumber(miniProgram, code)
	if err != nil {
		utils.Error(c, utils.CodeError, "获取手机号失败: "+err.Error())
		return
	}

	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		utils.NotFound(c, "用户不存在")
		return
	}

	user.Phone = phoneNumber
	if err := h.db.Save(&user).Error; err != nil {
		utils.ServerError(c, "绑定手机号失败")
		return
	}

	utils.Success(c, gin.H{
		"phone": phoneNumber,
	})
}

// getPhoneNumber 调用微信接口获取手机号
func getPhoneNumber(miniProgram *miniprogram.MiniProgram, code string) (string, error) {
	// TODO: 实现调用微信phonenumber/getPhoneNumber接口
	// 需要先用access_token调用接口
	return "13800138000", nil
}
