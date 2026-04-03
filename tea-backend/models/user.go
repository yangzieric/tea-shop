package models

import (
	"time"
	"gorm.io/gorm"
)

// User 用户模型
type User struct {
	ID            uint           `json:"id" gorm:"primaryKey"`
	OpenID        string         `json:"openid" gorm:"uniqueIndex;size:100"`
	UnionID       string         `json:"unionid" gorm:"size:100"`
	Nickname      string         `json:"nickname" gorm:"size:100"`
	Avatar        string         `json:"avatar" gorm:"size:500"`
	Phone         string         `json:"phone" gorm:"size:20;index"`
	Status        int            `json:"status" gorm:"default:1"` // 1:正常 0:禁用
	LastLoginAt   *time.Time     `json:"last_login_at"`
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `json:"-" gorm:"index"`
	
	// 关联
	CourseAccesses []UserCourseAccess `json:"course_accesses,omitempty"`
}

// UserCourseAccess 用户课程访问权限
type UserCourseAccess struct {
	ID             uint      `json:"id" gorm:"primaryKey"`
	UserID         uint      `json:"user_id" gorm:"index"`
	CourseID       uint      `json:"course_id" gorm:"index"`
	RemainTimes    int       `json:"remain_times"`    // 剩余次数
	TotalTimes     int       `json:"total_times"`     // 总次数
	ValidStartAt   *time.Time `json:"valid_start_at"` // 有效期开始
	ValidEndAt     *time.Time `json:"valid_end_at"`   // 有效期结束
	LastAccessAt   *time.Time `json:"last_access_at"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
	
	// 关联
	Course Course `json:"course,omitempty"`
}

// TableName 指定表名
func (UserCourseAccess) TableName() string {
	return "user_course_accesses"
}
