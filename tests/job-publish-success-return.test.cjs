const fs = require('fs')
const path = require('path')

const jobPublishTs = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/job-publish/job-publish.ts'),
  'utf8'
)

assertIncludes(jobPublishTs, 'showSubmitSuccessAndClosePage')
assertIncludes(jobPublishTs, "wx.showToast({ title: getSubmitSuccessTitle(mode, editCloseSource), icon: 'success' })")
assertIncludes(jobPublishTs, 'setTimeout(() => {')
assertIncludes(jobPublishTs, 'wx.navigateBack({')
assertIncludes(jobPublishTs, "wx.redirectTo({ url: JOB_LIST_URL })")
assertDoesNotInclude(jobPublishTs, 'function showSubmitSuccessAndReturn')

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
