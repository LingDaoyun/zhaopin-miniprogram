const fs = require('fs')
const path = require('path')

const jobManageTs = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/job-manage/job-manage.ts'),
  'utf8'
)
const jobsApiTs = fs.readFileSync(
  path.join(__dirname, '../miniprogram/utils/jobs-api.ts'),
  'utf8'
)

assertIncludes(jobsApiTs, 'refreshRemainingToday?: number')
assertIncludes(jobManageTs, 'Number.isFinite(job.refreshRemainingToday)')
assertIncludes(jobManageTs, 'Math.max(0, Number(job.refreshRemainingToday))')
assertDoesNotInclude(jobManageTs, 'const dailyLimit = job.vipTopUntil ? 3 : 1')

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
