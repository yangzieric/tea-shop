const app = getApp();

Page({
  data: {
    agreed: false,
    canIUseGetUserProfile: false
  },

  onLoad() {
    // 检查是否支持getUserProfile
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      });
    }
  },

  // 同意协议
  onAgreeChange() {
    this.setData({
      agreed: !this.data.agreed
    });
  },

  // 登录
  onLogin() {
    if (!this.data.agreed) {
      wx.showToast({
        title: '请先同意用户协议和隐私政策',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '登录中...' });

    app.wxLogin((err, data) => {
      wx.hideLoading();

      if (err) {
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none'
        });
        return;
      }

      // 登录成功
      if (data.need_bind_phone) {
        wx.redirectTo({
          url: '/pages/bind-phone/bind-phone'
        });
      } else {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    });
  },

  // 兼容旧版本获取用户信息
  onGetUserInfo(e) {
    if (!this.data.agreed) {
      wx.showToast({
        title: '请先同意用户协议和隐私政策',
        icon: 'none'
      });
      return;
    }

    if (e.detail.userInfo) {
      wx.showLoading({ title: '登录中...' });

      app.wxLogin((err, data) => {
        wx.hideLoading();

        if (err) {
          wx.showToast({
            title: '登录失败，请重试',
            icon: 'none'
          });
          return;
        }

        if (data.need_bind_phone) {
          wx.redirectTo({
            url: '/pages/bind-phone/bind-phone'
          });
        } else {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }
      });
    } else {
      wx.showToast({
        title: '需要授权才能登录',
        icon: 'none'
      });
    }
  },

  // 显示用户协议
  showUserAgreement() {
    wx.navigateTo({
      url: '/pages/agreement/agreement?type=user'
    });
  },

  // 显示隐私政策
  showPrivacyPolicy() {
    wx.navigateTo({
      url: '/pages/agreement/agreement?type=privacy'
    });
  }
});
