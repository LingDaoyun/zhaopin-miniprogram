import { CompanyMembershipInfo } from './user-session'

export interface MembershipSummary {
  statusText: string
  statusTone: 'active' | 'free'
  primaryTip: string
  expiresText: string
  resumeQuotaText: string
  jobLimitText: string
  refreshText: string
  contactText: string
}

export interface MembershipPlanCard {
  code: string
  label: string
  period: string
  desc: string
  highlight: boolean
}

export interface MembershipRequestInput {
  companyId: string
  companyName: string
  planCode: string
  contact?: string
}

export interface MembershipRequestPayload {
  scene: string
  contact?: string
  content: string
}

export const MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL = '/pages/company-select/company-select'
export const MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_DELAY_MS = 700

const membershipPlans: MembershipPlanCard[] = [
  { code: 'WEEKLY', label: '自然周', period: '一周', desc: '短期急招先试用', highlight: false },
  { code: 'FIFTEEN_DAYS', label: '15天', period: '半个月', desc: '小批量招聘更灵活', highlight: false },
  { code: 'MONTHLY', label: '一个月', period: '自然月顺延', desc: '县域门店常用套餐', highlight: true },
  { code: 'QUARTERLY', label: '一季度', period: '季度顺延', desc: '连续招聘更省心', highlight: false },
  { code: 'HALF_YEAR', label: '半年', period: '半年有效', desc: '长期用工更稳定', highlight: false },
  { code: 'YEARLY', label: '一年', period: '一年有效', desc: '全年招聘全功能开放', highlight: false }
]

export function buildMembershipSummary(membership?: CompanyMembershipInfo): MembershipSummary {
  const activeMember = !!membership?.activeMember
  const quotaTotal = Math.max(0, Number(membership?.resumeViewQuotaTotal || 0))
  const quotaRemaining = Math.max(0, Number(membership?.resumeViewQuotaRemaining || 0))
  const maxJobs = activeMember
    ? Math.max(1, Number(membership?.maxActiveJobsPerCompany || 3))
    : 1
  const refreshDays = Math.max(1, Number(membership?.freeRefreshIntervalDays || 3))
  const dailyRefreshLimit = Math.max(1, Number(membership?.dailyRefreshLimit || 3))
  const date = formatDate(membership?.expiresAt)

  return {
    statusText: activeMember ? membership?.planName || '企业会员' : '免费版',
    statusTone: activeMember ? 'active' : 'free',
    primaryTip: activeMember && date
      ? `会员有效期至 ${date}`
      : '开通会员后可发布3个岗位、查看求职者联系方式',
    expiresText: activeMember ? date || '有效期读取中' : '暂未开通',
    resumeQuotaText: activeMember ? `${quotaRemaining}/${quotaTotal || 200}份` : '0/0份',
    jobLimitText: `${maxJobs}个在招/待审岗位`,
    refreshText: activeMember ? `每天${dailyRefreshLimit}次刷新置顶` : `每${refreshDays}天可刷新1次`,
    contactText: activeMember ? '可查看求职者联系方式' : '仅可查看非敏感简历信息'
  }
}

export function buildMembershipPlanCards(): MembershipPlanCard[] {
  return membershipPlans.map((item) => ({ ...item }))
}

export function createMembershipOpenConsultationText(companyName: string, planCode: string): string {
  const plan = membershipPlans.find((item) => item.code === planCode)
  const planLabel = plan ? plan.label : '企业会员'
  return `我想给「${companyName || '当前公司'}」开通${planLabel}，请帮我处理。`
}

export function buildMembershipRequestPayload(input: MembershipRequestInput): MembershipRequestPayload {
  const plan = membershipPlans.find((item) => item.code === input.planCode)
  const planLabel = plan ? plan.label : '企业会员'
  const content = [
    '企业会员开通申请',
    `公司：${input.companyName || '当前公司'}`,
    `公司ID：${input.companyId}`,
    `套餐：${planLabel}`,
    `套餐代码：${input.planCode}`,
    '请后台开通或联系确认。'
  ].join('\n')
  return {
    scene: '企业会员开通申请',
    contact: input.contact,
    content
  }
}

export function moveMembershipPlanIndex(current: number, step: number, total: number): number {
  if (total <= 0) return 0
  const normalizedCurrent = Math.max(0, Math.min(current, total - 1))
  return Math.max(0, Math.min(normalizedCurrent + step, total - 1))
}

function formatDate(value?: string): string {
  if (!value) return ''
  return value.slice(0, 10)
}
