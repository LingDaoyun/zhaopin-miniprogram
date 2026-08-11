import {
  MiniprogramNotification,
  buildNotificationDetailUrl,
  fetchNotifications,
  markNotificationRead
} from '../../utils/notification-api'
import { formatRecruitmentTime } from '../../utils/recruitment-api'
import { buildSquarePostDetailUrl } from '../../utils/square-api'
import {
  AsyncRequestGate,
  createAsyncRequestGate,
  getStableSessionIdentity,
  hasSessionIdentityChanged,
  hasStableAccountSession,
  resetNotificationVisibleState
} from '../../utils/async-request-gate'
import { getEntrySession, showLoginRequired } from '../../utils/user-session'

interface NoticeListItem {
  id: string
  type: string
  title: string
  content: string
  relatedType?: string
  relatedId?: string
  publisherName?: string
  time: string
  read: boolean
}

function mapNotificationToNoticeItem(item: MiniprogramNotification): NoticeListItem {
  return {
    id: item.id,
    type: mapNotificationType(item.type),
    title: item.title || '系统通知',
    content: item.content || '',
    relatedType: item.relatedType,
    relatedId: item.relatedId,
    publisherName: item.publisherName || '',
    time: formatRecruitmentTime(item.createdAt),
    read: !!item.read
  }
}

function mapNotificationType(type?: string): string {
  if (type === 'JOB_APPLICATION') return 'application'
  if (type === 'COMPANY_REJECTED') return 'company'
  return 'system'
}

function isOfficialPostNotice(notice: NoticeListItem): boolean {
  return notice.relatedType === 'SQUARE_OFFICIAL_POST'
    || notice.relatedType === 'OFFICIAL_SQUARE_POST'
    || notice.relatedType === 'SQUARE_POST'
}

function getNotificationRequestGate(page: any): AsyncRequestGate {
  if (!page.notificationRequestGate) page.notificationRequestGate = createAsyncRequestGate()
  return page.notificationRequestGate as AsyncRequestGate
}

function getNotificationAuthIdentity(page: any): string {
  return page.notificationAuthIdentity || ''
}

function setNotificationAuthIdentity(page: any, identity: string): void {
  page.notificationAuthIdentity = identity
}

Page({
  data: {
    isLoggedIn: false,
    noticeList: [] as NoticeListItem[],
    noticeUnread: 0
  },

  onLoad() {
    this.syncLoginState()
    if (this.data.isLoggedIn) this.loadNotifications()
  },

  onShow() {
    this.syncLoginState()
    if (this.data.isLoggedIn) {
      this.loadNotifications()
      return
    }
    this.refreshTabBarUnread(0)
  },

  onHide() {
    getNotificationRequestGate(this).invalidate()
  },

  onUnload() {
    getNotificationRequestGate(this).invalidate()
  },

  async onNoticeTap(e: any) {
    const session = getEntrySession()
    if (!this.data.isLoggedIn || !hasStableAccountSession(session)) {
      this.syncLoginState()
      showLoginRequired()
      return
    }
    const id = String(e.currentTarget.dataset.id || '')
    const notice = this.data.noticeList.find((item: NoticeListItem) => item.id === id)
    if (!notice) return
    if (notice.relatedType === 'JOB_APPLICATION') {
      await this.markNoticeReadIfNeeded(notice)
      wx.navigateTo({
        url: `/pages/application-detail/application-detail?id=${encodeURIComponent(String(notice.relatedId || '').replace('application:', ''))}`
      })
      return
    }
    if (isOfficialPostNotice(notice) && notice.relatedId) {
      await this.markNoticeReadIfNeeded(notice)
      wx.navigateTo({ url: buildSquarePostDetailUrl(String(notice.relatedId)) })
      return
    }
    await this.markNoticeReadIfNeeded(notice)
    wx.navigateTo({ url: buildNotificationDetailUrl(notice.id) })
  },

  async markNoticeReadIfNeeded(notice: NoticeListItem) {
    if (notice.read) return
    const session = getEntrySession()
    const gate = getNotificationRequestGate(this)
    const ticket = gate.begin(session, 'notifications')
    try {
      await markNotificationRead(notice.id)
      if (!gate.isCurrent(ticket, getEntrySession(), 'notifications')) return
      const noticeList = this.data.noticeList.map((item: NoticeListItem) => (
        item.id === notice.id ? { ...item, read: true } : item
      ))
      const noticeUnread = noticeList.filter((item: NoticeListItem) => !item.read).length
      this.setData({ noticeList, noticeUnread })
      this.refreshTabBarUnread(noticeUnread)
    } catch {
      if (!hasStableAccountSession(getEntrySession())) this.syncLoginState()
      // Read-state persistence does not block opening a notification.
    }
  },

  onLoginRequiredTap() {
    showLoginRequired()
  },

  syncLoginState() {
    const session = getEntrySession()
    const isLoggedIn = hasStableAccountSession(session)
    const sessionChanged = hasSessionIdentityChanged(getNotificationAuthIdentity(this), session)
    if (!isLoggedIn) {
      const reset = resetNotificationVisibleState(getNotificationRequestGate(this), session, {
        noticeList: this.data.noticeList,
        unread: this.data.noticeUnread
      })
      setNotificationAuthIdentity(this, reset.authIdentity)
      this.setData({ isLoggedIn, noticeList: reset.noticeList, noticeUnread: reset.unread })
      this.refreshTabBarUnread(0)
      return
    }
    if (sessionChanged) {
      const reset = resetNotificationVisibleState(getNotificationRequestGate(this), session, {
        noticeList: this.data.noticeList,
        unread: this.data.noticeUnread
      })
      setNotificationAuthIdentity(this, reset.authIdentity)
      this.setData({
        isLoggedIn,
        noticeList: reset.noticeList,
        noticeUnread: reset.unread
      })
      this.refreshTabBarUnread(0)
      return
    }
    setNotificationAuthIdentity(this, getStableSessionIdentity(session))
    this.setData({ isLoggedIn })
  },

  async loadNotifications() {
    const session = getEntrySession()
    if (!hasStableAccountSession(session)) {
      getNotificationRequestGate(this).invalidate()
      this.setData({ noticeList: [], noticeUnread: 0 })
      this.refreshTabBarUnread(0)
      return
    }
    const gate = getNotificationRequestGate(this)
    const ticket = gate.begin(session, 'notifications')
    try {
      const notifications = await fetchNotifications()
      if (!gate.isCurrent(ticket, getEntrySession(), 'notifications')) return
      const noticeList = notifications.map(mapNotificationToNoticeItem)
      const noticeUnread = noticeList.filter((item) => !item.read).length
      this.setData({ noticeList, noticeUnread })
      this.refreshTabBarUnread(noticeUnread)
    } catch (error: any) {
      const currentSession = getEntrySession()
      if (!hasStableAccountSession(currentSession)) {
        this.syncLoginState()
        return
      }
      if (!gate.isCurrent(ticket, currentSession, 'notifications')) return
      this.setData({ noticeList: [], noticeUnread: 0 })
      this.refreshTabBarUnread(0)
      wx.showToast({ title: error?.message || '通知加载失败', icon: 'none' })
    }
  },

  refreshTabBarUnread(unread: number) {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2, unread })
    }
  }
})
