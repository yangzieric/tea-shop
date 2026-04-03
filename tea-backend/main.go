package main

import (
	"log"
	"os"
	"tea-backend/config"
	"tea-backend/handlers"
	"tea-backend/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// 加载环境变量
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found, using system environment variables")
	}

	// 设置运行模式
	if os.Getenv("ENV") == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// 初始化数据库
	db, err := config.InitDB()
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// 自动迁移
	if err := config.AutoMigrate(); err != nil {
		log.Fatal("Failed to migrate database:", err)
	}

	// 初始化Redis
	_, err = config.InitRedis()
	if err != nil {
		log.Println("Warning: Failed to connect to Redis:", err)
	}

	// 初始化微信
	config.InitWechat()

	// 创建处理器
	userHandler := handlers.NewUserHandler(db)
	productHandler := handlers.NewProductHandler(db)
	courseHandler := handlers.NewCourseHandler(db)
	orderHandler := handlers.NewOrderHandler(db)
	adminHandler := handlers.NewAdminHandler(db)
	uploadHandler := handlers.NewUploadHandler()

	// 创建路由
	r := gin.Default()

	// 配置CORS
	corsConfig := cors.DefaultConfig()
	corsConfig.AllowOrigins = []string{"*"}
	corsConfig.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	corsConfig.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization"}
	r.Use(cors.New(corsConfig))

	// 静态文件服务
	r.Static("/uploads", "./uploads")

	// API路由组
	api := r.Group("/api")
	{
		// 公开路由
		api.POST("/login", userHandler.WechatLogin)
		api.POST("/admin/login", adminHandler.AdminLogin)

		// 需要登录的路由
		auth := api.Group("/")
		auth.Use(middleware.Auth())
		{
			// 用户相关
			auth.GET("/user/info", userHandler.GetUserInfo)
			auth.PUT("/user/info", userHandler.UpdateUserInfo)
			auth.POST("/user/bind-phone", userHandler.BindPhone)
			auth.GET("/user/phone", userHandler.GetPhoneByCode)
			auth.GET("/user/courses", userHandler.GetMyCourses)

			// 商品相关
			auth.GET("/products", productHandler.GetProductList)
			auth.GET("/products/:id", productHandler.GetProductDetail)
			auth.GET("/product-categories", productHandler.GetCategoryList)

			// 课程相关
			auth.GET("/courses", courseHandler.GetCourseList)
			auth.GET("/courses/:id", courseHandler.GetCourseDetail)
			auth.GET("/course-categories", courseHandler.GetCourseCategoryList)
			auth.POST("/courses/:id/access", courseHandler.AccessCourse)

			// 订单相关
			auth.POST("/orders", orderHandler.CreateOrder)
			auth.GET("/orders", orderHandler.GetOrderList)
			auth.GET("/orders/:id", orderHandler.GetOrderDetail)
			auth.PUT("/orders/:id/cancel", orderHandler.CancelOrder)
			auth.POST("/orders/:id/pay", orderHandler.PayOrder)
		}

		// 管理员路由
		admin := api.Group("/admin")
		admin.Use(middleware.AdminAuth())
		{
			// 管理员信息
			admin.GET("/info", adminHandler.GetAdminInfo)
			admin.POST("/create", adminHandler.CreateAdmin)
			admin.PUT("/password", adminHandler.UpdateAdminPassword)

			// 仪表盘
			admin.GET("/dashboard", adminHandler.GetDashboardStats)

			// 用户管理
			admin.GET("/users", adminHandler.GetUserList)
			admin.PUT("/users/:id/status", adminHandler.UpdateUserStatus)

			// 商品管理
			admin.GET("/products", productHandler.GetProductList)
			admin.POST("/products", productHandler.CreateProduct)
			admin.PUT("/products/:id", productHandler.UpdateProduct)
			admin.DELETE("/products/:id", productHandler.DeleteProduct)

			// 商品分类管理
			admin.GET("/product-categories", productHandler.GetCategoryList)
			admin.POST("/product-categories", productHandler.CreateCategory)
			admin.PUT("/product-categories/:id", productHandler.UpdateCategory)
			admin.DELETE("/product-categories/:id", productHandler.DeleteCategory)

			// 课程管理
			admin.GET("/courses", courseHandler.GetCourseList)
			admin.POST("/courses", courseHandler.CreateCourse)
			admin.PUT("/courses/:id", courseHandler.UpdateCourse)
			admin.DELETE("/courses/:id", courseHandler.DeleteCourse)

			// 课程分类管理
			admin.GET("/course-categories", courseHandler.GetCourseCategoryList)
			admin.POST("/course-categories", courseHandler.CreateCourseCategory)
			admin.PUT("/course-categories/:id", courseHandler.UpdateCourseCategory)
			admin.DELETE("/course-categories/:id", courseHandler.DeleteCourseCategory)

			// 课程权限管理
			admin.GET("/user-course-accesses", courseHandler.GetUserCourseAccesses)
			admin.POST("/user-course-accesses", courseHandler.AddCourseAccess)
			admin.POST("/user-course-accesses/deduct", courseHandler.DeductCourseAccess)

			// 订单管理
			admin.GET("/orders", orderHandler.AdminGetOrderList)
			admin.PUT("/orders/:id/status", orderHandler.AdminUpdateOrderStatus)

			// 文件上传
			admin.POST("/upload", uploadHandler.UploadImage)
			admin.POST("/uploads", uploadHandler.UploadMultipleImages)
		}
	}

	// 启动服务器
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s...", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}
