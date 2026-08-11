import { fetchRecruiterCompanyMembership, fetchRecruiterJobStats, RecruiterJobStats } from './recruiter-api'
import { CompanyMembershipInfo } from './user-session'

export interface RecruiterJobPublishDecision {
  allowed: boolean
  activeJobs: number
  maxActiveJobs: number
  activeMember: boolean
  message: string
}

export interface RecruiterJobPublishLimitOptions {
  companyId?: number | string
}

export function decideRecruiterJobPublish(
  membership: Pick<CompanyMembershipInfo, 'activeMember' | 'maxActiveJobsPerCompany'>,
  stats: Pick<RecruiterJobStats, 'draftJobs' | 'publishedJobs'>
): RecruiterJobPublishDecision {
  const activeMember = !!membership.activeMember
  const activeJobs = Math.max(0, Number(stats.draftJobs || 0)) + Math.max(0, Number(stats.publishedJobs || 0))
  const maxActiveJobs = activeMember ? Math.max(1, Number(membership.maxActiveJobsPerCompany || 3)) : 1
  const allowed = activeJobs < maxActiveJobs
  return {
    allowed,
    activeJobs,
    maxActiveJobs,
    activeMember,
    message: allowed
      ? ''
      : activeMember
      ? `会员公司最多可同时发布${maxActiveJobs}个岗位，请先下架或删除一个岗位。`
      : '免费公司只能同时发布1个岗位，开通会员后可发布3个。'
  }
}

export async function checkRecruiterJobPublishCapacity(
  companyId: number | string
): Promise<RecruiterJobPublishDecision> {
  const [membership, stats] = await Promise.all([
    fetchRecruiterCompanyMembership(companyId),
    fetchRecruiterJobStats(companyId)
  ])
  return decideRecruiterJobPublish(membership, stats)
}

export function showRecruiterJobPublishLimit(
  decision: RecruiterJobPublishDecision,
  options: RecruiterJobPublishLimitOptions = {}
) {
  wx.showModal({
    title: '发布名额已用完',
    content: decision.message,
    showCancel: true,
    confirmText: decision.activeMember ? '管理岗位' : '去开通',
    cancelText: '知道了',
    success: (res) => {
      if (!res.confirm) return
      if (decision.activeMember) {
        wx.navigateTo({ url: '/pages/job-manage/job-manage' })
        return
      }
      const query = options.companyId ? `?companyId=${encodeURIComponent(String(options.companyId))}` : ''
      wx.navigateTo({ url: `/pages/company-membership/company-membership${query}` })
    }
  })
}
