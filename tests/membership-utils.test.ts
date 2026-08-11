import {
  buildMembershipPlanCards,
  buildMembershipSummary,
  buildMembershipRequestPayload,
  createMembershipOpenConsultationText,
  MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_DELAY_MS,
  MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL,
  moveMembershipPlanIndex
} from '../miniprogram/utils/membership-utils'

const freeSummary = buildMembershipSummary({
  activeMember: false,
  resumeViewQuotaRemaining: 0,
  maxActiveJobsPerCompany: 1,
  freeRefreshIntervalDays: 3
})

assertEqual(freeSummary.statusText, '免费版')
assertEqual(freeSummary.primaryTip, '开通会员后可发布3个岗位、查看求职者联系方式')
assertEqual(freeSummary.jobLimitText, '1个在招/待审岗位')
assertEqual(freeSummary.refreshText, '每3天可刷新1次')

const activeSummary = buildMembershipSummary({
  activeMember: true,
  planName: '月会员',
  expiresAt: '2026-08-19 23:59:59',
  resumeViewQuotaTotal: 200,
  resumeViewQuotaUsed: 35,
  resumeViewQuotaRemaining: 165,
  maxActiveJobsPerCompany: 3,
  dailyRefreshLimit: 3
})

assertEqual(activeSummary.statusText, '月会员')
assertEqual(activeSummary.primaryTip, '会员有效期至 2026-08-19')
assertEqual(activeSummary.resumeQuotaText, '165/200份')
assertEqual(activeSummary.jobLimitText, '3个在招/待审岗位')
assertEqual(activeSummary.refreshText, '每天3次刷新置顶')

const plans = buildMembershipPlanCards()
assertJsonEqual(
  plans.map((item) => item.code),
  ['WEEKLY', 'FIFTEEN_DAYS', 'MONTHLY', 'QUARTERLY', 'HALF_YEAR', 'YEARLY']
)
assertEqual(plans[2].highlight, true)
assertOk(createMembershipOpenConsultationText('测试门店', 'MONTHLY').includes('测试门店'))
assertOk(createMembershipOpenConsultationText('测试门店', 'MONTHLY').includes('一个月'))

const payload = buildMembershipRequestPayload({
  companyId: '10001',
  companyName: '测试门店',
  planCode: 'MONTHLY',
  contact: '13800138000'
})
assertEqual(payload.scene, '企业会员开通申请')
assertEqual(payload.contact, '13800138000')
assertOk(payload.content.includes('公司ID：10001'))
assertOk(payload.content.includes('套餐：一个月'))
assertOk(payload.content.includes('请后台开通或联系确认'))

assertEqual(moveMembershipPlanIndex(2, -1, plans.length), 1)
assertEqual(moveMembershipPlanIndex(2, 1, plans.length), 3)
assertEqual(moveMembershipPlanIndex(0, -1, plans.length), 0)
assertEqual(moveMembershipPlanIndex(plans.length - 1, 1, plans.length), plans.length - 1)
assertEqual(moveMembershipPlanIndex(99, 1, plans.length), plans.length - 1)
assertEqual(moveMembershipPlanIndex(-2, -1, plans.length), 0)

assertEqual(MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL, '/pages/company-select/company-select')
assertEqual(MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_DELAY_MS, 700)

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
  }
}

function assertJsonEqual(actual: unknown, expected: unknown): void {
  const actualJson = JSON.stringify(actual)
  const expectedJson = JSON.stringify(expected)
  if (actualJson !== expectedJson) {
    throw new Error(`Expected ${expectedJson}, got ${actualJson}`)
  }
}

function assertOk(value: boolean): void {
  if (!value) {
    throw new Error('Expected value to be truthy')
  }
}
