import { jobList } from '../../utils/mock-data'

Page({
  data: {
    job: null as any,
    collected: false
  },

  onLoad(options: any) {
    const id = parseInt(options.id) || 1
    const job = jobList.find(j => j.id === id)
    if (job) {
      this.setData({ job })
    }
  },

  onCollect() {
    this.setData({ collected: !this.data.collected })
    wx.showToast({
      title: this.data.collected ? '已收藏' : '已取消收藏',
      icon: 'success'
    })
  },

  onChat() {
    wx.showToast({ title: '已发送沟通请求', icon: 'success' })
  },

  onApply() {
    wx.showModal({
      title: '确认投递',
      content: `确定要投递「${this.data.job.title}」吗？`,
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '投递成功', icon: 'success' })
        }
      }
    })
  },

  onShareAppMessage() {
    return {
      title: `${this.data.job.title} - ${this.data.job.salary}`,
      path: `/pages/job-detail/job-detail?id=${this.data.job.id}`
    }
  }
})
