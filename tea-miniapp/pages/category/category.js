const app = getApp();

Page({
  data: {
    categories: [],
    currentCategory: 0,
    currentCategoryInfo: null,
    products: [],
    loading: false,
    noMore: false,
    page: 1,
    pageSize: 10
  },

  onLoad() {
    this.loadCategories();
  },

  // 加载分类列表
  async loadCategories() {
    try {
      const res = await app.request({
        url: '/product-categories'
      });

      if (res.code === 200) {
        const categories = res.data;
        this.setData({
          categories: categories,
          currentCategory: categories.length > 0 ? categories[0].id : 0,
          currentCategoryInfo: categories.length > 0 ? categories[0] : null
        });

        if (categories.length > 0) {
          this.loadProducts(categories[0].id);
        }
      }
    } catch (err) {
      console.error('加载分类失败:', err);
    }
  },

  // 加载商品列表
  async loadProducts(categoryId, page = 1) {
    if (this.data.loading) return;

    this.setData({ loading: true });

    try {
      const res = await app.request({
        url: '/products',
        data: {
          category_id: categoryId,
          page: page,
          page_size: this.data.pageSize,
          status: 1
        }
      });

      if (res.code === 200) {
        const newProducts = res.data.list;
        
        if (page === 1) {
          this.setData({
            products: newProducts,
            page: 1,
            noMore: newProducts.length < this.data.pageSize
          });
        } else {
          this.setData({
            products: [...this.data.products, ...newProducts],
            page: page,
            noMore: newProducts.length < this.data.pageSize
          });
        }
      }
    } catch (err) {
      console.error('加载商品失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  // 选择分类
  onCategorySelect(e) {
    const id = e.currentTarget.dataset.id;
    const category = this.data.categories.find(c => c.id === id);
    
    this.setData({
      currentCategory: id,
      currentCategoryInfo: category
    });

    this.loadProducts(id, 1);
  },

  // 加载更多
  onLoadMore() {
    if (!this.data.noMore && !this.data.loading) {
      this.loadProducts(this.data.currentCategory, this.data.page + 1);
    }
  },

  // 点击商品
  onProductTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/product-detail/product-detail?id=' + id
    });
  }
});
