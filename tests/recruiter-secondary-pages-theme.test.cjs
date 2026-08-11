const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..', 'miniprogram/pages')
const membershipWxml = read('company-membership/company-membership.wxml')
const membershipLess = read('company-membership/company-membership.less')
const registerWxml = read('company-register/company-register.wxml')
const registerLess = read('company-register/company-register.less')
const statsWxml = read('recruitment-stats/recruitment-stats.wxml')
const workbenchPages = [
  {
    name: 'job-manage',
    usesAccent: true,
    requiredBindings: [
      'bindtap="onPublishTap"',
      'bindtap="onRefreshTap"',
      'bindtap="onDeleteTap"',
      '{{item.topExpireText}}',
      '{{item.refreshQuotaText}}'
    ]
  },
  {
    name: 'job-viewers',
    usesAccent: false,
    requiredBindings: [
      '{{item.viewerName}}',
      '{{item.viewerGenderText}}',
      '{{item.viewedAtText}}'
    ]
  },
  {
    name: 'recruitment-stats',
    usesAccent: true,
    requiredBindings: [
      'bindtap="onStatCardTap"',
      'data-status="{{item.status}}"',
      'data-target="{{item.target}}"'
    ]
  },
  {
    name: 'recruiter-members',
    usesAccent: true,
    requiredBindings: [
      'wx:if="{{canAdd}}"',
      'bindtap="onAddTap"',
      '{{item.roleText}}'
    ]
  }
]

assertIncludes(membershipWxml, 'class="membership-header"')
assertIncludes(membershipWxml, 'class="benefit-panel"')
assertIncludes(membershipWxml, 'class="benefit-row"')
assertIncludes(membershipWxml, 'class="plan-panel"')
assertIncludes(membershipWxml, 'class="submit-panel"')
assertIncludes(membershipWxml, 'bindchange="onPlanPickerChange"')
assertIncludes(membershipWxml, 'bindtap="onSubmitPlanTap"')

assertIncludes(registerWxml, 'class="register-intro"')
assertIncludes(registerWxml, 'class="progress-panel"')
assertIncludes(registerWxml, 'class="form-panel"')
assertIncludes(registerWxml, 'class="sticky-actions"')
assertIncludes(registerWxml, 'bindtap="onUploadLicense"')
assertIncludes(registerWxml, 'bindtap="onNext"')
assertIncludes(registerWxml, 'bindtap="onSubmit"')
assertMatches(registerLess, /\.field-textarea\s*\{[^}]*\n\s*height:\s*112rpx;/)
assertMatches(registerLess, /\.field-textarea\s*\{[^}]*box-sizing:\s*border-box;/)
assertDoesNotInclude(registerLess, 'min-height: 112rpx;')

assertIncludes(statsWxml, 'class="company-strip"')
assertIncludes(statsWxml, 'class="overview-panel"')
assertIncludes(statsWxml, 'class="metric-grid"')
assertIncludes(statsWxml, 'class="insight-strip"')
assertDoesNotInclude(statsWxml, 'class="page-hero"')
assertDoesNotInclude(statsWxml, 'class="summary-card card"')
assertDoesNotInclude(statsWxml, 'class="tip-card card"')

for (const source of [membershipLess, registerLess]) {
  assertIncludes(source, '@import "../../styles/recruiter-theme.less";')
  assertIncludes(source, '.recruiter-page();')
  assertIncludes(source, '@recruiter-primary')
  assertIncludes(source, '@recruiter-accent')
  assertDoesNotMatch(source, /#18b97f|#16c784|#0b8f65|#1994ff|#aee5ff|#2d6ee0|#FFF7E8/i)
  assertDoesNotInclude(source, 'rgba(24, 185, 127')
  assertDoesNotInclude(source, 'linear-gradient(135deg')
  assertDoesNotInclude(source, 'flat override')
}

for (const page of workbenchPages) {
  const wxml = read(`${page.name}/${page.name}.wxml`)
  const less = read(`${page.name}/${page.name}.less`)

  assertIncludes(less, '@import "../../styles/recruiter-theme.less";')
  assertIncludes(less, '.recruiter-page();')
  assertIncludes(less, '@recruiter-primary')
  if (page.usesAccent) assertIncludes(less, '@recruiter-accent')
  assertDoesNotMatch(less, /#18b97f|#16c784|#0b8f65|#1994ff|#aee5ff|#2d6ee0|#FFF7E8/i)
  assertDoesNotInclude(less, 'rgba(24, 185, 127')
  assertDoesNotInclude(less, 'radial-gradient')
  assertDoesNotInclude(less, 'linear-gradient(135deg')
  assertDoesNotInclude(less, 'flat override')

  for (const binding of page.requiredBindings) {
    assertIncludes(wxml, binding)
  }
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8')
}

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

function assertDoesNotMatch(actual, unexpected) {
  if (unexpected.test(actual)) {
    throw new Error(`Expected content not to match ${String(unexpected)}`)
  }
}

function assertMatches(actual, expected) {
  if (!expected.test(actual)) {
    throw new Error(`Expected content to match ${String(expected)}`)
  }
}
