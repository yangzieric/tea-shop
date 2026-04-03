const app = getApp();

Page({
  data: {
    phoneNumber: ''
  },

  onLoad() {
    // 检查是否已绑定手机号
    const userInfo = app.globalData.userInfo;
    if (userInfo && userInfo.phone) {
      this.setData({
        phoneNumber: this.maskPhone(userInfo.phone)
      });
    }
  },

  // 获取手机号
  onGetPhoneNumber(e) {
    if (e.detail.errMsg === 'getPhoneNumber:ok') {
      wx.showLoading({ title: '绑定中...' });

      // 将code发送到后端
      app.request({
        url: '/user/phone',
        data: {
          code: e.detail.code
        }
      }).then(res => {
        wx.hideLoading();

        if (res.code === 200) {
          const phone = res.data.phone;
          this.setData({
            phoneNumber: this.maskPhone(phone)
          });

          // 更新全局用户信息
          if (app.globalData.userInfo) {
            app.globalData.userInfo.phone = phone;
          }
          app.globalData.needBindPhone = false;

          wx.showToast({
            title: '绑定成功',
            icon: 'success'
          });

          // 延迟跳转到首页
          setTimeout(() => {
            wx.switchTab({
              url: '/pages/index/index'
            });
          }, 1500);
        } else {
          wx.showToast({
            title: res.message || '绑定失败',
            icon: 'none'
          });
        }
      }).catch(err => {
        wx.hideLoading();
        wx.showToast({
          title: '绑定失败',
          icon: 'none'
        });
      });
    } else {
      wx.showToast({
        title: '需要授权才能绑定手机号',
        icon: 'none'
      });
    }
  },

  // 跳过绑定
  onSkip() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  // 手机号脱敏
  maskPhone(phone) {
    if (!phone || phone.length !== 11) return phone;
    return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  }
});
