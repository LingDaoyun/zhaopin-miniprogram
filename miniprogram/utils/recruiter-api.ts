import { CompanyMembershipInfo, RecruiterCompanyInfo } from './user-session'
import { request, uploadFile } from './request'
import { BackendJob, PageResult } from './jobs-api'

export interface CompanyRegisterForm {
  name: string
  shortName?: string
  unifiedSocialCreditCode?: string
  legalPersonName: string
  legalPersonPhone?: string
  contactName: string
  contactPhone: string
  contactEmail?: string
  address: string
  industry?: string
  scale?: string
  website?: string
  description?: string
  imageUrls?: string
  imageFileIds?: string[]
  businessLicenseUrl?: string
  businessLicenseFileIds?: string[]
  businessScope?: string
}

interface RecruiterRequestOptions {
  handleUnauthorized?: boolean
}

export function fetchRecruiterCompanies(options: RecruiterRequestOptions = {}): Promise<RecruiterCompanyInfo[]> {
  return request<RecruiterCompanyInfo[]>({
    url: '/miniprogram/recruiter/companies',
    handleUnauthorized: options.handleUnauthorized
  })
}

export function registerRecruiterCompany(data: CompanyRegisterForm): Promise<RecruiterCompanyInfo> {
  return request<RecruiterCompanyInfo>({
    url: '/miniprogram/recruiter/companies',
    method: 'POST',
    data
  })
}

export function fetchRecruiterCompanyRegistration(companyId: number | string): Promise<RecruiterCompanyInfo> {
  return request<RecruiterCompanyInfo>({
    url: `/miniprogram/recruiter/companies/${companyId}/registration`
  })
}

export function resubmitRecruiterCompany(
  companyId: number | string,
  data: CompanyRegisterForm
): Promise<RecruiterCompanyInfo> {
  return request<RecruiterCompanyInfo>({
    url: `/miniprogram/recruiter/companies/${companyId}/registration`,
    method: 'PUT',
    data
  })
}

export interface CompanyLicenseUploadResult {
  fileId: string
  filePath: string
  url: string
  originalName: string
  fileSize: number
  contentType: string
}

export function uploadCompanyLicense(filePath: string): Promise<CompanyLicenseUploadResult> {
  return uploadFile<CompanyLicenseUploadResult>({
    url: '/files/upload',
    filePath,
    formData: {
      bizType: 'company-license'
    }
  })
}

export function uploadCompanyOverviewImage(filePath: string): Promise<CompanyLicenseUploadResult> {
  return uploadFile<CompanyLicenseUploadResult>({
    url: '/files/upload',
    filePath,
    formData: {
      bizType: 'company-overview'
    }
  })
}

export interface RecruiterJobPayload {
  companyId: number | string
  clientSubmitKey?: string
  title: string
  department?: string
  jobType?: string
  headCount?: number
  description?: string
  salaryMin?: number
  salaryMax?: number
  regionCode: string
  address?: string
  contactName?: string
  contactPhone?: string
  contactWechat?: string
  experience?: string
  education?: string
  tags?: string
  requirement?: {
    skills?: string
    description?: string
  }
}

export interface RecruiterJobStats {
  totalJobs: number
  publishedJobs: number
  draftJobs: number
  closedJobs: number
  rejectedJobs: number
  viewCount: number
  viewerCount: number
}

export interface RecruiterJobViewer {
  jobId: string
  viewerUserId: string
  viewerName: string
  viewerAvatarUrl?: string
  viewerGender?: number
  viewerGenderText: string
  viewedAt: string
}

export interface RecruiterResumeContactUnlockResult {
  candidateUserId: string
  candidateJobIntentionId: string
  contactPhone: string
  contactText: string
  consumedQuota: boolean
}

export interface RecruiterMember {
  userId: number
  name?: string
  phone?: string
  role: 'COMPANY_OWNER' | 'HR'
  status: string
  joinedAt?: string
}

export interface RecruiterJobQuery {
  companyId: number | string
  status?: string
  page?: number
  pageSize?: number
}

export function createRecruiterJob(data: RecruiterJobPayload): Promise<BackendJob> {
  return request<BackendJob>({
    url: '/miniprogram/recruiter/jobs',
    method: 'POST',
    data
  })
}

export function updateRecruiterJob(jobId: number | string, data: RecruiterJobPayload): Promise<BackendJob> {
  return request<BackendJob>({
    url: `/miniprogram/recruiter/jobs/${jobId}`,
    method: 'PUT',
    data
  })
}

export function fetchRecruiterJobDetail(jobId: number | string): Promise<BackendJob> {
  return request<BackendJob>({
    url: `/miniprogram/recruiter/jobs/${jobId}`
  })
}

export function fetchRecruiterJobs(query: RecruiterJobQuery): Promise<PageResult<BackendJob>> {
  return request<PageResult<BackendJob>>({
    url: `/miniprogram/recruiter/jobs${toQuery({
      companyId: query.companyId,
      status: query.status,
      page: query.page,
      pageSize: query.pageSize
    })}`
  })
}

export function fetchRecruiterJobStats(companyId: number | string): Promise<RecruiterJobStats> {
  return request<RecruiterJobStats>({
    url: `/miniprogram/recruiter/jobs/stats?companyId=${encodeURIComponent(String(companyId))}`
  })
}

export function fetchRecruiterJobViewers(companyId: number | string): Promise<RecruiterJobViewer[]> {
  return request<RecruiterJobViewer[]>({
    url: `/miniprogram/recruiter/jobs/viewers?companyId=${encodeURIComponent(String(companyId))}`
  })
}

export function unlockRecruiterResumeContact(
  companyId: number | string,
  candidateUserId: number | string
): Promise<RecruiterResumeContactUnlockResult> {
  return request<RecruiterResumeContactUnlockResult>({
    url: `/miniprogram/recruiter/companies/${encodeURIComponent(String(companyId))}/resume-contacts/unlock`,
    method: 'POST',
    data: { candidateUserId: String(candidateUserId) }
  })
}

export function fetchRecruiterCompanyMembership(companyId: number | string): Promise<CompanyMembershipInfo> {
  return request<CompanyMembershipInfo>({
    url: `/miniprogram/recruiter/companies/${companyId}/membership`
  })
}

export function closeRecruiterJob(jobId: number | string, remark: string): Promise<void> {
  return request<void>({
    url: `/miniprogram/recruiter/jobs/${jobId}/close`,
    method: 'PUT',
    data: { remark }
  })
}

export function withdrawRecruiterJob(jobId: number | string): Promise<void> {
  return request<void>({
    url: `/miniprogram/recruiter/jobs/${jobId}/withdraw`,
    method: 'PUT'
  })
}

export function deleteRecruiterJob(jobId: number | string): Promise<void> {
  return request<void>({
    url: `/miniprogram/recruiter/jobs/${jobId}`,
    method: 'DELETE'
  })
}

export function appealRecruiterJob(jobId: number | string, remark: string): Promise<void> {
  return request<void>({
    url: `/miniprogram/recruiter/jobs/${jobId}/appeal`,
    method: 'PUT',
    data: { remark }
  })
}

export function reopenRecruiterJob(jobId: number | string): Promise<void> {
  return request<void>({
    url: `/miniprogram/recruiter/jobs/${jobId}/reopen`,
    method: 'PUT'
  })
}

export function resubmitRecruiterJob(jobId: number | string): Promise<void> {
  return request<void>({
    url: `/miniprogram/recruiter/jobs/${jobId}/resubmit`,
    method: 'PUT'
  })
}

export function refreshRecruiterJob(jobId: number | string): Promise<BackendJob> {
  return request<BackendJob>({
    url: `/miniprogram/recruiter/jobs/${jobId}/refresh`,
    method: 'POST'
  })
}

export function fetchRecruiterMembers(companyId: number | string): Promise<RecruiterMember[]> {
  return request<RecruiterMember[]>({
    url: `/miniprogram/recruiter/companies/${companyId}/members`
  })
}

export function addRecruiterHrMember(companyId: number | string, phone: string): Promise<RecruiterMember> {
  return request<RecruiterMember>({
    url: `/miniprogram/recruiter/companies/${companyId}/members`,
    method: 'POST',
    data: { phone }
  })
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const parts = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== '')
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key]))}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}
