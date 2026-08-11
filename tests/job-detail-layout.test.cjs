const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const detailWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/job-detail/job-detail.wxml'), 'utf8')
const jobsApi = fs.readFileSync(path.join(root, 'miniprogram/utils/jobs-api.ts'), 'utf8')

assertIncludes(detailWxml, 'class="detail-header card"')
assertIncludes(detailWxml, 'class="contact-card card"')
assertIncludes(detailWxml, 'class="contact-fusion"')
assertDoesNotInclude(detailWxml, 'class="contact-rail"')
assertIncludes(detailWxml, 'job.companySize')
assertIncludes(detailWxml, 'job.benefits')
assertIncludes(detailWxml, '职位描述与任职要求')
assertIncludes(detailWxml, 'share-arc')
assertDoesNotInclude(detailWxml, "job.recruiter.position + ' · ' + job.companyIndustry")
assertDoesNotInclude(detailWxml, "job.companyStage + ' · ' + job.companySize")
assertDoesNotInclude(detailWxml, '<text class="meta-label">福利待遇</text>')
assertDoesNotInclude(detailWxml, 'class="company-chip"')
assertDoesNotInclude(detailWxml, 'class="company-header"')
assertDoesNotInclude(detailWxml, '<text class="section-title">职位描述</text>')
assertDoesNotInclude(detailWxml, '<text class="section-title">任职要求</text>')
assertDoesNotInclude(detailWxml, '<text class="section-title">福利待遇</text>')
assertDoesNotInclude(detailWxml, 'class="company-card card"')
assertIncludes(jobsApi, 'headCount?: number')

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
