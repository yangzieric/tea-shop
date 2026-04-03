const app = getApp();

Page({
  data: {
    userInfo: {},
    stats: {
      pendingPayment: 0,
      pendingShip: 0,
      pendingReceive: 0,
      completed: 0
    }
  },

  onLoad() {
    this.loadUserInfo();
  },

  onShow() {
    this.loadUserInfo();
    this.loadOrderStats();
  },

  // 加载用户信息
  loadUserInfo() {
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      this.setData({ userInfo });
    }
  },

  // 加载订单统计
  async loadOrderStats() {
    try {
      const res = await app.request({
        url: '/orders',
        data: { page: 1, page_size: 100 }
      });

      if (res.code === 200) {
        const orders = res.data.list;
        const stats = {
          pendingPayment: orders.filter(o => o.status === 0).length,
          pendingShip: orders.filter(o => o.status === 1).length,
          pendingReceive: orders.filter(o => o.status === 2).length,
          completed: orders.filter(o => o.status === 3).length
        };
        this.setData({ stats });
      }
    } catch (err) {
      console.error('加载订单统计失败:', err);
    }
  },

  // 去登录
  goLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    });
  },

  // 去订单列表
  goToOrders(e) {
    const status = e.currentTarget.dataset.status;
    wx.navigateTo({
      url: '/pages/order/order?status=' + status
    });
  },

  // 去我的课程
  goToMyCourses() {
    wx.navigateTo({
      url: '/pages/my-courses/my-courses'
    });
  },

  // 去收货地址
  goToAddress() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 去收藏
  goToCollect() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 去优惠券
  goToCoupon() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 联系客服
  contactService() {
    wx.openCustomerServiceChat({
      extInfo: { url: '' },
      corpId: '',
      success: () => {},
      fail: () => {
        wx.showToast({
          title: '客服功能暂未开通',
          icon: 'none'
        });
      }
    });
  },

  // 关于我们
  goToAbout() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout();
        }
      }
    });
  }
});
