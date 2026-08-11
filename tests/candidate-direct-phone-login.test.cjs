const fs = require('fs')
const path = require('path')

const homeTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.ts'), 'utf8')
const homeWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.wxml'), 'utf8')
const profileTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.ts'), 'utf8')
const profileWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.wxml'), 'utf8')
const userSessionTs = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/user-session.ts'), 'utf8')

assertIncludes(homeWxml, 'open-type="getPhoneNumber"')
assertIncludes(homeWxml, 'bindgetphonenumber="onEntryWechatPhoneLogin"')
assertIncludes(homeWxml, 'data-mode="{{candidateCard.mode}}"')
assertIncludes(homeTs, 'onEntryWechatPhoneLogin')
assertIncludes(homeTs, "loginWithWechatPhone(phoneCode, loginRole)")
assertIncludes(homeTs, "saveEntryMode('candidate')")
assertDoesNotInclude(homeTs, "this.openWechatLogin('candidate')")

assertDoesNotInclude(profileWxml, 'visitor-tip')
assertDoesNotInclude(profileWxml, '微信手机号一键登录')
assertDoesNotInclude(profileWxml, 'bindgetphonenumber="onWechatPhoneLogin"')
assertDoesNotInclude(profileTs, 'loginCandidateWithWechatPhone')

assertIncludes(userSessionTs, "wx.reLaunch({ url: '/pages/home/home?login=candidate' })")
assertDoesNotInclude(userSessionTs, "title: '请先登录'")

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
