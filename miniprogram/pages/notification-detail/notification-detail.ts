import {
  MiniprogramNotification,
  fetchNotifications,
  markNotificationRead
} from '../../utils/notification-api'
import { formatRecruitmentTime } from '../../utils/recruitment-api'
import {
  AsyncRequestGate,
  createAsyncRequestGate,
  hasStableAccountSession
} from '../../utils/async-request-gate'
import { getEntrySession, showLoginRequired } from '../../utils/user-session'

interface NotificationDetailRequestState {
  requestGate?: AsyncRequestGate
}

interface NotificationDetailView extends MiniprogramNotification {
  displayTime: string
}

function getRequestGate(page: NotificationDetailRequestState): AsyncRequestGate {
  if (!page.requestGate) page.requestGate = createAsyncRequestGate()
  return page.requestGate
}

function toDetailView(notification: MiniprogramNotification): NotificationDetailView {
  return {
    ...notification,
    displayTime: formatRecruitmentTime(notification.createdAt)
  }
}

Page({
  data: {
    id: '',
    notice: null as NotificationDetailView | null,
    loading: true,
    errorMessage: ''
  },

  onLoad(options: Record<string, string | undefined>) {
    const id = String(options.id || '')
    this.setData({ id, notice: null, loading: true, errorMessage: '' })
    if (!id) {
      this.setData({ loading: false, errorMessage: '没有找到这条通知' })
      return
    }
    this.loadNotification(id)
  },

  onUnload() {
    const page = this as typeof this & NotificationDetailRequestState
    page.requestGate?.invalidate()
  },

  async loadNotification(id: string): Promise<void> {
    const session = getEntrySession()
    if (!hasStableAccountSession(session)) {
      this.setData({ notice: null, loading: false, errorMessage: '登录后可以查看通知详情' })
      showLoginRequired()
      return
    }

    const page = this as typeof this & NotificationDetailRequestState
    const gate = getRequestGate(page)
    const ticket = gate.begin(session, 'notification-detail')
    this.setData({ loading: true, errorMessage: '' })
    try {
      const notifications = await fetchNotifications()
      if (!gate.isCurrent(ticket, getEntrySession(), 'notification-detail')) return
      const notification = notifications.find((notification) => notification.id === id)
      if (!notification) {
        this.setData({ notice: null, loading: false, errorMessage: '没有找到这条通知' })
        return
      }
      this.setData({ notice: toDetailView(notification), loading: false })
      if (!notification.read) {
        await markNotificationRead(notification.id)
        if (!gate.isCurrent(ticket, getEntrySession(), 'notification-detail')) return
        this.setData({ notice: toDetailView({ ...notification, read: true }) })
      }
    } catch (error: any) {
      if (!gate.isCurrent(ticket, getEntrySession(), 'notification-detail')) return
      this.setData({
        notice: null,
        loading: false,
        errorMessage: error?.message || '通知详情加载失败'
      })
    }
  },

  onRetryTap() {
    if (this.data.id) return this.loadNotification(this.data.id)
    return Promise.resolve()
  }
})
