export type EntryMode = 'candidate' | 'recruiter' | 'visitor'
export type UserRole = 'CANDIDATE' | 'COMPANY_OWNER' | 'HR'
export type AuthStage = 'visitor' | 'wechat_session' | 'account'

export interface UserSession {
  entryMode: EntryMode
  authStage: AuthStage
  role?: UserRole
  token?: string
  userId?: number
  openid?: string
  phone?: string
  nickname?: string
  avatarUrl?: string
  activeCompanyId?: string
  activeCompanyName?: string
  activeCompanyRole?: Extract<UserRole, 'COMPANY_OWNER' | 'HR'>
  activeCompanyAuditStatus?: string
  activeCompanyMembershipActive?: boolean
  activeCompanyResumeQuotaRemaining?: number
  lastSelectedAt: number
}

const STORAGE_KEY = 'zhaopin_user_session'
const ACCOUNT_USER_KEY = 'zhaopin_account_user'
const AUTO_RESTORE_SUPPRESSED_KEY = 'zhaopin_wechat_auto_restore_suppressed'
let sessionExpiredModalVisible = false

interface SessionExpiredOptions {
  content?: string
  redirectUrl?: string
}

export interface AccountUserInfo {
  id: number
  name: string
  avatar: string
  avatarUrl?: string
  position: string
  experience: string
  education: string
  status: string
  phone: string
  email: string
}

export interface MiniprogramWechatLoginResult {
  token: string
  userType: UserRole
  newUser: boolean
  profileCompletionRequired?: boolean
  profileCompletionPercent?: number
  user: {
    id: number
    username: string
    phone?: string
    userType: UserRole
    realName?: string
    avatar?: string
  }
  wechat: {
    appid: string
    openid: string
    unionid?: string
    phoneNumber?: string
    purePhoneNumber?: string
    nickname?: string
    avatarUrl?: string
  }
  companies?: RecruiterCompanyInfo[]
}

export interface RecruiterCompanyInfo {
  id: string
  name: string
  shortName?: string
  industry?: string
  scale?: string
  address?: string
  website?: string
  description?: string
  imageUrls?: string
  unifiedSocialCreditCode?: string
  logoUrl?: string
  role: Extract<UserRole, 'COMPANY_OWNER' | 'HR'>
  memberStatus?: string
  companyStatus?: number
  verificationStatus?: string
  rejectReason?: string
  businessLicenseUrl?: string
  legalPersonName?: string
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  businessScope?: string
  submittedAt?: string
  membership?: CompanyMembershipInfo
}

export interface CompanyMembershipInfo {
  activeMember?: boolean
  planCode?: string
  planName?: string
  status?: string
  source?: string
  startedAt?: string
  expiresAt?: string
  resumeViewQuotaTotal?: number
  resumeViewQuotaUsed?: number
  resumeViewQuotaRemaining?: number
  maxCompaniesPerOwner?: number
  maxActiveJobsPerCompany?: number
  dailyRefreshLimit?: number
  freeRefreshIntervalDays?: number
}

const defaultSession: UserSession = {
  entryMode: 'visitor',
  authStage: 'visitor',
  lastSelectedAt: 0
}

export function getEntrySession(): UserSession {
  try {
    const session = wx.getStorageSync(STORAGE_KEY) as UserSession | ''
    if (!session || !session.entryMode || !session.authStage) {
      return defaultSession
    }
    return session
  } catch {
    return defaultSession
  }
}

export function isAccountLoggedIn(session: UserSession = getEntrySession()): boolean {
  return session.authStage === 'account'
}

export function getAuthToken(): string {
  return getEntrySession().token || ''
}

export function getStoredAccountUser(): AccountUserInfo | undefined {
  try {
    return wx.getStorageSync(ACCOUNT_USER_KEY) as AccountUserInfo | undefined
  } catch {
    return undefined
  }
}

export function saveAccountSession(loginResult: MiniprogramWechatLoginResult): UserSession {
  const previous = getEntrySession()
  const userType = loginResult.userType || loginResult.user.userType
  const isRecruiter = userType === 'COMPANY_OWNER' || userType === 'HR'
  const keepActiveCompany = isRecruiter
    && !!previous.activeCompanyId
    && !!loginResult.companies?.some((company) => String(company.id) === String(previous.activeCompanyId))
  const nickname = loginResult.wechat.nickname || loginResult.user.realName || maskPhone(loginResult.user.phone || loginResult.wechat.purePhoneNumber)
  const avatarUrl = loginResult.wechat.avatarUrl || loginResult.user.avatar || ''
  const accountUser: AccountUserInfo = {
    id: loginResult.user.id,
    name: nickname || (isRecruiter ? '招聘用户' : '求职用户'),
    avatar: (nickname || '我').slice(0, 1),
    avatarUrl,
    position: resolveAccountPosition(userType),
    experience: isRecruiter ? '招聘账号' : '待完善',
    education: isRecruiter ? '企业招聘' : '待完善',
    status: isRecruiter ? '招聘工作台' : '正在找工作',
    phone: maskPhone(loginResult.user.phone || loginResult.wechat.purePhoneNumber),
    email: ''
  }
  const session: UserSession = {
    ...previous,
    entryMode: isRecruiter ? 'recruiter' : 'candidate',
    authStage: 'account',
    role: userType,
    token: loginResult.token,
    userId: loginResult.user.id,
    openid: loginResult.wechat.openid,
    phone: loginResult.user.phone || loginResult.wechat.purePhoneNumber,
    nickname,
    avatarUrl,
    activeCompanyId: keepActiveCompany ? previous.activeCompanyId : undefined,
    activeCompanyName: keepActiveCompany ? previous.activeCompanyName : undefined,
    activeCompanyRole: keepActiveCompany ? previous.activeCompanyRole : undefined,
    activeCompanyAuditStatus: keepActiveCompany ? previous.activeCompanyAuditStatus : undefined,
    activeCompanyMembershipActive: keepActiveCompany ? previous.activeCompanyMembershipActive : undefined,
    activeCompanyResumeQuotaRemaining: keepActiveCompany ? previous.activeCompanyResumeQuotaRemaining : undefined,
    lastSelectedAt: Date.now()
  }
  wx.setStorageSync(STORAGE_KEY, session)
  clearWechatAutoRestoreSuppression()
  saveStoredAccountUser(accountUser)
  syncGlobalSession(session)
  return session
}

export function saveStoredAccountUser(userInfo: AccountUserInfo): void {
  wx.setStorageSync(ACCOUNT_USER_KEY, userInfo)
  syncGlobalUser(userInfo)
}

export function clearAccountSession(): UserSession {
  const session: UserSession = {
    ...defaultSession,
    lastSelectedAt: Date.now()
  }
  try {
    wx.removeStorageSync(STORAGE_KEY)
    wx.removeStorageSync(ACCOUNT_USER_KEY)
  } catch {
    // Ignore storage cleanup errors in dev tools.
  }
  syncGlobalSession(session)
  syncGlobalUser(undefined)
  return session
}

export function buildRoleSelectionSession(_previous: UserSession, now = Date.now()): UserSession {
  return {
    entryMode: 'visitor',
    authStage: 'visitor',
    role: undefined,
    token: undefined,
    userId: undefined,
    openid: undefined,
    phone: undefined,
    nickname: undefined,
    avatarUrl: undefined,
    activeCompanyId: undefined,
    activeCompanyName: undefined,
    activeCompanyRole: undefined,
    activeCompanyAuditStatus: undefined,
    activeCompanyMembershipActive: undefined,
    activeCompanyResumeQuotaRemaining: undefined,
    lastSelectedAt: now
  }
}

export function returnToRoleSelection(): UserSession {
  const session = buildRoleSelectionSession(getEntrySession())
  suppressWechatAutoRestore()
  wx.setStorageSync(STORAGE_KEY, session)
  wx.removeStorageSync(ACCOUNT_USER_KEY)
  syncGlobalSession(session)
  syncGlobalUser(undefined)
  return session
}

export function saveAccountAvatar(avatarUrl: string): AccountUserInfo | undefined {
  const previousUser = getStoredAccountUser()
  if (!previousUser) return undefined

  const nextUser = {
    ...previousUser,
    avatarUrl
  }
  saveStoredAccountUser(nextUser)

  const previousSession = getEntrySession()
  const nextSession = {
    ...previousSession,
    avatarUrl,
    lastSelectedAt: Date.now()
  }
  wx.setStorageSync(STORAGE_KEY, nextSession)
  syncGlobalSession(nextSession)
  return nextUser
}

export function saveActiveRecruiterCompany(company: RecruiterCompanyInfo): UserSession {
  const previous = getEntrySession()
  const session: UserSession = {
    ...previous,
    entryMode: 'recruiter',
    role: company.role || previous.role,
    activeCompanyId: String(company.id),
    activeCompanyName: company.shortName || company.name,
    activeCompanyRole: company.role,
    activeCompanyAuditStatus: company.verificationStatus,
    activeCompanyMembershipActive: !!company.membership?.activeMember,
    activeCompanyResumeQuotaRemaining: company.membership?.resumeViewQuotaRemaining,
    lastSelectedAt: Date.now()
  }
  wx.setStorageSync(STORAGE_KEY, session)
  syncGlobalSession(session)
  return session
}

export function updateActiveCompanyResumeQuota(remaining?: number): UserSession {
  const previous = getEntrySession()
  const session: UserSession = {
    ...previous,
    activeCompanyResumeQuotaRemaining: remaining,
    lastSelectedAt: Date.now()
  }
  wx.setStorageSync(STORAGE_KEY, session)
  syncGlobalSession(session)
  return session
}

export function showLoginRequired() {
  wx.reLaunch({ url: '/pages/home/home?login=candidate' })
}

export function handleSessionExpired(options: SessionExpiredOptions = {}) {
  clearAccountSession()
  if (sessionExpiredModalVisible) return
  sessionExpiredModalVisible = true
  wx.showModal({
    title: '登录已过期',
    content: options.content || '请重新微信授权登录后再操作。',
    showCancel: false,
    confirmText: '去登录',
    success: () => {
      wx.reLaunch({
        url: options.redirectUrl || '/pages/home/home',
        complete: () => {
          sessionExpiredModalVisible = false
        }
      })
    },
    fail: () => {
      sessionExpiredModalVisible = false
    }
  })
}

export function saveEntryMode(entryMode: EntryMode): UserSession {
  const previous = getEntrySession()
  const session: UserSession = {
    ...previous,
    entryMode,
    authStage: previous.authStage === 'account' ? 'account' : 'visitor',
    role: resolveDefaultRole(entryMode, previous.role),
    lastSelectedAt: Date.now()
  }
  wx.setStorageSync(STORAGE_KEY, session)
  syncGlobalSession(session)
  return session
}

export function suppressWechatAutoRestore(): void {
  try {
    wx.setStorageSync(AUTO_RESTORE_SUPPRESSED_KEY, true)
  } catch {
    // Storage may be unavailable in isolated unit execution.
  }
}

export function clearWechatAutoRestoreSuppression(): void {
  try {
    wx.removeStorageSync(AUTO_RESTORE_SUPPRESSED_KEY)
  } catch {
    // Storage may be unavailable in isolated unit execution.
  }
}

export function isWechatAutoRestoreSuppressed(): boolean {
  try {
    return wx.getStorageSync(AUTO_RESTORE_SUPPRESSED_KEY) === true
  } catch {
    return false
  }
}

export function hasRecruiterAccess(session: UserSession = getEntrySession()): boolean {
  return session.entryMode === 'recruiter'
    && session.authStage === 'account'
    && (session.activeCompanyRole === 'COMPANY_OWNER' || session.activeCompanyRole === 'HR')
}

export function getEntryModeLabel(entryMode: EntryMode): string {
  const labels: Record<EntryMode, string> = {
    candidate: '求职模式',
    recruiter: '招聘模式',
    visitor: '游客浏览'
  }
  return labels[entryMode]
}

function resolveDefaultRole(entryMode: EntryMode, previousRole?: UserRole): UserRole | undefined {
  if (entryMode === 'candidate') {
    return 'CANDIDATE'
  }
  if (entryMode === 'recruiter') {
    return previousRole === 'CANDIDATE' ? undefined : previousRole
  }
  return undefined
}

function resolveAccountPosition(userType: UserRole): string {
  if (userType === 'COMPANY_OWNER') return '老板'
  if (userType === 'HR') return '招聘员'
  return '求职者'
}

function syncGlobalSession(session: UserSession) {
  try {
    const app = getApp<IAppOption>()
    if (app && app.globalData) {
      app.globalData.userSession = session
    }
  } catch {
    // getApp may be unavailable in isolated unit execution.
  }
}

function syncGlobalUser(userInfo?: AccountUserInfo) {
  try {
    const app = getApp<IAppOption>()
    if (app && app.globalData) {
      app.globalData.userInfo = userInfo
    }
  } catch {
    // getApp may be unavailable in isolated unit execution.
  }
}

export function maskPhone(phone?: string): string {
  if (!phone) return ''
  if (phone.length < 7) return phone
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}
