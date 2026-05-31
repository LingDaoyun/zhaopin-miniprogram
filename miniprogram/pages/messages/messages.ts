import { chatMessages, notices } from '../../utils/mock-data'

Page({
  data: {
    tabs: ['聊天', '通知'],
    activeTab: 0,
    chatList: [] as any[],
    noticeList: [] as any[],
    totalUnread: 0
  },

  onLoad() {
    this.setData({
      chatList: chatMessages,
      noticeList: notices
    })
    const totalUnread = chatMessages.reduce((sum, m) => sum + m.unread, 0)
    this.setData({ totalUnread })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1, unread: this.data.totalUnread })
    }
  },

  onTabChange(e: any) {
    this.setData({ activeTab: e.currentTarget.dataset.index })
  },

  onChatTap(_e: any) {
    wx.showToast({ title: '聊天功能开发中', icon: 'none' })
  },

  onNoticeTap(_e: any) {
    wx.showToast({ title: '通知详情开发中', icon: 'none' })
  }
})
