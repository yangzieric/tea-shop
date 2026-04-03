const app = getApp();

Page({
  data: {
    categories: [],
    currentCategory: 0,
    courses: [],
    loading: false,
    noMore: false,
    page: 1,
    pageSize: 10
  },

  onLoad() {
    this.loadCategories();
    this.loadCourses();
  },

  onShow() {
    // 刷新课程列表
    this.setData({ page: 1 });
    this.loadCourses();
  },

  // 加载分类列表
  async loadCategories() {
    try {
      const res = await app.request({
        url: '/course-categories'
      });

      if (res.code === 200) {
        this.setData({
          categories: res.data
        });
      }
    } catch (err) {
      console.error('加载分类失败:', err);
    }
  },

  // 加载课程列表
  async loadCourses(page = 1) {
    if (this.data.loading) return;

    this.setData({ loading: true });

    try {
      const params = {
        page: page,
        page_size: this.data.pageSize,
        status: 1
      };

      if (this.data.currentCategory > 0) {
        params.category_id = this.data.currentCategory;
      }

      const res = await app.request({
        url: '/courses',
        data: params
      });

      if (res.code === 200) {
        const newCourses = res.data.list;
        
        if (page === 1) {
          this.setData({
            courses: newCourses,
            page: 1,
            noMore: newCourses.length < this.data.pageSize
          });
        } else {
          this.setData({
            courses: [...this.data.courses, ...newCourses],
            page: page,
            noMore: newCourses.length < this.data.pageSize
          });
        }
      }
    } catch (err) {
      console.error('加载课程失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  // 选择分类
  onCategorySelect(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({
      currentCategory: id
    });
    this.loadCourses(1);
  },

  // 加载更多
  onLoadMore() {
    if (!this.data.noMore && !this.data.loading) {
      this.loadCourses(this.data.page + 1);
    }
  },

  // 搜索
  onSearch() {
    wx.showToast({
      title: '搜索功能开发中',
      icon: 'none'
    });
  },

  // 点击课程
  onCourseTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/course-detail/course-detail?id=' + id
    });
  }
});
