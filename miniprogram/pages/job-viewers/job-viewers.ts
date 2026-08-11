import {
  RecruiterJobViewer,
  fetchRecruiterJobViewers,
  unlockRecruiterResumeContact
} from '../../utils/recruiter-api'
import { resolveFileUrl } from '../../utils/request'
import { getEntrySession, hasRecruiterAccess } from '../../utils/user-session'

interface ViewerItem extends RecruiterJobViewer {
  viewedAtText: string
  avatarUrl: string
  avatarText: string
  phoneLoading: boolean
  revealedPhone: string
}

Page({
  data: {
    loading: false,
    companyId: '',
    viewers: [] as ViewerItem[]
  },

  onLoad(options: { companyId?: string }) {
    const companyId = options?.companyId || getEntrySession().activeCompanyId || ''
    this.setData({ companyId })
  },

  onShow() {
    if (!this.ensureRecruiterReady()) return
    this.loadViewers()
  },

  ensureRecruiterReady(): boolean {
    const session = getEntrySession()
    if (!hasRecruiterAccess(session) || !this.data.companyId) {
      wx.showModal({
        title: '先选择公司',
        content: '岗位浏览记录需要先登录招聘身份并选择公司。',
        confirmText: '去选择',
        cancelText: '返回',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/company-select/company-select' })
          } else {
            wx.navigateBack()
          }
        }
      })
      return false
    }
    return true
  },

  async loadViewers() {
    if (this.data.loading || !this.data.companyId) return
    this.setData({ loading: true })
    try {
      const viewers = await fetchRecruiterJobViewers(this.data.companyId)
      this.setData({
        viewers: viewers.map((item) => ({
          ...item,
          viewedAtText: formatTime(item.viewedAt),
          avatarUrl: resolveFileUrl(item.viewerAvatarUrl || ''),
          avatarText: getAvatarText(item.viewerName),
          phoneLoading: false,
          revealedPhone: ''
        }))
      })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '浏览记录加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  async onRevealPhoneTap(e: WechatMiniprogram.TouchEvent) {
    const viewerUserId = String(e.currentTarget.dataset.userId || '')
    const viewer = this.data.viewers.find((item) => item.viewerUserId === viewerUserId)
    if (!viewerUserId || !viewer || viewer.phoneLoading || viewer.revealedPhone) return

    this.updateViewer(viewerUserId, { phoneLoading: true })
    try {
      const result = await unlockRecruiterResumeContact(this.data.companyId, viewerUserId)
      const phone = String(result.contactPhone || result.contactText || '').trim()
      if (!phone) throw new Error('求职者暂未填写可用手机号')
      this.updateViewer(viewerUserId, { revealedPhone: phone })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '手机号查看失败', icon: 'none' })
    } finally {
      this.updateViewer(viewerUserId, { phoneLoading: false })
    }
  },

  onAvatarError(e: WechatMiniprogram.CustomEvent) {
    const viewerUserId = String(e.currentTarget.dataset.userId || '')
    if (viewerUserId) this.updateViewer(viewerUserId, { avatarUrl: '' })
  },

  updateViewer(viewerUserId: string, patch: Partial<ViewerItem>) {
    this.setData({
      viewers: this.data.viewers.map((item) => (
        item.viewerUserId === viewerUserId ? { ...item, ...patch } : item
      ))
    })
  }
})

function formatTime(value?: string): string {
  if (!value) return '时间未知'
  const normalized = value.replace('T', ' ').slice(0, 16)
  return normalized || '时间未知'
}

function getAvatarText(name?: string): string {
  const value = String(name || '').trim()
  return value && value !== '姓名未完善' ? value.slice(0, 1) : '求'
}
