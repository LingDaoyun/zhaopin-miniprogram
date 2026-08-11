import {
  MiniprogramApplication,
  fetchMyApplications,
  fetchRecruiterApplications,
  formatRecruitmentTime,
  getApplicationStatusTone,
  getJobAvailabilityTone,
  updateRecruiterApplicationStatus
} from '../../utils/recruitment-api'
import { dedupeLatestByJobId } from '../../utils/candidate-activity'
import { getEntrySession, hasRecruiterAccess, isAccountLoggedIn, showLoginRequired } from '../../utils/user-session'

interface ApplicationListItem {
  id: string
  jobId: string
  jobTitle: string
  companyName: string
  candidateName: string
  candidatePhone: string
  applyMessage: string
  status: string
  statusText: string
  statusTone: string
  jobStatusText: string
  jobStatusTone: string
  jobAvailable: boolean
  time: string
}

function mapApplication(item: MiniprogramApplication): ApplicationListItem {
  return {
    id: item.id,
    jobId: item.jobId,
    jobTitle: item.jobTitle || '本地岗位',
    companyName: item.companyName || '本地企业',
    candidateName: item.candidateName || '求职者',
    candidatePhone: item.candidatePhone || '',
    applyMessage: item.applyMessage || '',
    status: item.status,
    statusText: item.statusText || '已投递',
    statusTone: getApplicationStatusTone(item.status),
    jobStatusText: item.jobStatusText || '岗位状态未知',
    jobStatusTone: getJobAvailabilityTone(item.jobAvailable),
    jobAvailable: item.jobAvailable === true,
    time: formatRecruitmentTime(item.createdAt)
  }
}

Page({
  data: {
    mode: 'candidate',
    requestedMode: '',
    requestedStatus: '',
    title: '我的投递',
    subtitle: '投递后，招聘方会通过电话联系合适的求职者。',
    applications: [] as ApplicationListItem[],
    loading: false
  },

  onLoad(options: Record<string, string | undefined>) {
    this.setData({
      requestedMode: options.mode === 'candidate' ? 'candidate' : '',
      requestedStatus: options.status === 'INTERVIEW' ? 'INTERVIEW' : ''
    })
    this.syncMode()
  },

  onShow() {
    this.syncMode()
    if (!isAccountLoggedIn()) {
      showLoginRequired()
      return
    }
    this.loadApplications()
  },

  syncMode() {
    const session = getEntrySession()
    const isRecruiter = this.data.requestedMode === 'candidate'
      ? false
      : hasRecruiterAccess(session)
    this.setData({
      mode: isRecruiter ? 'recruiter' : 'candidate',
      title: isRecruiter ? '收到的简历' : (this.data.requestedStatus === 'INTERVIEW' ? '面试邀约' : '我的投递'),
      subtitle: isRecruiter
        ? '及时查看投递，合适就通过电话联系求职者。'
        : (this.data.requestedStatus === 'INTERVIEW' ? '这里是招聘方发来的面试邀约。' : '实时查看投递进展和岗位状态。')
    })
  },

  async loadApplications() {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const data = this.data.mode === 'recruiter'
        ? await fetchRecruiterApplications()
        : await fetchMyApplications()
      const records = this.data.mode === 'candidate' ? dedupeLatestByJobId(data) : data
      const filtered = this.data.requestedStatus
        ? records.filter((item) => item.status === this.data.requestedStatus)
        : records
      this.setData({ applications: filtered.map(mapApplication) })
    } catch (error: any) {
      this.setData({ applications: [] })
      wx.showToast({ title: error?.message || '列表加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onApplicationTap(e: WechatMiniprogram.TouchEvent) {
    if (this.data.mode !== 'candidate') return
    const jobId = String(e.currentTarget.dataset.jobId || '')
    const available = e.currentTarget.dataset.available === true || e.currentTarget.dataset.available === 'true'
    if (!jobId || !available) {
      wx.showToast({ title: '该岗位已下线或删除', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/job-detail/job-detail?id=${encodeURIComponent(jobId)}` })
  },

  onStatusTap(e: any) {
    if (this.data.mode !== 'recruiter') return
    const id = String(e.currentTarget.dataset.id || '')
    const item = this.data.applications.find((application: ApplicationListItem) => application.id === id)
    if (!item) return
    wx.showActionSheet({
      itemList: ['标记已查看', '已点击拨号', '邀请面试', '不合适'],
      success: (res) => {
        const statuses = ['VIEWED', 'CONTACTED', 'INTERVIEW', 'REJECTED']
        const status = statuses[res.tapIndex]
        if (status) {
          this.updateStatus(item.id, status)
        }
      }
    })
  },

  async onCandidatePhoneTap(e: any) {
    if (this.data.mode !== 'recruiter') return
    const id = String(e.currentTarget.dataset.id || '')
    const phone = String(e.currentTarget.dataset.phone || '')
    const item = this.data.applications.find((application: ApplicationListItem) => application.id === id)
    if (!item || !phone) return
    try {
      await updateRecruiterApplicationStatus(item.id, 'CONTACTED')
      this.setData({
        applications: this.data.applications.map((application: ApplicationListItem) => (
          application.id === item.id
            ? {
                ...application,
                status: 'CONTACTED',
                statusText: '已点击拨号',
                statusTone: getApplicationStatusTone('CONTACTED')
              }
            : application
        ))
      })
      wx.makePhoneCall({ phoneNumber: phone })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '拨号状态记录失败', icon: 'none' })
    }
  },

  async updateStatus(applicationId: string, status: string) {
    try {
      await updateRecruiterApplicationStatus(applicationId, status)
      wx.showToast({ title: '状态已更新', icon: 'success' })
      this.loadApplications()
    } catch (error: any) {
      wx.showToast({ title: error?.message || '状态更新失败', icon: 'none' })
    }
  }
})
