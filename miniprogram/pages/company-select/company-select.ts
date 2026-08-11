import { fetchRecruiterCompanies } from '../../utils/recruiter-api'
import { isUnauthorizedError } from '../../utils/request'
import { RecruiterCompanyInfo, clearAccountSession, saveActiveRecruiterCompany } from '../../utils/user-session'

function isCompanyApproved(company: RecruiterCompanyInfo): boolean {
  return company.verificationStatus === 'APPROVED'
}

function showCompanyUnavailable(company: RecruiterCompanyInfo) {
  const rejected = company.verificationStatus === 'REJECTED'
  wx.showModal({
    title: rejected ? '公司审核未通过' : '公司正在审核中',
    content: rejected
      ? (company.rejectReason ? `未通过原因：${company.rejectReason}` : '当前公司审核未通过，请修改资料后重新提交。')
      : '当前公司正在审核中，审核通过后才能进入招聘工作台。',
    showCancel: false,
    confirmText: '知道了'
  })
}

Page({
  data: {
    loading: true,
    companies: [] as RecruiterCompanyInfo[],
    canRegisterCompany: true,
    emptyTitle: '还没有绑定公司',
    emptyDesc: '可以先登记一家新公司，提交后你就是这家公司的老板，审核通过后就能发布岗位和处理简历。',
    registerTitle: '注册新公司',
    registerDesc: '已有公司也可以继续登记新的门店、工厂或直营网点。',
    loadFailed: false
  },

  onLoad() {
    this.loadCompanies()
  },

  async loadCompanies() {
    this.setData({ loading: true, loadFailed: false })
    try {
      const companies = await fetchRecruiterCompanies()
      this.setData({
        companies,
        loading: false,
        loadFailed: false,
        canRegisterCompany: true,
        emptyTitle: '还没有绑定公司',
        emptyDesc: '可以先登记一家新公司，提交后你就是这家公司的老板，审核通过后就能发布岗位和处理简历。'
      })
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        clearAccountSession()
        this.setData({
          loading: false,
          loadFailed: false,
          companies: [],
          canRegisterCompany: false,
          emptyTitle: '登录已过期',
          emptyDesc: '请重新授权手机号后进入招聘端。'
        })
        wx.showModal({
          title: '登录已过期',
          content: '请回到入口重新进行微信授权登录。',
          confirmText: '去登录',
          showCancel: false,
          success: () => {
            wx.redirectTo({
              url: '/pages/home/home',
              fail: () => wx.reLaunch({ url: '/pages/home/home' })
            })
          }
        })
        return
      }

      if (error?.statusCode === 403) {
        this.setData({
          loading: false,
          loadFailed: false,
          companies: [],
          canRegisterCompany: true,
          emptyTitle: '当前暂无招聘权限',
          emptyDesc: '该账号暂未绑定招聘角色，先登记公司绑定后再试。'
        })
        return
      }

      this.setData({
        loading: false,
        loadFailed: true,
        companies: [],
        canRegisterCompany: true,
        emptyTitle: '公司列表没加载出来',
        emptyDesc: error?.message || '网络不稳定或后端暂时不可用。你可以重新加载，也可以先登记一家新公司。'
      })
      wx.showToast({ title: error?.message || '读取公司失败', icon: 'none' })
    }
  },

  onCompanyTap(e: any) {
    const index = Number(e.currentTarget.dataset.index || 0)
    const company = this.data.companies[index]
    if (!company) return
    if (!isCompanyApproved(company)) {
      showCompanyUnavailable(company)
      return
    }
    saveActiveRecruiterCompany(company)
    wx.showToast({ title: '已选择公司', icon: 'success' })
    setTimeout(() => {
      wx.switchTab({ url: '/pages/profile/profile' })
    }, 300)
  },

  onRegisterTap() {
    wx.navigateTo({ url: '/pages/company-register/company-register' })
  },

  onResubmitTap(e: any) {
    const index = Number(e.currentTarget.dataset.index || 0)
    const company = this.data.companies[index]
    if (!company) return
    if (company.role !== 'COMPANY_OWNER') {
      wx.showToast({ title: '只有老板可以重新提交', icon: 'none' })
      return
    }
    wx.navigateTo({
      url: `/pages/company-register/company-register?mode=resubmit&companyId=${company.id}`
    })
  },

  onMembershipTap(e: any) {
    const index = Number(e.currentTarget.dataset.index || 0)
    const company = this.data.companies[index]
    if (!company) return
    wx.navigateTo({
      url: `/pages/company-membership/company-membership?companyId=${encodeURIComponent(String(company.id))}&companyName=${encodeURIComponent(company.shortName || company.name)}`
    })
  },

  onReloadTap() {
    this.loadCompanies()
  },

  onBackProfileTap() {
    wx.switchTab({ url: '/pages/profile/profile' })
  }
})
