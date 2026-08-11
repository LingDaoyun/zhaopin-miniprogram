export interface AsyncSessionIdentity {
  authStage?: string
  userId?: number
  token?: string
}

export interface AsyncRequestTicket {
  generation: number
  contextKey: string
  userId: number
  token: string
}

export interface AsyncRequestGate {
  begin(session: AsyncSessionIdentity, contextKey: string): AsyncRequestTicket
  invalidate(): void
  isCurrent(ticket: AsyncRequestTicket, session: AsyncSessionIdentity, contextKey: string): boolean
}

export function createAsyncRequestGate(): AsyncRequestGate {
  let generation = 0

  return {
    begin(session, contextKey) {
      generation += 1
      return {
        generation,
        contextKey,
        userId: session.userId || 0,
        token: session.token || ''
      }
    },
    invalidate() {
      generation += 1
    },
    isCurrent(ticket, session, contextKey) {
      return generation === ticket.generation
        && contextKey === ticket.contextKey
        && session.authStage === 'account'
        && session.userId === ticket.userId
        && session.token === ticket.token
    }
  }
}

export function hasStableAccountSession(session: AsyncSessionIdentity): boolean {
  return session.authStage === 'account'
    && typeof session.userId === 'number'
    && !!session.token
}

export function getStableSessionIdentity(session: AsyncSessionIdentity): string {
  return hasStableAccountSession(session) ? `${session.userId}:${session.token}` : ''
}

export function hasSessionIdentityChanged(previousIdentity: string, session: AsyncSessionIdentity): boolean {
  return previousIdentity !== getStableSessionIdentity(session)
}

export interface NotificationVisibleState<T> {
  noticeList: T[]
  unread: number
}

export interface NotificationVisibleReset<T> {
  authIdentity: string
  noticeList: T[]
  unread: number
  shouldRefresh: boolean
}

export function resetNotificationVisibleState<T>(
  gate: AsyncRequestGate,
  session: AsyncSessionIdentity,
  current: NotificationVisibleState<T>
): NotificationVisibleReset<T> {
  gate.invalidate()
  return {
    authIdentity: getStableSessionIdentity(session),
    noticeList: current.noticeList.slice(0, 0),
    unread: 0,
    shouldRefresh: hasStableAccountSession(session)
  }
}
