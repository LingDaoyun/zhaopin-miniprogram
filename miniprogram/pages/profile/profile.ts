const app = getApp<IAppOption>()

Page({
  data: {
    userInfo: null as any,
    menuList: [
      { icon: '📋', title: '我的简历', desc: '完善简历提高匹配度', url: '' },
      { icon: '⭐', title: '收藏职位', desc: '8个收藏', url: '' },
      { icon: '📨', title: '投递记录', desc: '3个进行中', url: '' },
      { icon: '👀', title: '谁看过我', desc: '12位HR看过', url: '' },
      { icon: '🎯', title: '求职意向', desc: '前端开发 · 北京', url: '' },
      { icon: '💰', title: '期望薪资', desc: '20-35K', url: '' }
    ],
    settingsList: [
      { icon: '🔔', title: '消息通知' },
      { icon: '🔒', title: '隐私设置' },
      { icon: '❓', title: '帮助与反馈' },
      { icon: '⚙️', title: '设置' }
    ]
  },

  onLoad() {
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo })
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
  },

  onMenuTap(_e: any) {
    wx.showToast({ title: '功能开发中', icon: 'none' })
  },

  onSettingTap(_e: any) {
    wx.showToast({ title: '功能开发中', icon: 'none' })
  },

  onEditProfile() {
    wx.showToast({ title: '功能开发中', icon: 'none' })
  }
})
