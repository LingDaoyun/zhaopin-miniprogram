import {
  appealRecruiterJob,
  closeRecruiterJob,
  deleteRecruiterJob,
  fetchRecruiterJobs,
  refreshRecruiterJob,
  reopenRecruiterJob,
  withdrawRecruiterJob
} from '../../utils/recruiter-api'
import { BackendJob, getPageRecords, mapBackendJobToView } from '../../utils/jobs-api'
import { getEntrySession, hasRecruiterAccess } from '../../utils/user-session'
import { checkRecruiterJobPublishCapacity, showRecruiterJobPublishLimit } from '../../utils/recruiter-publish-guard'

const filters = [
  { label: '全部', value: '' },
  { label: '在招', value: 'PUBLISHED' },
  { label: '待审', value: 'DRAFT' },
  { label: '下架', value: 'CLOSED' },
  { label: '退回', value: 'REJECTED' }
]

interface RecruiterJobItem {
  id: string
  title: string
  salary: string
  area: string
  headCount: string
  status: string
  statusText: string
  statusTone: string
  closeSource: string
  isRecruiterClosed: boolean
  isAdminClosed: boolean
  canDelete: boolean
  reasonLabel: string
  reviewRemark: string
  createdAt: string
  refreshText: string
  topExpireText: string
  refreshQuotaText: string
}

Page({
  data: {
    loading: false,
    companyId: '',
    companyName: '',
    filters,
    activeFilterIndex: 0,
    jobs: [] as RecruiterJobItem[]
  },

  onLoad(options?: { status?: string }) {
    const index = resolveFilterIndex(options?.status)
    if (index > 0) {
      this.setData({ activeFilterIndex: index })
    }
    this.syncCompany()
  },

  onShow() {
    if (!this.syncCompany()) return
    this.loadJobs()
  },

  syncCompany(): boolean {
    const session = getEntrySession()
    if (!hasRecruiterAccess(session) || !session.activeCompanyId) {
      wx.showModal({
        title: '先选择公司',
        content: '岗位管理需要先登录招聘身份并选择公司。',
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

  async loadJobs() {
    if (this.data.loading || !this.data.companyId) return
    const filter = filters[this.data.activeFilterIndex]
    this.setData({ loading: true })
    try {
      const page = await fetchRecruiterJobs({
        companyId: this.data.companyId,
        status: filter.value,
        page: 1,
        pageSize: 50
      })
      this.setData({
        jobs: getPageRecords(page).map(mapRecruiterJob)
      })
    } catch (error: any) {
      this.setData({ jobs: [] })
      wx.showToast({ title: error?.message || '岗位加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onFilterTap(e: any) {
    const index = Number(e.currentTarget.dataset.index || 0)
    this.setData({ activeFilterIndex: index })
    this.loadJobs()
  },

  async onPublishTap() {
    if (!this.data.companyId) return
    wx.showLoading({ title: '正在检查名额' })
    try {
      const decision = await checkRecruiterJobPublishCapacity(this.data.companyId)
      wx.hideLoading()
      if (!decision.allowed) {
        showRecruiterJobPublishLimit(decision, { companyId: this.data.companyId })
        return
      }
    } catch (error: any) {
      wx.hideLoading()
      wx.showToast({ title: error?.message || '发布名额检查失败', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/job-publish/job-publish' })
  },

  onCloseTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    this.askReason('下架岗位', '请填写下架原因', '确认下架')
      .then((reason) => this.updateJobStatus(id, 'close', reason))
      .catch(() => {})
  },

  onWithdrawTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.showModal({
      title: '撤回待审核岗位',
      content: '撤回后岗位会变成已取消，不再进入平台审核。之后可以修改重新上架，也可以直接删除。',
      confirmText: '撤回',
      cancelText: '取消',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await withdrawRecruiterJob(id)
          wx.showToast({ title: '已撤回', icon: 'success' })
          this.loadJobs()
        } catch (error: any) {
          wx.showToast({ title: error?.message || '撤回失败', icon: 'none' })
        }
      }
    })
  },

  onDeleteTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.showModal({
      title: '删除岗位',
      content: '删除后岗位和岗位要求会一并移除，不能恢复。',
      confirmText: '删除',
      confirmColor: '#D84444',
      cancelText: '取消',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await deleteRecruiterJob(id)
          wx.showToast({ title: '已删除', icon: 'success' })
          this.loadJobs()
        } catch (error: any) {
          wx.showToast({ title: error?.message || '删除失败', icon: 'none' })
        }
      }
    })
  },

  onRefreshTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.showModal({
      title: '刷新岗位',
      content: '刷新后岗位会在首页更靠前。会员岗位可进入VIP展示位。',
      confirmText: '刷新',
      cancelText: '取消',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await refreshRecruiterJob(id)
          wx.showToast({ title: '已刷新', icon: 'success' })
          this.loadJobs()
        } catch (error: any) {
          wx.showToast({ title: error?.message || '刷新失败', icon: 'none' })
        }
      }
    })
  },

  onEditRejectedTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.navigateTo({ url: `/pages/job-publish/job-publish?mode=edit&jobId=${id}` })
  },

  onEditClosedTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.navigateTo({ url: `/pages/job-publish/job-publish?mode=edit&jobId=${id}` })
  },

  onAppealTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    this.askReason('申诉重新上架', '请说明为什么申请重新上架', '提交申诉')
      .then((reason) => this.updateJobStatus(id, 'appeal', reason))
      .catch(() => {})
  },

  onReopenTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.showModal({
      title: '重新上架',
      content: '这是招聘方主动下架的岗位，可以直接恢复到首页展示。',
      confirmText: '重新上架',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.updateJobStatus(id, 'reopen')
        }
      }
    })
  },

  askReason(title: string, placeholder: string, confirmText: string): Promise<string> {
    return new Promise((resolve, reject) => {
      ;(wx as any).showModal({
        title,
        editable: true,
        placeholderText: placeholder,
        confirmText,
        cancelText: '取消',
        success: (res: any) => {
          if (!res.confirm) {
            reject(new Error('cancel'))
            return
          }
          const reason = String(res.content || '').trim()
          if (!reason) {
            wx.showToast({ title: placeholder, icon: 'none' })
            reject(new Error('empty'))
            return
          }
          resolve(reason)
        },
        fail: reject
      })
    })
  },

  async updateJobStatus(id: string, action: 'close' | 'appeal' | 'reopen', reason = '') {
    try {
      if (action === 'close') {
        await closeRecruiterJob(id, reason)
        wx.showToast({ title: '已下架', icon: 'success' })
      } else if (action === 'appeal') {
        await appealRecruiterJob(id, reason)
        wx.showToast({ title: '已提交申诉', icon: 'success' })
      } else {
        await reopenRecruiterJob(id)
        wx.showToast({ title: '已重新上架', icon: 'success' })
      }
      this.loadJobs()
    } catch (error: any) {
      wx.showToast({ title: error?.message || '操作失败', icon: 'none' })
    }
  }
})

function mapRecruiterJob(job: BackendJob): RecruiterJobItem {
  const view = mapBackendJobToView(job)
  const closeSource = job.closeSource || ''
  const isRecruiterClosed = job.status === 'CLOSED' && closeSource === 'RECRUITER'
  const isAdminClosed = job.status === 'CLOSED' && !isRecruiterClosed
  return {
    id: String(job.id),
    title: view.title,
    salary: view.salary,
    area: [view.city, view.district].filter(Boolean).join(' · ') || '地区未填',
    headCount: job.headCount ? `招${job.headCount}人` : '人数未填',
    status: job.status || 'DRAFT',
    statusText: getStatusText(job.status, closeSource),
    statusTone: getStatusTone(job.status),
    closeSource,
    isRecruiterClosed,
    isAdminClosed,
    canDelete: canDeleteJob(job.status, closeSource),
    reasonLabel: getReasonLabel(job.status, job.reviewRemark, closeSource),
    reviewRemark: job.reviewRemark || '',
    createdAt: formatDate(job.createdAt),
    refreshText: job.lastRefreshedAt ? `上次刷新 ${formatDate(job.lastRefreshedAt)}` : '还没有刷新',
    topExpireText: getTopExpireText(job.vipTopUntil),
    refreshQuotaText: getRefreshQuotaText(job)
  }
}

function getStatusText(status?: string, closeSource?: string): string {
  if (status === 'CLOSED' && closeSource === 'RECRUITER') {
    return '已取消'
  }
  const labels: Record<string, string> = {
    DRAFT: '待审核',
    PUBLISHED: '在招',
    CLOSED: '已下架',
    REJECTED: '已退回'
  }
  return labels[status || ''] || '待审核'
}

function canDeleteJob(status?: string, closeSource?: string): boolean {
  return status === 'DRAFT'
    || status === 'REJECTED'
    || (status === 'CLOSED' && closeSource === 'RECRUITER')
}

function getStatusTone(status?: string): string {
  if (status === 'PUBLISHED') return 'green'
  if (status === 'REJECTED') return 'red'
  if (status === 'CLOSED') return 'gray'
  return 'orange'
}

function resolveFilterIndex(status?: string): number {
  const normalized = String(status || '').trim().toUpperCase()
  const index = filters.findIndex((item) => item.value === normalized)
  return index >= 0 ? index : 0
}

function getReasonLabel(status?: string, remark?: string, closeSource?: string): string {
  if (status === 'REJECTED') return '拒绝原因'
  if (status === 'CLOSED') return closeSource === 'RECRUITER' ? '主动下架原因' : '平台下架原因'
  if (status === 'DRAFT' && remark?.includes('申诉说明')) return '申诉说明'
  return '备注'
}

function formatDate(dateText?: string): string {
  if (!dateText) return ''
  return dateText.slice(0, 10)
}

function getTopExpireText(vipTopUntil?: string): string {
  if (!vipTopUntil) return '未进入VIP置顶'
  const expiresAt = parseDate(vipTopUntil)
  if (!expiresAt || expiresAt.getTime() <= Date.now()) return '置顶已到期'
  return `置顶到期 ${formatDateTimeForDisplay(expiresAt)}`
}

function getRefreshQuotaText(job: BackendJob, now = new Date()): string {
  if (Number.isFinite(job.refreshRemainingToday)) {
    return `今日剩余刷新 ${Math.max(0, Number(job.refreshRemainingToday))}次`
  }
  const todayCount = isSameLocalDate(job.refreshCountDate, now)
    ? Math.max(0, Number(job.refreshCountToday || 0))
    : 0
  const remaining = isFreeRefreshIntervalLocked(job.lastRefreshedAt, now)
    ? 0
    : Math.max(0, 1 - todayCount)
  return `今日剩余刷新 ${remaining}次`
}

function isFreeRefreshIntervalLocked(lastRefreshedAt: string | undefined, now: Date): boolean {
  const lastRefresh = parseDate(lastRefreshedAt)
  if (!lastRefresh) return false
  const nextRefreshDate = new Date(lastRefresh.getFullYear(), lastRefresh.getMonth(), lastRefresh.getDate() + 3)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return today.getTime() < nextRefreshDate.getTime()
}

function isSameLocalDate(dateText: string | undefined, now: Date): boolean {
  if (!dateText) return false
  return dateText.slice(0, 10) === formatLocalDate(now)
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDate(dateText?: string): Date | null {
  if (!dateText) return null
  const date = new Date(dateText.replace(/-/g, '/'))
  return Number.isNaN(date.getTime()) ? null : date
}

function formatDateTimeForDisplay(date: Date): string {
  const now = new Date()
  const datePart = formatLocalDate(date)
  const today = formatLocalDate(now)
  const tomorrow = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
  const dayText = datePart === today
    ? '今天'
    : (datePart === tomorrow ? '明天' : `${date.getMonth() + 1}月${date.getDate()}日`)
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${dayText} ${hour}:${minute}`
}
