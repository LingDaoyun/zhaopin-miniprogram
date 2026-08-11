const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const jobsTs = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.ts'), 'utf8')
const jobsWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.wxml'), 'utf8')
const jobsLess = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.less'), 'utf8')
const detailTs = fs.readFileSync(path.join(root, 'miniprogram/pages/job-detail/job-detail.ts'), 'utf8')
const detailWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/job-detail/job-detail.wxml'), 'utf8')

assertIncludes(jobsWxml, 'open-type="getPhoneNumber"')
assertIncludes(jobsWxml, 'bindgetphonenumber="onProtectedWechatPhoneLogin"')
assertIncludes(jobsWxml, 'data-action="expectation"')
assertIncludes(jobsWxml, 'wx:if="{{candidateLoggedIn}}"')
assertIncludes(jobsTs, 'onProtectedWechatPhoneLogin')
assertIncludes(jobsTs, "loginWithWechatPhone(phoneCode, 'CANDIDATE')")
assertDoesNotInclude(jobsTs, 'showLoginRequired')
assertDoesNotInclude(jobsTs, '请先切换到求职入口')

assertIncludes(detailWxml, 'data-action="collect"')
assertIncludes(detailWxml, 'data-action="contact"')
assertIncludes(detailWxml, 'data-action="address"')
assertIncludes(detailWxml, 'data-action="apply"')
assertIncludes(detailWxml, 'bindgetphonenumber="onProtectedWechatPhoneLogin"')
assertIncludes(detailTs, 'onProtectedWechatPhoneLogin')
assertIncludes(detailTs, "loginWithWechatPhone(phoneCode, 'CANDIDATE')")
assertDoesNotInclude(detailTs, 'showLoginRequired')

assertDoesNotInclude(jobsWxml, 'VIP TOP')
assertDoesNotInclude(jobsWxml, 'class="vip-slot"')
assertDoesNotInclude(jobsLess, '.vip-slot')
assertDoesNotInclude(jobsLess, '.vip-header')

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected content to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual, unexpected) {
  if (actual.includes(unexpected)) {
    throw new Error(`Expected content not to include "${unexpected}"`)
  }
}
