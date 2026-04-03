App({
  globalData: {
    userInfo: null,
    token: null,
    apiBaseUrl: 'http://localhost:8080/api', // 开发环境地址，生产环境需要修改
    needBindPhone: false
  },

  onLaunch() {
    // 检查本地存储的token
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      this.checkLoginStatus();
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    wx.request({
      url: this.globalData.apiBaseUrl + '/user/info',
      method: 'GET',
      header: {
        'Authorization': 'Bearer ' + this.globalData.token
      },
      success: (res) => {
        if (res.data.code === 200) {
          this.globalData.userInfo = res.data.data.user;
          this.globalData.needBindPhone = !res.data.data.user.phone;
        } else {
          // token过期，清除登录状态
          this.clearLoginData();
        }
      },
      fail: () => {
        this.clearLoginData();
      }
    });
  },

  // 微信登录
  wxLogin(callback) {
    wx.login({
      success: (res) => {
        if (res.code) {
          // 获取用户信息
          wx.getUserProfile({
            desc: '用于完善用户资料',
            success: (userRes) => {
              this.doLogin(res.code, userRes.userInfo, callback);
            },
            fail: () => {
              // 用户拒绝授权，仍然可以登录，只是没有用户信息
              this.doLogin(res.code, {}, callback);
            }
          });
        } else {
          wx.showToast({ title: '登录失败', icon: 'none' });
        }
      }
    });
  },

  // 执行登录
  doLogin(code, userInfo, callback) {
    wx.request({
      url: this.globalData.apiBaseUrl + '/login',
      method: 'POST',
      data: {
        code: code,
        nickname: userInfo.nickName || '',
        avatar: userInfo.avatarUrl || ''
      },
      success: (res) => {
        if (res.data.code === 200) {
          const data = res.data.data;
          this.globalData.token = data.token;
          this.globalData.userInfo = data.user;
          this.globalData.needBindPhone = data.need_bind_phone;
          
          wx.setStorageSync('token', data.token);
          
          if (callback) callback(null, data);
        } else {
          if (callback) callback(new Error(res.data.message), null);
        }
      },
      fail: (err) => {
        if (callback) callback(err, null);
      }
    });
  },

  // 清除登录数据
  clearLoginData() {
    this.globalData.token = null;
    this.globalData.userInfo = null;
    wx.removeStorageSync('token');
  },

  // 退出登录
  logout() {
    this.clearLoginData();
    wx.reLaunch({ url: '/pages/login/login' });
  },

  // 封装请求方法
  request(options) {
    const token = this.globalData.token;
    
    return new Promise((resolve, reject) => {
      wx.request({
        url: this.globalData.apiBaseUrl + options.url,
        method: options.method || 'GET',
        data: options.data || {},
        header: {
          'Content-Type': 'application/json',
          'Authorization': token ? 'Bearer ' + token : ''
        },
        success: (res) => {
          if (res.statusCode === 401) {
            // token过期，清除登录状态并跳转到登录页
            this.clearLoginData();
            wx.reLaunch({ url: '/pages/login/login' });
            reject(new Error('登录已过期'));
            return;
          }
          
          if (res.data.code === 200) {
            resolve(res.data);
          } else {
            wx.showToast({
              title: res.data.message || '请求失败',
              icon: 'none'
            });
            reject(new Error(res.data.message));
          }
        },
        fail: (err) => {
          wx.showToast({
            title: '网络错误',
            icon: 'none'
          });
          reject(err);
        }
      });
    });
  }
});
