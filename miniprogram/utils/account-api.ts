import { request, uploadFile } from './request'
import { FeedbackRecord, buildFeedbackSceneQuery } from './feedback-utils'

export interface AvatarUpdateResult {
  avatarUrl: string
  originalName?: string
  fileSize?: number
  contentType?: string
}

export function updateAccountAvatar(avatarUrl: string): Promise<AvatarUpdateResult> {
  return request<AvatarUpdateResult>({
    url: '/miniprogram/account/avatar',
    method: 'PUT',
    data: { avatarUrl }
  })
}

export function uploadAccountAvatar(filePath: string): Promise<AvatarUpdateResult> {
  return uploadFile<AvatarUpdateResult>({
    url: '/miniprogram/account/avatar',
    filePath
  })
}

export interface FeedbackPayload {
  scene?: string
  contact?: string
  content: string
}

export interface FeedbackContactSetting {
  adminWechatQrFileId?: string
  adminWechatQrUrl?: string
}

export function submitMiniprogramFeedback(data: FeedbackPayload): Promise<{ id: string; status: string }> {
  return request<{ id: string; status: string }>({
    url: '/miniprogram/feedback',
    method: 'POST',
    data
  })
}

export function fetchMiniprogramFeedbackList(scene?: string): Promise<FeedbackRecord[]> {
  return request<FeedbackRecord[]>({
    url: `/miniprogram/feedback${buildFeedbackSceneQuery(scene)}`
  })
}

export function fetchMiniprogramFeedbackContactSetting(): Promise<FeedbackContactSetting> {
  return request<FeedbackContactSetting>({
    url: '/miniprogram/feedback/contact-setting',
    auth: false
  })
}
