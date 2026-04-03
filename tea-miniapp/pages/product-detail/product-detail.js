const app = getApp();

Page({
  data: {
    productId: 0,
    product: {},
    cartCount: 0
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ productId: options.id });
      this.loadProductDetail(options.id);
    }
  },

  // 加载商品详情
  async loadProductDetail(id) {
    wx.showLoading({ title: '加载中...' });

    try {
      const res = await app.request({
        url: '/products/' + id
      });

      if (res.code === 200) {
        const product = res.data;
        // 处理图片数组
        if (product.images) {
          try {
            product.images = JSON.parse(product.images);
          } catch (e) {
            product.images = [product.cover_image];
          }
        } else {
          product.images = [product.cover_image];
        }

        this.setData({ product });
      }
    } catch (err) {
      console.error('加载商品详情失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 预览图片
  previewImage(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({
      current: url,
      urls: this.data.product.images
    });
  },

  // 加入购物车
  addToCart() {
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    });
    this.setData({
      cartCount: this.data.cartCount + 1
    });
  },

  // 立即购买
  buyNow() {
    const product = this.data.product;
    const orderData = {
      type: 1,
      items: [{
        product_id: product.id,
        quantity: 1
      }]
    };

    // 跳转到订单确认页
    wx.navigateTo({
      url: '/pages/order/order?data=' + encodeURIComponent(JSON.stringify(orderData))
    });
  },

  // 返回首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  // 去购物车
  goToCart() {
    wx.switchTab({
      url: '/pages/cart/cart'
    });
  }
});
