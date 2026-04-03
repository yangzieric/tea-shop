package handlers

import (
	"fmt"
	"os"
	"path/filepath"
	"tea-backend/utils"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// UploadHandler 上传处理器
type UploadHandler struct {
	uploadPath string
}

// NewUploadHandler 创建上传处理器
func NewUploadHandler() *UploadHandler {
	uploadPath := os.Getenv("UPLOAD_PATH")
	if uploadPath == "" {
		uploadPath = "./uploads"
	}
	
	// 确保上传目录存在
	os.MkdirAll(uploadPath, os.ModePerm)
	os.MkdirAll(filepath.Join(uploadPath, "images"), os.ModePerm)
	
	return &UploadHandler{uploadPath: uploadPath}
}

// UploadImage 上传图片
func (h *UploadHandler) UploadImage(c *gin.Context) {
	// 获取上传的文件
	file, err := c.FormFile("file")
	if err != nil {
		utils.BadRequest(c, "请选择要上传的文件")
		return
	}

	// 检查文件类型
	allowedTypes := map[string]bool{
		"image/jpeg": true,
		"image/jpg":  true,
		"image/png":  true,
		"image/gif":  true,
		"image/webp": true,
	}

	if !allowedTypes[file.Header.Get("Content-Type")] {
		utils.BadRequest(c, "只允许上传图片文件(jpg, png, gif, webp)")
		return
	}

	// 检查文件大小（默认10MB）
	maxSize := int64(10 * 1024 * 1024)
	if maxSizeStr := os.Getenv("MAX_UPLOAD_SIZE"); maxSizeStr != "" {
		if size, err := fmt.Sscanf(maxSizeStr, "%d", &maxSize); err == nil {
			maxSize = int64(size) * 1024 * 1024
		}
	}

	if file.Size > maxSize {
		utils.BadRequest(c, fmt.Sprintf("文件大小不能超过%dMB", maxSize/(1024*1024)))
		return
	}

	// 生成文件名
	ext := filepath.Ext(file.Filename)
	filename := fmt.Sprintf("%s%s", uuid.New().String(), ext)
	
	// 按日期创建子目录
	dateDir := time.Now().Format("20060102")
	saveDir := filepath.Join(h.uploadPath, "images", dateDir)
	os.MkdirAll(saveDir, os.ModePerm)
	
	savePath := filepath.Join(saveDir, filename)
	
	// 保存文件
	if err := c.SaveUploadedFile(file, savePath); err != nil {
		utils.ServerError(c, "保存文件失败")
		return
	}

	// 生成访问URL
	fileURL := fmt.Sprintf("/uploads/images/%s/%s", dateDir, filename)

	utils.Success(c, gin.H{
		"url":      fileURL,
		"filename": filename,
		"size":     file.Size,
	})
}

// UploadMultipleImages 上传多张图片
func (h *UploadHandler) UploadMultipleImages(c *gin.Context) {
	form, err := c.MultipartForm()
	if err != nil {
		utils.BadRequest(c, "获取表单失败")
		return
	}

	files := form.File["files"]
	if len(files) == 0 {
		utils.BadRequest(c, "请选择要上传的文件")
		return
	}

	// 限制最多上传10张
	if len(files) > 10 {
		utils.BadRequest(c, "最多一次上传10张图片")
		return
	}

	var uploadedFiles []gin.H

	for _, file := range files {
		// 检查文件类型
		allowedTypes := map[string]bool{
			"image/jpeg": true,
			"image/jpg":  true,
			"image/png":  true,
			"image/gif":  true,
			"image/webp": true,
		}

		if !allowedTypes[file.Header.Get("Content-Type")] {
			continue
		}

		// 生成文件名
		ext := filepath.Ext(file.Filename)
		filename := fmt.Sprintf("%s%s", uuid.New().String(), ext)
		
		// 按日期创建子目录
		dateDir := time.Now().Format("20060102")
		saveDir := filepath.Join(h.uploadPath, "images", dateDir)
		os.MkdirAll(saveDir, os.ModePerm)
		
		savePath := filepath.Join(saveDir, filename)
		
		// 保存文件
		if err := c.SaveUploadedFile(file, savePath); err != nil {
			continue
		}

		// 生成访问URL
		fileURL := fmt.Sprintf("/uploads/images/%s/%s", dateDir, filename)
		
		uploadedFiles = append(uploadedFiles, gin.H{
			"url":      fileURL,
			"filename": filename,
			"size":     file.Size,
		})
	}

	utils.Success(c, gin.H{
		"files": uploadedFiles,
		"count": len(uploadedFiles),
	})
}
