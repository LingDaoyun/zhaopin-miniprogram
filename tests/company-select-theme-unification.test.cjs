const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const pageWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/company-select/company-select.wxml'), 'utf8')
const pageLess = fs.readFileSync(path.join(root, 'miniprogram/pages/company-select/company-select.less'), 'utf8')

assertDoesNotInclude(pageWxml, 'class="page-intro"')
assertDoesNotInclude(pageWxml, '招聘工作台')
assertDoesNotInclude(pageWxml, '选择招聘公司')
assertDoesNotInclude(pageWxml, '请选择本次招聘使用的公司')
assertIncludes(pageWxml, 'class="company-summary"')
assertIncludes(pageWxml, 'class="company-meta"')
assertIncludes(pageWxml, 'meta-member\' : \'\'}}">{{item.membership && item.membership.activeMember ? \'会员企业\' : \'免费版\'}}</text>')
assertIncludes(pageWxml, 'class="company-action-bar"')
assertIncludes(pageWxml, 'class="register-entry"')

assertIncludes(pageWxml, 'bindtap="onCompanyTap"')
assertIncludes(pageWxml, 'catchtap="onMembershipTap"')
assertIncludes(pageWxml, 'catchtap="onResubmitTap"')
assertIncludes(pageWxml, 'bindtap="onRegisterTap"')

assertIncludes(pageLess, '@import "../../styles/recruiter-theme.less";')
assertIncludes(pageLess, '.recruiter-page();')
assertIncludes(pageLess, '@recruiter-primary')
assertIncludes(pageLess, '@recruiter-accent')
assertDoesNotInclude(pageLess, '#18b97f')
assertDoesNotInclude(pageLess, '#16c784')
assertDoesNotInclude(pageLess, 'rgba(24, 185, 127')
assertDoesNotInclude(pageLess, 'linear-gradient(135deg')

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
