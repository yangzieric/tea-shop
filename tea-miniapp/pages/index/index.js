const app = getApp();

Page({
  data: {
    banners: [
      { id: 1, image: '/images/banner1.jpg', link: '' },
      { id: 2, image: '/images/banner2.jpg', link: '' },
      { id: 3, image: '/images/banner3.jpg', link: '' }
    ],
    categories: [
      { id: 1, name: '绿茶', icon: '/images/tea-green.png' },
      { id: 2, name: '红茶', icon: '/images/tea-red.png' },
      { id: 3, name: '乌龙茶', icon: '/images/tea-oolong.png' },
      { id: 4, name: '普洱茶', icon: '/images/tea-puer.png' },
      { id: 5, name: '白茶', icon: '/images/tea-white.png' }
    ],
    notice: '欢迎光临茗茶轩，新用户首单立减10元！',
    products: [],
    courses: [],
    loading: false,
    noMore: false,
    page: 1,
    pageSize: 6
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    // 检查是否需要绑定手机号
    if (app.globalData.needBindPhone) {
      wx.navigateTo({
        url: '/pages/bind-phone/bind-phone'
      });
    }
  },

  onPullDownRefresh() {
    this.setData({ page: 1, noMore: false });
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (!this.data.noMore && !this.data.loading) {
      this.loadMoreProducts();
    }
  },

  // 加载数据
  async loadData() {
    this.setData({ loading: true });
    
    try {
      // 并行加载商品和课程
      await Promise.all([
        this.loadProducts(),
        this.loadCourses()
      ]);
    } catch (err) {
      console.error('加载数据失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  // 加载商品列表
  async loadProducts() {
    try {
      const res = await app.request({
        url: '/products',
        data: {
          page: 1,
          page_size: this.data.pageSize,
          status: 1
        }
      });

      if (res.code === 200) {
        this.setData({
          products: res.data.list
        });
      }
    } catch (err) {
      console.error('加载商品失败:', err);
    }
  },

  // 加载课程列表
  async loadCourses() {
    try {
      const res = await app.request({
        url: '/courses',
        data: {
          page: 1,
          page_size: 4,
          status: 1
        }
      });

      if (res.code === 200) {
        this.setData({
          courses: res.data.list
        });
      }
    } catch (err) {
      console.error('加载课程失败:', err);
    }
  },

  // 加载更多商品
  async loadMoreProducts() {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    const nextPage = this.data.page + 1;

    try {
      const res = await app.request({
        url: '/products',
        data: {
          page: nextPage,
          page_size: this.data.pageSize,
          status: 1
        }
      });

      if (res.code === 200) {
        const newProducts = res.data.list;
        if (newProducts.length === 0) {
          this.setData({ noMore: true });
        } else {
          this.setData({
            products: [...this.data.products, ...newProducts],
            page: nextPage
          });
        }
      }
    } catch (err) {
      console.error('加载更多商品失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  // 搜索
  onSearch() {
    wx.showToast({
      title: '搜索功能开发中',
      icon: 'none'
    });
  },

  // 点击轮播图
  onBannerTap(e) {
    const item = e.currentTarget.dataset.item;
    if (item.link) {
      // 处理跳转
    }
  },

  // 点击分类
  onCategoryTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.switchTab({
      url: '/pages/category/category'
    });
    // 可以传递分类ID
  },

  // 点击商品
  onProductTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/product-detail/product-detail?id=' + id
    });
  },

  // 点击课程
  onCourseTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/course-detail/course-detail?id=' + id
    });
  },

  // 查看更多商品
  goToMoreProducts() {
    wx.switchTab({
      url: '/pages/category/category'
    });
  },

  // 查看更多课程
  goToMoreCourses() {
    wx.switchTab({
      url: '/pages/course/course'
    });
  }
});
