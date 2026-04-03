package config

import (
	"os"

	"github.com/silenceper/wechat/v2"
	"github.com/silenceper/wechat/v2/cache"
	"github.com/silenceper/wechat/v2/miniprogram"
	miniConfig "github.com/silenceper/wechat/v2/miniprogram/config"
)

var MiniProgram *miniprogram.MiniProgram

// InitWechat 初始化微信小程序
func InitWechat() {
	wc := wechat.NewWechat()
	
	// 使用内存缓存
	memory := cache.NewMemory()
	
	cfg := &miniConfig.Config{
		AppID:     os.Getenv("WECHAT_APPID"),
		AppSecret: os.Getenv("WECHAT_SECRET"),
		Cache:     memory,
	}
	
	MiniProgram = wc.GetMiniProgram(cfg)
}

// GetMiniProgram 获取小程序实例
func GetMiniProgram() *miniprogram.MiniProgram {
	return MiniProgram
}
