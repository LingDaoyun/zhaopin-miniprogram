const fs = require('fs')
const path = require('path')

const homeTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.ts'), 'utf8')
const homeWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.wxml'), 'utf8')
const wechatAuthTs = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/wechat-auth.ts'), 'utf8')
const userSessionTs = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/user-session.ts'), 'utf8')

assertIncludes(wechatAuthTs, 'restoreWechatSession')
assertIncludes(wechatAuthTs, "'/miniprogram/auth/wechat-session'")
assertIncludes(userSessionTs, 'openid?: string')
assertIncludes(userSessionTs, 'openid: loginResult.wechat.openid')
assertIncludes(homeTs, 'restoreWechatSession')
assertIncludes(homeTs, 'tryAutoRestoreWechatSession')
assertIncludes(homeTs, 'autoRestoreChecked')
assertIncludes(homeTs, 'autoRestoreLoading')
assertIncludes(homeTs, 'const storedMode = getReusableAccountEntryMode(getEntrySession())')
assertIncludes(homeTs, 'if (storedMode)')
assertIncludes(homeTs, 'this.openJobsHome(storedMode)')
assertIncludes(homeTs, 'const result = await restoreWechatSession()')
assertIncludes(homeTs, "if (!result.loggedIn || !result.login)")
assertIncludes(homeTs, "this.openJobsHome(isRecruiterRole(result.login.userType) ? 'recruiter' : 'candidate')")
assertIncludes(homeTs, "wx.switchTab({ url: '/pages/jobs/jobs'")
assertDoesNotInclude(homeTs, 'await this.enterRecruiterWorkspace(result.login)')
assertBefore(homeTs, 'const storedMode = getReusableAccountEntryMode(getEntrySession())', 'const result = await restoreWechatSession()')
assertIncludes(homeWxml, 'wx:if="{{autoRestoreLoading}}"')
assertIncludes(homeWxml, 'wx:if="{{autoRestoreChecked && !autoRestoreLoading}}"')

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual, unexpected) {
  if (actual.includes(unexpected)) {
    throw new Error(`Expected source not to include "${unexpected}"`)
  }
}

function assertBefore(actual, first, second) {
  const firstIndex = actual.indexOf(first)
  const secondIndex = actual.indexOf(second)
  if (firstIndex === -1 || secondIndex === -1 || firstIndex >= secondIndex) {
    throw new Error(`Expected "${first}" to appear before "${second}"`)
  }
}
