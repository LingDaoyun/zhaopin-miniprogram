Component({
  data: {
    selected: 0,
    unread: 3,
    list: [
      { pagePath: '/pages/home/home', text: '首页' },
      { pagePath: '/pages/messages/messages', text: '消息' },
      { pagePath: '/pages/ai-chat/ai-chat', text: 'AI' },
      { pagePath: '/pages/profile/profile', text: '我的' }
    ]
  },
  methods: {
    switchTab(e: any) {
      const index = e.currentTarget.dataset.index
      const url = this.data.list[index].pagePath
      wx.switchTab({ url })
    }
  }
})
