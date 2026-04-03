package handlers

import (
	"strconv"
	"tea-backend/models"
	"tea-backend/utils"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// CourseHandler 课程处理器
type CourseHandler struct {
	db *gorm.DB
}

// NewCourseHandler 创建课程处理器
func NewCourseHandler(db *gorm.DB) *CourseHandler {
	return &CourseHandler{db: db}
}

// GetCourseList 获取课程列表
func (h *CourseHandler) GetCourseList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	categoryID, _ := strconv.Atoi(c.Query("category_id"))
	status := c.DefaultQuery("status", "1")
	keyword := c.Query("keyword")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}

	query := h.db.Model(&models.Course{})

	if categoryID > 0 {
		query = query.Where("category_id = ?", categoryID)
	}

	if status != "" {
		query = query.Where("status = ?", status)
	}

	if keyword != "" {
		query = query.Where("name LIKE ?", "%"+keyword+"%")
	}

	var total int64
	query.Count(&total)

	var courses []models.Course
	offset := (page - 1) * pageSize
	query.Preload("Category").
		Order("sort_order DESC, created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&courses)

	utils.Success(c, gin.H{
		"list":      courses,
		"total":     total,
		"page":      page,
		"page_size": pageSize,
	})
}

// GetCourseDetail 获取课程详情
func (h *CourseHandler) GetCourseDetail(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "课程ID错误")
		return
	}

	var course models.Course
	if err := h.db.Preload("Category").First(&course, id).Error; err != nil {
		utils.NotFound(c, "课程不存在")
		return
	}

	// 如果用户已登录，检查是否有访问权限
	userID, exists := c.Get("userID")
	var access *models.UserCourseAccess
	if exists {
		h.db.Where("user_id = ? AND course_id = ? AND remain_times > 0", userID, id).
			First(&access)
	}

	utils.Success(c, gin.H{
		"course": course,
		"access": access,
	})
}

// GetCourseCategoryList 获取课程分类列表
func (h *CourseHandler) GetCourseCategoryList(c *gin.Context) {
	var categories []models.CourseCategory
	h.db.Where("status = ?", 1).
		Order("sort_order DESC, created_at DESC").
		Find(&categories)

	utils.Success(c, categories)
}

// AccessCourse 访问课程内容（扣减次数）
func (h *CourseHandler) AccessCourse(c *gin.Context) {
	userID, _ := c.Get("userID")
	courseID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "课程ID错误")
		return
	}

	// 检查课程是否存在
	var course models.Course
	if err := h.db.First(&course, courseID).Error; err != nil {
		utils.NotFound(c, "课程不存在")
		return
	}

	// 检查用户是否有访问权限
	var access models.UserCourseAccess
	result := h.db.Where("user_id = ? AND course_id = ?", userID, courseID).First(&access)

	if result.Error != nil {
		utils.Error(c, utils.CodeForbidden, "您还没有购买此课程")
		return
	}

	// 检查有效期
	if access.ValidEndAt != nil && access.ValidEndAt.Before(time.Now()) {
		utils.Error(c, utils.CodeForbidden, "课程已过期")
		return
	}

	// 检查剩余次数
	if access.RemainTimes <= 0 {
		utils.Error(c, utils.CodeForbidden, "课程次数已用完")
		return
	}

	// 扣减次数
	access.RemainTimes--
	now := time.Now()
	access.LastAccessAt = &now
	if err := h.db.Save(&access).Error; err != nil {
		utils.ServerError(c, "访问课程失败")
		return
	}

	utils.Success(c, gin.H{
		"course":       course,
		"remain_times": access.RemainTimes,
	})
}

// CreateCourse 创建课程（管理员）
func (h *CourseHandler) CreateCourse(c *gin.Context) {
	var course models.Course
	if err := c.ShouldBindJSON(&course); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	if course.Name == "" {
		utils.BadRequest(c, "课程名称不能为空")
		return
	}

	if err := h.db.Create(&course).Error; err != nil {
		utils.ServerError(c, "创建课程失败")
		return
	}

	utils.Success(c, course)
}

// UpdateCourse 更新课程（管理员）
func (h *CourseHandler) UpdateCourse(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "课程ID错误")
		return
	}

	var course models.Course
	if err := h.db.First(&course, id).Error; err != nil {
		utils.NotFound(c, "课程不存在")
		return
	}

	var updateData models.Course
	if err := c.ShouldBindJSON(&updateData); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 更新字段
	if updateData.Name != "" {
		course.Name = updateData.Name
	}
	if updateData.CategoryID > 0 {
		course.CategoryID = updateData.CategoryID
	}
	if updateData.Description != "" {
		course.Description = updateData.Description
	}
	if updateData.Content != "" {
		course.Content = updateData.Content
	}
	if updateData.Price >= 0 {
		course.Price = updateData.Price
	}
	if updateData.AccessTimes > 0 {
		course.AccessTimes = updateData.AccessTimes
	}
	if updateData.ValidDays > 0 {
		course.ValidDays = updateData.ValidDays
	}
	if updateData.CoverImage != "" {
		course.CoverImage = updateData.CoverImage
	}
	if updateData.VideoURL != "" {
		course.VideoURL = updateData.VideoURL
	}
	if updateData.Duration > 0 {
		course.Duration = updateData.Duration
	}
	if updateData.Status >= 0 {
		course.Status = updateData.Status
	}

	if err := h.db.Save(&course).Error; err != nil {
		utils.ServerError(c, "更新课程失败")
		return
	}

	utils.Success(c, course)
}

// DeleteCourse 删除课程（管理员）
func (h *CourseHandler) DeleteCourse(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "课程ID错误")
		return
	}

	if err := h.db.Delete(&models.Course{}, id).Error; err != nil {
		utils.ServerError(c, "删除课程失败")
		return
	}

	utils.Success(c, nil)
}

// CreateCourseCategory 创建课程分类（管理员）
func (h *CourseHandler) CreateCourseCategory(c *gin.Context) {
	var category models.CourseCategory
	if err := c.ShouldBindJSON(&category); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	if category.Name == "" {
		utils.BadRequest(c, "分类名称不能为空")
		return
	}

	if err := h.db.Create(&category).Error; err != nil {
		utils.ServerError(c, "创建分类失败")
		return
	}

	utils.Success(c, category)
}

// UpdateCourseCategory 更新课程分类（管理员）
func (h *CourseHandler) UpdateCourseCategory(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "分类ID错误")
		return
	}

	var category models.CourseCategory
	if err := h.db.First(&category, id).Error; err != nil {
		utils.NotFound(c, "分类不存在")
		return
	}

	var updateData models.CourseCategory
	if err := c.ShouldBindJSON(&updateData); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	if updateData.Name != "" {
		category.Name = updateData.Name
	}
	if updateData.Icon != "" {
		category.Icon = updateData.Icon
	}
	if updateData.SortOrder >= 0 {
		category.SortOrder = updateData.SortOrder
	}
	if updateData.Status >= 0 {
		category.Status = updateData.Status
	}

	if err := h.db.Save(&category).Error; err != nil {
		utils.ServerError(c, "更新分类失败")
		return
	}

	utils.Success(c, category)
}

// DeleteCourseCategory 删除课程分类（管理员）
func (h *CourseHandler) DeleteCourseCategory(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "分类ID错误")
		return
	}

	// 检查是否有课程使用此分类
	var count int64
	h.db.Model(&models.Course{}).Where("category_id = ?", id).Count(&count)
	if count > 0 {
		utils.Error(c, utils.CodeBadRequest, "该分类下还有课程，无法删除")
		return
	}

	if err := h.db.Delete(&models.CourseCategory{}, id).Error; err != nil {
		utils.ServerError(c, "删除分类失败")
		return
	}

	utils.Success(c, nil)
}

// GetUserCourseAccesses 获取用户的课程访问权限（管理员）
func (h *CourseHandler) GetUserCourseAccesses(c *gin.Context) {
	userID, err := strconv.Atoi(c.Query("user_id"))
	if err != nil {
		utils.BadRequest(c, "用户ID错误")
		return
	}

	var accesses []models.UserCourseAccess
	h.db.Where("user_id = ?", userID).
		Preload("Course").
		Order("created_at DESC").
		Find(&accesses)

	utils.Success(c, accesses)
}

// AddCourseAccess 为用户添加课程访问权限（管理员）
func (h *CourseHandler) AddCourseAccess(c *gin.Context) {
	var req struct {
		UserID      uint `json:"user_id" binding:"required"`
		CourseID    uint `json:"course_id" binding:"required"`
		AccessTimes int  `json:"access_times" binding:"required,min=1"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 检查课程是否存在
	var course models.Course
	if err := h.db.First(&course, req.CourseID).Error; err != nil {
		utils.NotFound(c, "课程不存在")
		return
	}

	// 检查用户是否存在
	var user models.User
	if err := h.db.First(&user, req.UserID).Error; err != nil {
		utils.NotFound(c, "用户不存在")
		return
	}

	// 检查是否已有权限
	var existingAccess models.UserCourseAccess
	result := h.db.Where("user_id = ? AND course_id = ?", req.UserID, req.CourseID).First(&existingAccess)

	if result.Error == nil {
		// 已存在，增加次数
		existingAccess.RemainTimes += req.AccessTimes
		existingAccess.TotalTimes += req.AccessTimes
		if err := h.db.Save(&existingAccess).Error; err != nil {
			utils.ServerError(c, "更新权限失败")
			return
		}
		utils.Success(c, existingAccess)
		return
	}

	// 创建新权限
	validEndAt := time.Now().AddDate(0, 0, course.ValidDays)
	access := models.UserCourseAccess{
		UserID:       req.UserID,
		CourseID:     req.CourseID,
		RemainTimes:  req.AccessTimes,
		TotalTimes:   req.AccessTimes,
		ValidStartAt: &[]time.Time{time.Now()}[0],
		ValidEndAt:   &validEndAt,
	}

	if err := h.db.Create(&access).Error; err != nil {
		utils.ServerError(c, "创建权限失败")
		return
	}

	utils.Success(c, access)
}

// DeductCourseAccess 扣减用户课程次数（管理员）
func (h *CourseHandler) DeductCourseAccess(c *gin.Context) {
	var req struct {
		UserID   uint `json:"user_id" binding:"required"`
		CourseID uint `json:"course_id" binding:"required"`
		Times    int  `json:"times" binding:"required,min=1"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	var access models.UserCourseAccess
	if err := h.db.Where("user_id = ? AND course_id = ?", req.UserID, req.CourseID).First(&access).Error; err != nil {
		utils.NotFound(c, "用户没有该课程的访问权限")
		return
	}

	if access.RemainTimes < req.Times {
		utils.Error(c, utils.CodeBadRequest, "剩余次数不足")
		return
	}

	access.RemainTimes -= req.Times
	if err := h.db.Save(&access).Error; err != nil {
		utils.ServerError(c, "扣减次数失败")
		return
	}

	utils.Success(c, gin.H{
		"remain_times": access.RemainTimes,
	})
}
