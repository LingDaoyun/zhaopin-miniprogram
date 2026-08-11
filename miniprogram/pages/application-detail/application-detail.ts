import {
  MiniprogramApplication,
  fetchRecruiterApplications,
  formatRecruitmentTime,
  updateRecruiterApplicationStatus
} from '../../utils/recruitment-api'
import { resolveFileUrl } from '../../utils/request'
import { getAuthToken } from '../../utils/user-session'

interface ApplicationDetailView {
  id: string
  jobTitle: string
  companyName: string
  candidateName: string
  candidatePhone: string
  candidateAgeText: string
  candidateGenderText: string
  applyMessage: string
  statusText: string
  attachmentName: string
  attachmentUrl: string
  createdAtText: string
}

function mapApplicationDetail(item: MiniprogramApplication): ApplicationDetailView {
  return {
    id: item.id,
    jobTitle: item.jobTitle || '本地岗位',
    companyName: item.companyName || '本地企业',
    candidateName: item.candidateName || '求职者',
    candidatePhone: item.candidatePhone || '',
    candidateAgeText: item.candidateAge ? `${item.candidateAge}岁` : '未填写',
    candidateGenderText: formatGenderText(item.candidateGender),
    applyMessage: item.applyMessage || '求职者暂未填写留言。',
    statusText: item.statusText || '已投递',
    attachmentName: item.attachmentName || '详情简历',
    attachmentUrl: item.attachmentUrl || '',
    createdAtText: formatRecruitmentTime(item.createdAt)
  }
}

function formatGenderText(gender?: number): string {
  if (gender === 1) return '男'
  if (gender === 0) return '女'
  return '未填写'
}

function buildDownloadHeaders(): Record<string, string> {
  const token = getAuthToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

Page({
  data: {
    id: '',
    item: null as ApplicationDetailView | null,
    loading: true,
    errorMessage: ''
  },

  onLoad(options: Record<string, string | undefined>) {
    const id = String(options.id || '')
    this.setData({ id, item: null, loading: true, errorMessage: '' })
    if (!id) {
      this.setData({ loading: false, errorMessage: '没有找到这条投递信息' })
      return
    }
    this.loadApplication(id)
  },

  async loadApplication(id: string) {
    this.setData({ loading: true, errorMessage: '' })
    try {
      const applications = await fetchRecruiterApplications()
      const application = applications.find((application) => application.id === id)
      if (!application) {
        this.setData({ item: null, loading: false, errorMessage: '没有找到这条投递信息' })
        return
      }
      if (application.status === 'SUBMITTED') {
        await updateRecruiterApplicationStatus(application.id, 'VIEWED')
        application.status = 'VIEWED'
        application.statusText = '已查看'
      }
      this.setData({ item: mapApplicationDetail(application), loading: false })
    } catch (error: any) {
      this.setData({
        item: null,
        loading: false,
        errorMessage: error?.message || '投递详情加载失败'
      })
    }
  },

  onRetryTap() {
    if (this.data.id) this.loadApplication(this.data.id)
  },

  async onPhoneTap() {
    const phone = this.data.item?.candidatePhone
    if (!phone || !this.data.item) return
    try {
      await updateRecruiterApplicationStatus(this.data.item.id, 'CONTACTED')
      this.setData({
        item: {
          ...this.data.item,
          statusText: '已点击拨号'
        }
      })
    } catch {
      wx.showToast({ title: '拨号状态记录失败', icon: 'none' })
      return
    }
    wx.makePhoneCall({
      phoneNumber: phone,
      fail: () => wx.showToast({ title: '拨号失败，请检查手机权限', icon: 'none' })
    })
  },

  onResumeTap() {
    const url = this.data.item?.attachmentUrl
    if (!url) {
      wx.showToast({ title: '求职者未上传附件简历', icon: 'none' })
      return
    }
    wx.showLoading({ title: '正在打开' })
    wx.downloadFile({
      url: resolveFileUrl(url),
      header: buildDownloadHeaders(),
      success: (res) => {
        if (res.statusCode !== 200) {
          wx.showToast({ title: '简历下载失败', icon: 'none' })
          return
        }
        wx.openDocument({
          filePath: res.tempFilePath,
          showMenu: true,
          fail: () => wx.showToast({ title: '简历打开失败', icon: 'none' })
        })
      },
      fail: () => wx.showToast({ title: '简历下载失败', icon: 'none' }),
      complete: () => wx.hideLoading()
    })
  }
})
