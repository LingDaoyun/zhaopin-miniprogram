import { request } from './request'
import { getEntrySession } from './user-session'

export interface MiniprogramApplication {
  id: string
  jobId: string
  companyId?: string
  jobTitle: string
  companyName: string
  jobStatus?: string
  jobStatusText?: string
  jobAvailable?: boolean
  candidateName?: string
  candidatePhone?: string
  candidateAge?: number
  candidateGender?: number
  attachmentName?: string
  attachmentUrl?: string
  applyMessage?: string
  status: string
  statusText: string
  recruiterRemark?: string
  viewedAt?: string
  contactedAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface ApplyJobPayload {
  jobId: string
  applyMessage?: string
  contactConsent: true
}

export function applyJob(payload: ApplyJobPayload): Promise<MiniprogramApplication> {
  return request<MiniprogramApplication>({
    url: '/miniprogram/applications',
    method: 'POST',
    data: payload
  })
}

export function fetchMyApplications(): Promise<MiniprogramApplication[]> {
  return request<MiniprogramApplication[]>({
    url: '/miniprogram/applications/my'
  })
}

export function fetchRecruiterApplications(status = ''): Promise<MiniprogramApplication[]> {
  const session = getEntrySession()
  const params: Record<string, string | number | undefined> = {
    companyId: session.activeCompanyId,
    status
  }
  return request<MiniprogramApplication[]>({
    url: `/miniprogram/recruiter/applications${toQuery(params)}`
  })
}

export function updateRecruiterApplicationStatus(
  applicationId: string,
  status: string,
  recruiterRemark = ''
): Promise<MiniprogramApplication> {
  return request<MiniprogramApplication>({
    url: `/miniprogram/recruiter/applications/${applicationId}/status`,
    method: 'PUT',
    data: {
      status,
      recruiterRemark
    }
  })
}

export function formatRecruitmentTime(dateText?: string): string {
  if (!dateText) return ''
  const normalized = dateText.replace(/-/g, '/')
  const date = new Date(normalized)
  const timestamp = date.getTime()
  if (Number.isNaN(timestamp)) return ''
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const messageDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  if (messageDay === today) {
    return `${date.getHours()}:${minutes}`
  }
  if (messageDay === today - 86400000) {
    return `昨天 ${date.getHours()}:${minutes}`
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function getApplicationStatusTone(status?: string): string {
  const tones: Record<string, string> = {
    SUBMITTED: 'orange',
    VIEWED: 'green',
    CONTACTED: 'green',
    INTERVIEW: 'green',
    REJECTED: 'gray',
    WITHDRAWN: 'gray'
  }
  return tones[status || ''] || 'orange'
}

export function getJobAvailabilityTone(available?: boolean): string {
  return available ? 'green' : 'gray'
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const parts = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== '')
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key]))}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}
