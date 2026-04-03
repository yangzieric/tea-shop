const app = getApp();

Page({
  data: {
    courseId: 0,
    course: {},
    access: null
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ courseId: options.id });
      this.loadCourseDetail(options.id);
    }
  },

  // 加载课程详情
  async loadCourseDetail(id) {
    wx.showLoading({ title: '加载中...' });

    try {
      const res = await app.request({
        url: '/courses/' + id
      });

      if (res.code === 200) {
        this.setData({
          course: res.data.course,
          access: res.data.access
        });
      }
    } catch (err) {
      console.error('加载课程详情失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 预览视频
  previewVideo() {
    const videoUrl = this.data.course.video_url;
    if (videoUrl) {
      wx.navigateTo({
        url: '/pages/course-study/course-study?id=' + this.data.courseId
      });
    }
  },

  // 开始学习
  startStudy() {
    wx.navigateTo({
      url: '/pages/course-study/course-study?id=' + this.data.courseId
    });
  },

  // 购买课程
  buyCourse() {
    const course = this.data.course;
    const orderData = {
      type: 2,
      items: [{
        course_id: course.id,
        quantity: 1
      }]
    };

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

  // 去我的课程
  goToMyCourses() {
    wx.navigateTo({
      url: '/pages/my-courses/my-courses'
    });
  }
});
