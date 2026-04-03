package handlers

import (
	"strconv"
	"tea-backend/models"
	"tea-backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// ProductHandler 商品处理器
type ProductHandler struct {
	db *gorm.DB
}

// NewProductHandler 创建商品处理器
func NewProductHandler(db *gorm.DB) *ProductHandler {
	return &ProductHandler{db: db}
}

// GetProductList 获取商品列表
func (h *ProductHandler) GetProductList(c *gin.Context) {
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

	query := h.db.Model(&models.Product{})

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

	var products []models.Product
	offset := (page - 1) * pageSize
	query.Preload("Category").
		Order("sort_order DESC, created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&products)

	utils.Success(c, gin.H{
		"list":      products,
		"total":     total,
		"page":      page,
		"page_size": pageSize,
	})
}

// GetProductDetail 获取商品详情
func (h *ProductHandler) GetProductDetail(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "商品ID错误")
		return
	}

	var product models.Product
	if err := h.db.Preload("Category").First(&product, id).Error; err != nil {
		utils.NotFound(c, "商品不存在")
		return
	}

	utils.Success(c, product)
}

// GetCategoryList 获取分类列表
func (h *ProductHandler) GetCategoryList(c *gin.Context) {
	var categories []models.ProductCategory
	h.db.Where("status = ?", 1).
		Order("sort_order DESC, created_at DESC").
		Find(&categories)

	utils.Success(c, categories)
}

// CreateProduct 创建商品（管理员）
func (h *ProductHandler) CreateProduct(c *gin.Context) {
	var product models.Product
	if err := c.ShouldBindJSON(&product); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	if product.Name == "" {
		utils.BadRequest(c, "商品名称不能为空")
		return
	}

	if err := h.db.Create(&product).Error; err != nil {
		utils.ServerError(c, "创建商品失败")
		return
	}

	utils.Success(c, product)
}

// UpdateProduct 更新商品（管理员）
func (h *ProductHandler) UpdateProduct(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "商品ID错误")
		return
	}

	var product models.Product
	if err := h.db.First(&product, id).Error; err != nil {
		utils.NotFound(c, "商品不存在")
		return
	}

	var updateData models.Product
	if err := c.ShouldBindJSON(&updateData); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	// 更新字段
	if updateData.Name != "" {
		product.Name = updateData.Name
	}
	if updateData.CategoryID > 0 {
		product.CategoryID = updateData.CategoryID
	}
	if updateData.Description != "" {
		product.Description = updateData.Description
	}
	if updateData.Content != "" {
		product.Content = updateData.Content
	}
	if updateData.Price >= 0 {
		product.Price = updateData.Price
	}
	if updateData.OriginPrice >= 0 {
		product.OriginPrice = updateData.OriginPrice
	}
	if updateData.Stock >= 0 {
		product.Stock = updateData.Stock
	}
	if updateData.Images != "" {
		product.Images = updateData.Images
	}
	if updateData.CoverImage != "" {
		product.CoverImage = updateData.CoverImage
	}
	if updateData.Weight != "" {
		product.Weight = updateData.Weight
	}
	if updateData.Origin != "" {
		product.Origin = updateData.Origin
	}
	if updateData.Status >= 0 {
		product.Status = updateData.Status
	}

	if err := h.db.Save(&product).Error; err != nil {
		utils.ServerError(c, "更新商品失败")
		return
	}

	utils.Success(c, product)
}

// DeleteProduct 删除商品（管理员）
func (h *ProductHandler) DeleteProduct(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "商品ID错误")
		return
	}

	if err := h.db.Delete(&models.Product{}, id).Error; err != nil {
		utils.ServerError(c, "删除商品失败")
		return
	}

	utils.Success(c, nil)
}

// CreateCategory 创建分类（管理员）
func (h *ProductHandler) CreateCategory(c *gin.Context) {
	var category models.ProductCategory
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

// UpdateCategory 更新分类（管理员）
func (h *ProductHandler) UpdateCategory(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "分类ID错误")
		return
	}

	var category models.ProductCategory
	if err := h.db.First(&category, id).Error; err != nil {
		utils.NotFound(c, "分类不存在")
		return
	}

	var updateData models.ProductCategory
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

// DeleteCategory 删除分类（管理员）
func (h *ProductHandler) DeleteCategory(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		utils.BadRequest(c, "分类ID错误")
		return
	}

	// 检查是否有商品使用此分类
	var count int64
	h.db.Model(&models.Product{}).Where("category_id = ?", id).Count(&count)
	if count > 0 {
		utils.Error(c, utils.CodeBadRequest, "该分类下还有商品，无法删除")
		return
	}

	if err := h.db.Delete(&models.ProductCategory{}, id).Error; err != nil {
		utils.ServerError(c, "删除分类失败")
		return
	}

	utils.Success(c, nil)
}
