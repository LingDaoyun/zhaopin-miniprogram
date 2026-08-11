import { submitMiniprogramFeedback } from '../../utils/account-api'
import { fetchRecruiterCompanyMembership } from '../../utils/recruiter-api'
import {
  buildMembershipPlanCards,
  buildMembershipRequestPayload,
  buildMembershipSummary,
  MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_DELAY_MS,
  MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL,
  MembershipPlanCard,
  MembershipSummary
} from '../../utils/membership-utils'
import { getEntrySession, handleSessionExpired } from '../../utils/user-session'
import { isUnauthorizedError } from '../../utils/request'

const membershipPlans = buildMembershipPlanCards()
const defaultPlanIndex = 2

Page({
  data: {
    loading: false,
    submitting: false,
    loadFailed: false,
    missingCompany: false,
    companyId: '',
    companyName: '当前公司',
    selectedPlanIndex: defaultPlanIndex,
    selectedPlan: membershipPlans[defaultPlanIndex] as MembershipPlanCard,
    summary: buildMembershipSummary() as MembershipSummary,
    plans: membershipPlans as MembershipPlanCard[],
    planLabels: membershipPlans.map((item) => `${item.label} · ${item.desc}`),
    benefits: [
      { title: '开放简历联系方式', desc: '会员企业可查看求职者手机号等联系方式' },
      { title: '赠送200份查看额度', desc: '用于广场简历联系方式解锁' },
      { title: '最多3个在招岗位', desc: '同一公司可同时发布更多岗位' },
      { title: '每天3次刷新置顶', desc: '岗位刷新后更容易进入首页展示' }
    ]
  },

  onLoad(options?: Record<string, string | undefined>) {
    const session = getEntrySession()
    const companyId = String(options?.companyId || session.activeCompanyId || '')
    const companyName = decodeRouteText(options?.companyName) || session.activeCompanyName || '当前公司'
    if (!companyId) {
      this.setData({
        missingCompany: true,
        companyName,
        loadFailed: false
      })
      return
    }
    this.setData({
      companyId,
      companyName,
      missingCompany: false
    })
    this.loadMembership()
  },

  async loadMembership() {
    if (!this.data.companyId) return
    this.setData({ loading: true, loadFailed: false })
    try {
      const membership = await fetchRecruiterCompanyMembership(this.data.companyId)
      this.setData({
        summary: buildMembershipSummary(membership),
        loading: false,
        loadFailed: false
      })
    } catch (error: any) {
      this.setData({ loading: false, loadFailed: true })
      wx.showToast({ title: error?.message || '会员信息加载失败', icon: 'none' })
    }
  },

  onReloadTap() {
    this.loadMembership()
  },

  onChooseCompanyTap() {
    wx.navigateTo({ url: '/pages/company-select/company-select' })
  },

  onBackProfileTap() {
    wx.switchTab({ url: '/pages/profile/profile' })
  },

  onPlanPickerChange(e: WechatMiniprogram.PickerChange) {
    const index = Math.max(0, Math.min(Number(e.detail.value || 0), this.data.plans.length - 1))
    this.setData({
      selectedPlanIndex: index,
      selectedPlan: this.data.plans[index]
    })
  },

  async onSubmitPlanTap() {
    if (this.data.submitting || !this.data.companyId) return
    const plan = this.data.plans[this.data.selectedPlanIndex]
    if (!plan) return
    this.setData({ submitting: true })
    try {
      const session = getEntrySession()
      await submitMiniprogramFeedback(buildMembershipRequestPayload({
        companyId: this.data.companyId,
        companyName: this.data.companyName,
        planCode: plan.code,
        contact: session.phone
      }))
      wx.showToast({ title: '已提交后台', icon: 'success' })
      setTimeout(() => {
        wx.redirectTo({ url: MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL })
      }, MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_DELAY_MS)
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        handleSessionExpired({ content: '登录已过期，请重新微信授权后再申请会员。' })
        return
      }
      wx.showToast({ title: error?.message || '提交失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  noop() {}
})

function decodeRouteText(value?: string): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
