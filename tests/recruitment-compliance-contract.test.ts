import type { ApplyJobPayload, MiniprogramApplication } from '../miniprogram/utils/recruitment-api'

declare function require(name: string): {
  readFileSync(path: string, encoding: string): string
  readdirSync(path: string): string[]
  statSync(path: string): { isDirectory(): boolean }
}

const fs = require('fs')
const path = require('path') as unknown as { join(...parts: string[]): string }

const appConfig = readSource('miniprogram/app.json')
const recruitmentApi = readSource('miniprogram/utils/recruitment-api.ts')
const jobsApi = readSource('miniprogram/utils/jobs-api.ts')
const jobDetail = readSource('miniprogram/pages/job-detail/job-detail.ts')
const applicationsPage = readSource('miniprogram/pages/applications/applications.ts')
const messagesPage = readSource('miniprogram/pages/messages/messages.ts')
const customTabBar = readSource('miniprogram/custom-tab-bar/index.ts')
const customTabBarWxml = readSource('miniprogram/custom-tab-bar/index.wxml')
const customTabSquareBlock = readMethodFragment(customTabBarWxml, '<view class="icon-wrap" wx:if="{{index === 1}}">', '<view class="icon-wrap" wx:if="{{index === 2}}">')
const customTabNoticeBlock = readMethodFragment(customTabBarWxml, '<view class="icon-wrap" wx:if="{{index === 2}}">', '<view class="icon-wrap" wx:if="{{index === 3}}">')
const profilePage = readSource('miniprogram/pages/profile/profile.ts')
const profileLogoutHandler = readMethodFragment(profilePage, 'onLogoutTap()', 'onSwitchEntryTap()')
const profileSwitchEntryHandler = readMethodFragment(profilePage, 'onSwitchEntryTap()', 'onEditProfile()')
const customTabBarSessionChangeHandler = readMethodFragment(customTabBar, 'async handleSessionChange()', 'async refreshUnread()')
const sourceTree = readSourceTree('miniprogram')
const joinedSurfaces = [
  'miniprogram/custom-tab-bar/index.ts',
  'miniprogram/custom-tab-bar/index.wxml',
  'miniprogram/pages/jobs/jobs.ts',
  'miniprogram/pages/jobs/jobs.wxml',
  'miniprogram/pages/job-detail/job-detail.ts',
  'miniprogram/pages/job-detail/job-detail.wxml',
  'miniprogram/pages/applications/applications.ts',
  'miniprogram/pages/applications/applications.wxml',
  'miniprogram/pages/messages/messages.ts',
  'miniprogram/pages/messages/messages.wxml',
  'miniprogram/pages/company-select/company-select.wxml',
  'miniprogram/pages/profile/profile.ts',
  'miniprogram/pages/profile/profile.wxml',
  'miniprogram/pages/recruitment-stats/recruitment-stats.wxml',
  'miniprogram/pages/recruiter-members/recruiter-members.wxml'
].map(readSource).join('\n')

assertDoesNotMatch(appConfig, /pages\/chat-detail\/chat-detail/)
assertDoesNotMatch(recruitmentApi, /startConversation|fetchConversations|fetchMessages|sendMessage/)
assertDoesNotMatch(sourceTree, /chat-detail|startConversation|fetchConversations|fetchMessages|sendMessage|立即沟通|去沟通|在线沟通|聊天|会话/)
assertDoesNotMatch(joinedSurfaces, /立即沟通|去沟通|在线沟通|chat-detail|startConversation/)
assertDoesNotMatch(joinedSurfaces, /招聘方沟通|求职者沟通|聊天|会话/)
assertDoesNotMatch(sourceTree.replace(/客服沟通|沟通能力|沟通协调/g, ''), /沟通/)
assertMatches(sourceTree, /客服沟通/)
assertMatches(sourceTree, /沟通能力|沟通协调/)
assertMatches(joinedSurfaces, /通过电话联系/)
assertMatches(appConfig, /"text": "通知"/)
assertMatches(jobsApi, /export interface JobContact/)
assertMatches(jobsApi, /url: `\/miniprogram\/jobs\/\$\{jobId\}\/contact`/)
assertDoesNotMatch(jobDetail, /job\.recruiter\.phone/)
assertMatches(jobDetail, /revealMiniprogramJobContact\(jobId\)/)
assertMatches(jobDetail, /wx\.makePhoneCall/)
assertMatches(joinedSurfaces, /class="recruiter-phone"[\s\S]*bindtap="onCallRecruiter"/)
assertMatches(jobDetail, /投递后，该企业可以查看你本次投递的简历和手机号，并通过电话联系你。/)
assertMatches(jobDetail, /投递成功，招聘方可以查看你授权的手机号并通过电话联系你。/)
assertMatches(jobDetail, /clearRevealedContact\(\)/)
assertMatches(jobDetail, /revealedContactName: ''/)
assertMatches(jobDetail, /revealedContactPhone: ''/)
assertMatches(jobDetail, /if \(!isLoggedIn \|\| sessionChanged\) this\.clearRevealedContact\(\)/)
assertMatches(jobDetail, /if \(loggedIn && isUnauthorizedError\(error\)\) \{\s*this\.clearRevealedContact\(\)/)
assertMatches(jobDetail, /async loadPublicJob\(jobId: string\) \{\s*this\.clearRevealedContact\(\)/)
assertMatches(jobDetail, /const ticket = gate\.begin\(session, jobId\)/)
assertMatches(jobDetail, /gate\.isCurrent\(ticket, currentSession, this\.data\.jobId\)/)
assertMatches(jobDetail, /onHide\(\) \{\s*this\.clearRevealedContact\(\)/)
assertMatches(jobDetail, /onUnload\(\) \{\s*this\.clearRevealedContact\(\)/)
assertMatches(jobDetail, /applyConfirming: false/)
assertMatches(jobDetail, /if \(this\.data\.applying \|\| this\.data\.applyConfirming\) return/)
assertMatches(jobDetail, /this\.setData\(\{ applyConfirming: true \}\)/)
assertMatches(jobDetail, /if \(!res\.confirm\) \{\s*this\.setData\(\{ applyConfirming: false \}\)/)
assertMatches(jobDetail, /complete: \(\) => \{\s*if \(!this\.data\.applying\) this\.setData\(\{ applyConfirming: false \}\)/)
assertMatches(applicationsPage, /onLoad\(options: Record<string, string \| undefined>\)/)
assertMatches(applicationsPage, /requestedMode: options\.mode === 'candidate' \? 'candidate' : ''/)
assertMatches(applicationsPage, /this\.data\.requestedMode === 'candidate'/)
assertDoesNotMatch(customTabBar, /unread:\s*[1-9]/)
assertMatches(customTabBar, /fetchNotifications/)
assertMatches(customTabBar, /pageLifetimes/)
assertMatches(customTabBar, /filter\(\(item\) => !item\.read\)\.length/)
assertDoesNotMatch(customTabSquareBlock, /badge|unread/)
assertMatches(customTabNoticeBlock, /class="badge" wx:if="\{\{unread > 0\}\}"/)
assertDoesNotMatch(jobDetail, /sessionIdentity/)
assertDoesNotMatch(messagesPage, /sessionIdentity/)
assertDoesNotMatch(customTabBar, /sessionIdentity/)
assertMatches(jobDetail, /contactAuthIdentity/)
assertMatches(messagesPage, /notificationAuthIdentity/)
assertMatches(customTabBar, /notificationAuthIdentity/)
assertMatches(messagesPage, /noticeList: \[\],\s*noticeUnread: 0/)
assertMatches(customTabBar, /async handleSessionChange\(\)/)
assertMatches(profileLogoutHandler, /clearAccountSession\(\)\s*this\.notifyTabBarSessionChange\(\)/)
assertMatches(profileSwitchEntryHandler, /returnToRoleSelection\(\)\s*this\.notifyTabBarSessionChange\(\)/)
assertDoesNotMatch(profilePage, /onWechatPhoneLogin|loginCandidateWithWechatPhone|showLoginError/)
assertInOrder(customTabBarSessionChangeHandler, [
  'resetNotificationVisibleState',
  'this.setData({ unread: reset.unread })',
  'if (reset.shouldRefresh) await this.refreshUnread()'
])

const validApplyPayload: ApplyJobPayload = {
  jobId: '2068614079119626243',
  contactConsent: true
}

// @ts-expect-error Delivery consent must be explicitly supplied.
const missingConsent: ApplyJobPayload = { jobId: '2068614079119626243' }
// @ts-expect-error Delivery consent must be the literal true value.
const rejectedConsent: ApplyJobPayload = { jobId: '2068614079119626243', contactConsent: false }

type HasConversationId = 'conversationId' extends keyof MiniprogramApplication ? true : false
type AssertFalse<T extends false> = T
type ApplicationHasNoConversationId = AssertFalse<HasConversationId>

void validApplyPayload
void missingConsent
void rejectedConsent
void (null as unknown as ApplicationHasNoConversationId)

function readSource(path: string): string {
  return fs.readFileSync(path, 'utf8')
}

function readMethodFragment(source: string, startMarker: string, endMarker: string): string {
  const start = source.indexOf(startMarker)
  const end = source.indexOf(endMarker, start)
  if (start < 0 || end < 0) throw new Error(`Cannot find Profile method fragment ${startMarker}`)
  return source.slice(start, end)
}

function assertInOrder(source: string, markers: string[]): void {
  let previousIndex = -1
  markers.forEach((marker) => {
    const index = source.indexOf(marker)
    if (index < 0 || index <= previousIndex) {
      throw new Error(`Expected source markers in order: ${markers.join(' -> ')}`)
    }
    previousIndex = index
  })
}

function readSourceTree(directory: string): string {
  return fs.readdirSync(directory)
    .flatMap((name) => {
      const filePath = path.join(directory, name)
      if (fs.statSync(filePath).isDirectory()) return [readSourceTree(filePath)]
      return /\.(ts|wxml|json|less)$/.test(name) ? [readSource(filePath)] : []
    })
    .join('\n')
}

function assertDoesNotMatch(source: string, pattern: RegExp): void {
  if (pattern.test(source)) {
    throw new Error(`Expected source not to match ${String(pattern)}`)
  }
}

function assertMatches(source: string, pattern: RegExp): void {
  if (!pattern.test(source)) {
    throw new Error(`Expected source to match ${String(pattern)}`)
  }
}
