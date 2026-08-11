import {
  fetchMiniprogramFeedbackContactSetting,
  fetchMiniprogramFeedbackList,
  submitMiniprogramFeedback
} from '../../utils/account-api'
import { FeedbackResultItem, buildFeedbackResultItems } from '../../utils/feedback-utils'
import { getEntrySession, isAccountLoggedIn, showLoginRequired } from '../../utils/user-session'

Page({
  data: {
    submitting: false,
    loadingResults: false,
    form: {
      scene: '小程序反馈',
      contact: '',
      content: ''
    },
    adminWechatQrUrl: '',
    feedbackResults: [] as FeedbackResultItem[]
  },

  onLoad(options?: Record<string, string | undefined>) {
    const session = getEntrySession()
    const scene = decodeRouteText(options?.scene)
    const content = decodeRouteText(options?.content)
    this.setData({
      'form.scene': scene || this.data.form.scene,
      'form.contact': session.phone || this.data.form.contact,
      'form.content': content || this.data.form.content
    })
    this.loadContactSetting()
    this.loadFeedbackResults()
  },

  async loadContactSetting() {
    try {
      const setting = await fetchMiniprogramFeedbackContactSetting()
      this.setData({ adminWechatQrUrl: setting.adminWechatQrUrl || '' })
    } catch (error) {
      console.warn('[feedback] load contact setting failed', error)
    }
  },

  onInput(e: any) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  async onSubmit() {
    const session = getEntrySession()
    if (!isAccountLoggedIn(session)) {
      showLoginRequired()
      return
    }
    const content = this.data.form.content.trim()
    if (content.length < 5) {
      wx.showToast({ title: '请把问题写具体一点', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    try {
      await submitMiniprogramFeedback({
        scene: this.data.form.scene,
        contact: this.data.form.contact.trim(),
        content
      })
      this.setData({ 'form.content': '' })
      this.loadFeedbackResults()
      wx.showToast({ title: '已提交', icon: 'success' })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '提交失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  async loadFeedbackResults() {
    const session = getEntrySession()
    if (!isAccountLoggedIn(session)) {
      this.setData({ feedbackResults: [] })
      return
    }
    this.setData({ loadingResults: true })
    try {
      const records = await fetchMiniprogramFeedbackList(this.data.form.scene)
      this.setData({ feedbackResults: buildFeedbackResultItems(records) })
    } catch (error) {
      console.warn('[feedback] load results failed', error)
    } finally {
      this.setData({ loadingResults: false })
    }
  },

  onPreviewAdminWechatQr() {
    const url = this.data.adminWechatQrUrl
    if (!url) return
    wx.previewImage({
      urls: [url],
      current: url
    })
  }
})

function decodeRouteText(value?: string): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
