const fs = require('fs')
const path = require('path')

const jobPublishTs = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/job-publish/job-publish.ts'),
  'utf8'
)

assertIncludes(jobPublishTs, 'function buildSalaryOptions()')
assertIncludes(jobPublishTs, 'for (let min = 1000; min < 15000; min += 1000) {')
assertIncludes(jobPublishTs, 'label: `${min}-${max}元`')
assertDoesNotInclude(jobPublishTs, '3000-5000元')
assertDoesNotInclude(jobPublishTs, '12000元以上')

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
