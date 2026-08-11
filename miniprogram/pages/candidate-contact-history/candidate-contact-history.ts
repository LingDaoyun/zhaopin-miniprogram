import { dedupeLatestByJobId } from '../../utils/candidate-activity'
import {
  MiniprogramJobContactHistory,
  fetchMiniprogramJobContactHistory
} from '../../utils/jobs-api'
import { formatRecruitmentTime } from '../../utils/recruitment-api'
import { isAccountLoggedIn, showLoginRequired } from '../../utils/user-session'

interface ContactHistoryItem extends MiniprogramJobContactHistory {
  timeText: string
}

Page({
  data: {
    contacts: [] as ContactHistoryItem[],
    loading: false
  },

  onShow() {
    if (!isAccountLoggedIn()) {
      showLoginRequired()
      return
    }
    void this.loadContacts()
  },

  onPullDownRefresh() {
    this.loadContacts().finally(() => wx.stopPullDownRefresh())
  },

  async loadContacts() {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const records = dedupeLatestByJobId(await fetchMiniprogramJobContactHistory())
      this.setData({
        contacts: records.map((item) => ({
          ...item,
          timeText: formatRecruitmentTime(item.contactedAt)
        }))
      })
    } catch {
      this.setData({ contacts: [] })
    } finally {
      this.setData({ loading: false })
    }
  },

  onJobTap(e: WechatMiniprogram.TouchEvent) {
    const jobId = String(e.currentTarget.dataset.jobId || '')
    const available = e.currentTarget.dataset.available === true || e.currentTarget.dataset.available === 'true'
    if (!jobId || !available) {
      wx.showToast({ title: '该岗位已下线或删除', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/job-detail/job-detail?id=${encodeURIComponent(jobId)}` })
  },

  onCallTap(e: WechatMiniprogram.TouchEvent) {
    const phone = String(e.currentTarget.dataset.phone || '')
    if (!phone) {
      wx.showToast({ title: '联系人未提供电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: phone })
  }
})
