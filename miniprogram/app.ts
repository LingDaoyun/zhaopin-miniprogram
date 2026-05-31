App<IAppOption>({
  globalData: {
    userInfo: {
      name: '张明',
      avatar: '张',
      position: '前端开发工程师',
      experience: '5年',
      education: '本科',
      status: '在职-考虑机会',
      phone: '138****8888',
      email: 'zhangming@email.com'
    }
  },
  onLaunch() {
    wx.login({
      success: res => {
        console.log(res.code)
      },
    })
  },
})
