import { RecruiterJobStats, fetchRecruiterJobStats } from '../../utils/recruiter-api'
import { getEntrySession, hasRecruiterAccess } from '../../utils/user-session'

interface StatCard {
  label: string
  value: number
  desc: string
  tone: string
  status: string
  target: 'jobs' | 'viewers'
}

Page({
  data: {
    statusBarHeight: 20,
    navigationBarHeight: 44,
    canNavigateBack: false,
    loading: false,
    companyId: '',
    companyName: '',
    stats: {
      totalJobs: 0,
      publishedJobs: 0,
      draftJobs: 0,
      closedJobs: 0,
      rejectedJobs: 0,
      viewCount: 0,
      viewerCount: 0
    } as RecruiterJobStats,
    cards: [] as StatCard[]
  },

  onLoad() {
    const systemInfo = wx.getSystemInfoSync()
    const menuButton = wx.getMenuButtonBoundingClientRect()
    const statusBarHeight = systemInfo.statusBarHeight || 20
    const menuButtonTopGap = Math.max(menuButton.top - statusBarHeight, 0)

    this.setData({
      statusBarHeight,
      navigationBarHeight: menuButton.height + menuButtonTopGap * 2 || 44,
      canNavigateBack: getCurrentPages().length > 1
    })
    this.syncCompany()
  },

  onShow() {
    if (!this.syncCompany()) return
    this.loadStats()
  },

  syncCompany(): boolean {
    const session = getEntrySession()
    if (!hasRecruiterAccess(session) || !session.activeCompanyId) {
      wx.showModal({
        title: '先选择公司',
        content: '招聘效果需要先登录招聘身份并选择公司。',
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
    this.setData({
      companyId: session.activeCompanyId,
      companyName: session.activeCompanyName || '当前公司'
    })
    return true
  },

  async loadStats() {
    if (this.data.loading || !this.data.companyId) return
    this.setData({ loading: true })
    try {
      const stats = await fetchRecruiterJobStats(this.data.companyId)
      this.setData({
        stats,
        cards: buildCards(stats)
      })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '数据加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onPublishTap() {
    wx.navigateTo({ url: '/pages/job-publish/job-publish' })
  },

  onManageTap() {
    wx.navigateTo({ url: '/pages/job-manage/job-manage' })
  },

  onNavigationTap() {
    if (this.data.canNavigateBack) {
      wx.navigateBack({
        delta: 1,
        fail: () => this.goToJobsHome()
      })
      return
    }
    this.goToJobsHome()
  },

  goToJobsHome() {
    wx.switchTab({ url: '/pages/jobs/jobs', fail: () => wx.reLaunch({ url: '/pages/jobs/jobs' }) })
  },

  onStatCardTap(e: any) {
    const target = String(e.currentTarget.dataset.target || 'jobs')
    if (target === 'viewers') {
      wx.navigateTo({ url: `/pages/job-viewers/job-viewers?companyId=${encodeURIComponent(String(this.data.companyId))}` })
      return
    }
    const status = String(e.currentTarget.dataset.status || '')
    const query = status ? `?status=${encodeURIComponent(status)}` : ''
    wx.navigateTo({ url: `/pages/job-manage/job-manage${query}` })
  }
})

function buildCards(stats: RecruiterJobStats): StatCard[] {
  return [
    { label: '全部岗位', value: stats.totalJobs || 0, desc: '公司名下创建过的岗位', tone: 'green', status: '', target: 'jobs' },
    { label: '正在招聘', value: stats.publishedJobs || 0, desc: '求职者首页能看到', tone: 'green', status: 'PUBLISHED', target: 'jobs' },
    { label: '等待审核', value: stats.draftJobs || 0, desc: '管理员审核后展示', tone: 'orange', status: 'DRAFT', target: 'jobs' },
    { label: '已下架', value: stats.closedJobs || 0, desc: '求职者暂时看不到', tone: 'gray', status: 'CLOSED', target: 'jobs' },
    { label: '被退回', value: stats.rejectedJobs || 0, desc: '需要改好后重新提交', tone: 'red', status: 'REJECTED', target: 'jobs' },
    { label: '岗位浏览', value: stats.viewerCount || 0, desc: '点开看浏览人和时间', tone: 'green', status: '', target: 'viewers' }
  ]
}
