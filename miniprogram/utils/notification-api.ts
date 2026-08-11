import { request } from './request'
import {
  MiniprogramApplication,
  fetchRecruiterApplications,
  updateRecruiterApplicationStatus
} from './recruitment-api'
import { getEntrySession, hasRecruiterAccess } from './user-session'

export interface MiniprogramNotification {
  id: string
  type: string
  title: string
  content: string
  publisherName?: string
  relatedType?: string
  relatedId?: string
  read: boolean
  readAt?: string
  createdAt?: string
}

export async function fetchNotifications(): Promise<MiniprogramNotification[]> {
  const systemNotifications = await request<MiniprogramNotification[]>({
    url: '/miniprogram/account/notifications'
  })
  const session = getEntrySession()
  if (!hasRecruiterAccess(session)) {
    return systemNotifications
  }
  try {
    const applicationNotifications = (await fetchRecruiterApplications()).map(mapApplicationNotification)
    return systemNotifications.concat(applicationNotifications).sort(compareNotificationTimeDesc)
  } catch {
    return systemNotifications
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (notificationId.startsWith('application:')) {
    const applicationId = notificationId.replace('application:', '')
    await updateRecruiterApplicationStatus(applicationId, 'VIEWED')
    return
  }
  return request<void>({
    url: `/miniprogram/account/notifications/${notificationId}/read`,
    method: 'PUT'
  })
}

export function buildNotificationDetailUrl(id: string): string {
  return `/pages/notification-detail/notification-detail?id=${encodeURIComponent(id)}`
}

function mapApplicationNotification(application: MiniprogramApplication): MiniprogramNotification {
  const candidateName = application.candidateName || '求职者'
  const jobTitle = application.jobTitle || '本地岗位'
  const message = application.applyMessage ? `留言：${application.applyMessage}` : '请及时查看投递信息。'
  return {
    id: `application:${application.id}`,
    type: 'JOB_APPLICATION',
    title: '收到新的投递',
    content: `${candidateName}投递了「${jobTitle}」。${message}`,
    publisherName: '',
    relatedType: 'JOB_APPLICATION',
    relatedId: application.id,
    read: application.status !== 'SUBMITTED',
    readAt: application.viewedAt || application.contactedAt,
    createdAt: application.createdAt
  }
}

function compareNotificationTimeDesc(a: MiniprogramNotification, b: MiniprogramNotification): number {
  return toTimestamp(b.createdAt) - toTimestamp(a.createdAt)
}

function toTimestamp(value?: string): number {
  if (!value) return 0
  const timestamp = new Date(value.replace(/-/g, '/')).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}
