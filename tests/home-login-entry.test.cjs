const fs = require('fs')
const path = require('path')

const homeTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.ts'), 'utf8')
const homeWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.wxml'), 'utf8')

assertIncludes(homeTs, 'handleCandidateEntry()')
assertIncludes(homeTs, "saveEntryMode('candidate')")
assertIncludes(homeTs, "wx.switchTab({ url: '/pages/jobs/jobs' })")
assertIncludes(homeTs, 'onEntryWechatPhoneLogin')
assertIncludes(homeTs, 'loginWithWechatPhone(phoneCode, loginRole)')
assertIncludes(homeTs, 'this.navigateToCompanyRegister()')
assertIncludes(homeTs, 'this.navigateToCompanySelect()')
assertIncludes(homeTs, 'this.showCompanyReadFailedRegisterFallback(error)')
assertIncludes(homeWxml, 'open-type="getPhoneNumber"')
assertIncludes(homeWxml, 'bindgetphonenumber="onEntryWechatPhoneLogin"')
assertIncludes(homeWxml, 'data-mode="{{candidateCard.mode}}"')
assertDoesNotInclude(homeTs, "title: '先登记公司'")
assertDoesNotInclude(homeTs, 'openWechatLogin')
assertDoesNotInclude(homeTs, 'wechatLoginRole')
assertDoesNotInclude(homeWxml, 'entry-hit-button')
assertDoesNotInclude(homeWxml, 'onRecruiterWechatPhoneLogin')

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
