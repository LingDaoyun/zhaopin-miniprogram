const fs = require('node:fs')
const path = require('node:path')

const less = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/job-detail/job-detail.less'),
  'utf8'
)

assertIncludes(less, '@import "../../styles/recruiter-theme.less";')
assertIncludes(less, '.job-detail {')
assertIncludes(less, '.recruiter-page();')
assertIncludes(less, '.recruiter-surface();')
assertIncludes(less, 'background: @recruiter-primary;')
assertDoesNotMatch(less, /#16c784|#0b8f65|#2d6ee0|radial-gradient|linear-gradient/i)

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertDoesNotMatch(actual, pattern) {
  if (pattern.test(actual)) {
    throw new Error(`Expected source not to match ${pattern}`)
  }
}
