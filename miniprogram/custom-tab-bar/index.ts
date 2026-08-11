import { fetchNotifications } from '../utils/notification-api'
import {
  AsyncRequestGate,
  createAsyncRequestGate,
  getStableSessionIdentity,
  hasSessionIdentityChanged,
  hasStableAccountSession,
  resetNotificationVisibleState
} from '../utils/async-request-gate'
import { getEntrySession } from '../utils/user-session'

function getNotificationRequestGate(component: any): AsyncRequestGate {
  if (!component.notificationRequestGate) component.notificationRequestGate = createAsyncRequestGate()
  return component.notificationRequestGate as AsyncRequestGate
}

function getNotificationAuthIdentity(component: any): string {
  return component.notificationAuthIdentity || ''
}

function setNotificationAuthIdentity(component: any, identity: string): void {
  component.notificationAuthIdentity = identity
}

Component({
  data: {
    selected: 0,
    hidden: false,
    unread: 0,
    list: [
      { pagePath: '/pages/jobs/jobs', text: '首页' },
      { pagePath: '/pages/square/square', text: '广场' },
      { pagePath: '/pages/messages/messages', text: '通知' },
      { pagePath: '/pages/profile/profile', text: '我的' }
    ]
  },
  lifetimes: {
    attached() {
      this.refreshUnread()
    },
    detached() {
      getNotificationRequestGate(this).invalidate()
    }
  },
  pageLifetimes: {
    show() {
      this.refreshUnread()
    },
    hide() {
      getNotificationRequestGate(this).invalidate()
    }
  },
  methods: {
    async handleSessionChange() {
      const session = getEntrySession()
      const reset = resetNotificationVisibleState(getNotificationRequestGate(this), session, {
        noticeList: [] as never[],
        unread: this.data.unread
      })
      setNotificationAuthIdentity(this, reset.authIdentity)
      this.setData({ unread: reset.unread })
      if (reset.shouldRefresh) await this.refreshUnread()
    },
    async refreshUnread() {
      const session = getEntrySession()
      const gate = getNotificationRequestGate(this)
      if (!hasStableAccountSession(session)) {
        gate.invalidate()
        setNotificationAuthIdentity(this, '')
        this.setData({ unread: 0 })
        return
      }
      if (hasSessionIdentityChanged(getNotificationAuthIdentity(this), session)) {
        gate.invalidate()
        setNotificationAuthIdentity(this, getStableSessionIdentity(session))
        this.setData({ unread: 0 })
      }
      const ticket = gate.begin(session, 'notifications')
      try {
        const notifications = await fetchNotifications()
        if (!gate.isCurrent(ticket, getEntrySession(), 'notifications')) return
        this.setData({ unread: notifications.filter((item) => !item.read).length })
      } catch {
        const currentSession = getEntrySession()
        if (!hasStableAccountSession(currentSession)) {
          this.setData({ unread: 0 })
          return
        }
        if (!gate.isCurrent(ticket, currentSession, 'notifications')) return
        this.setData({ unread: 0 })
      }
    },
    switchTab(e: any) {
      const index = e.currentTarget.dataset.index
      const url = this.data.list[index].pagePath
      wx.switchTab({ url })
    }
  }
})
