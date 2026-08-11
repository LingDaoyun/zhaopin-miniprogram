import { request, uploadFile } from './request'

export interface CandidateProfileCompletion {
  profileCompletionRequired: boolean
  completionPercent: number
  basic: {
    userId: number
    realName?: string
    phone?: string
    age?: number
    gender?: number
    city?: string
    currentStatus?: string
  }
  intention: {
    id?: number
    expectedCity?: string
    expectedSalaryMin?: number
    expectedSalaryMax?: number
    expectedPosition?: string
    jobType?: string
    currentStatus?: string
    skills?: string
    selfEvaluation?: string
    attachmentFileId?: string
    attachmentName?: string
    attachmentUrl?: string
    attachmentContentType?: string
    attachmentSize?: number
  }
}

export interface CandidateProfileSavePayload {
  realName: string
  phone: string
  age: number
  gender?: number
  city?: string
  currentStatus?: string
  expectedPosition: string
  expectedCity?: string
  expectedSalaryMin?: number
  expectedSalaryMax?: number
  jobType: string
  skills: string
  selfEvaluation?: string
  attachmentFileId?: string
  attachmentName?: string
  attachmentUrl?: string
  attachmentContentType?: string
  attachmentSize?: number
}

export interface CandidateJobIntentionSavePayload {
  expectedPosition: string
}

export interface ResumeAttachmentUploadResult {
  fileId: string
  filePath: string
  url: string
  originalName: string
  fileSize: number
  contentType: string
}

export function fetchCandidateProfileCompletion(): Promise<CandidateProfileCompletion> {
  return request<CandidateProfileCompletion>({
    url: '/miniprogram/candidate/profile-completion'
  })
}

export function saveCandidateProfileCompletion(
  data: CandidateProfileSavePayload
): Promise<CandidateProfileCompletion> {
  return request<CandidateProfileCompletion>({
    url: '/miniprogram/candidate/profile-completion',
    method: 'PUT',
    data
  })
}

export function saveCandidateJobIntention(
  data: CandidateJobIntentionSavePayload
): Promise<CandidateProfileCompletion> {
  return request<CandidateProfileCompletion>({
    url: '/miniprogram/candidate/job-intention',
    method: 'PUT',
    data
  })
}

export function uploadResumeAttachment(
  filePath: string,
  originalName?: string
): Promise<ResumeAttachmentUploadResult> {
  return uploadFile<ResumeAttachmentUploadResult>({
    url: '/miniprogram/candidate/resume-attachment',
    filePath,
    formData: originalName
      ? { originalName }
      : undefined
  })
}
