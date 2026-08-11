import {
  createAsyncRequestGate,
  getStableSessionIdentity,
  hasSessionIdentityChanged,
  resetNotificationVisibleState,
  type AsyncSessionIdentity
} from '../miniprogram/utils/async-request-gate'

const accountA: AsyncSessionIdentity = {
  authStage: 'account',
  userId: 101,
  token: 'token-a'
}
const accountB: AsyncSessionIdentity = {
  authStage: 'account',
  userId: 202,
  token: 'token-b'
}
const visitor: AsyncSessionIdentity = {
  authStage: 'visitor'
}

async function run(): Promise<void> {
  await publicFallbackDropsOldContactResponse()
  await accountChangeDropsOldContactResponse()
  await newestNotificationResponseWins()
  await logoutPreventsOldNotificationBadgeRestore()
  await accountChangeClearsVisibleNotificationState()
}

async function publicFallbackDropsOldContactResponse(): Promise<void> {
  const gate = createAsyncRequestGate()
  const response = deferred<string>()
  const ticket = gate.begin(accountA, 'job-1')
  let phone = ''
  void response.promise.then((value) => {
    if (gate.isCurrent(ticket, accountA, 'job-1')) phone = value
  })

  gate.invalidate()
  response.resolve('13800138000')
  await flush()
  assertEqual(phone, '')
}

async function accountChangeDropsOldContactResponse(): Promise<void> {
  const gate = createAsyncRequestGate()
  const response = deferred<string>()
  const ticket = gate.begin(accountA, 'job-1')
  let phone = ''
  void response.promise.then((value) => {
    if (gate.isCurrent(ticket, accountB, 'job-1')) phone = value
  })

  response.resolve('13800138000')
  await flush()
  assertEqual(phone, '')
}

async function newestNotificationResponseWins(): Promise<void> {
  const gate = createAsyncRequestGate()
  const older = deferred<number>()
  const newer = deferred<number>()
  const olderTicket = gate.begin(accountA, 'notifications')
  const newerTicket = gate.begin(accountA, 'notifications')
  let unread = 0
  void older.promise.then((value) => {
    if (gate.isCurrent(olderTicket, accountA, 'notifications')) unread = value
  })
  void newer.promise.then((value) => {
    if (gate.isCurrent(newerTicket, accountA, 'notifications')) unread = value
  })

  newer.resolve(2)
  await flush()
  older.resolve(9)
  await flush()
  assertEqual(unread, 2)
}

async function logoutPreventsOldNotificationBadgeRestore(): Promise<void> {
  const gate = createAsyncRequestGate()
  const response = deferred<number>()
  const ticket = gate.begin(accountA, 'notifications')
  let noticeList = ['notice-from-a']
  let unread = 4
  void response.promise.then((value) => {
    if (gate.isCurrent(ticket, visitor, 'notifications')) {
      noticeList = ['stale-notice']
      unread = value
    }
  })

  const reset = resetNotificationVisibleState(gate, visitor, { noticeList, unread })
  noticeList = reset.noticeList
  unread = reset.unread
  assertEqual(noticeList.length, 0)
  assertEqual(unread, 0)
  assertEqual(reset.shouldRefresh, false)
  assertEqual(gate.isCurrent(ticket, visitor, 'notifications'), false)

  response.resolve(4)
  await flush()
  assertEqual(noticeList.length, 0)
  assertEqual(unread, 0)
}

async function accountChangeClearsVisibleNotificationState(): Promise<void> {
  const gate = createAsyncRequestGate()
  const response = deferred<number>()
  const ticket = gate.begin(accountA, 'notifications')
  const reset = resetNotificationVisibleState(gate, accountB, {
    noticeList: ['notice-from-a'],
    unread: 3
  })
  let noticeIds = reset.noticeList
  let unread = reset.unread
  void response.promise.then((value) => {
    if (gate.isCurrent(ticket, accountB, 'notifications')) unread = value
  })

  response.resolve(9)
  await flush()
  assertEqual(noticeIds.length, 0)
  assertEqual(unread, 0)
  assertEqual(reset.shouldRefresh, true)
  assertEqual(hasSessionIdentityChanged(getStableSessionIdentity(accountB), accountB), false)
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function flush(): Promise<void> {
  return Promise.resolve()
}

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
  }
}

run().catch((error) => {
  throw error
})
