const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const appConfig = fs.readFileSync(path.join(root, 'miniprogram/app.json'), 'utf8')
const profileTs = fs.readFileSync(path.join(root, 'miniprogram/pages/profile/profile.ts'), 'utf8')
const applicationsTs = fs.readFileSync(path.join(root, 'miniprogram/pages/applications/applications.ts'), 'utf8')
const applicationsWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/applications/applications.wxml'), 'utf8')
const favoritesTs = fs.readFileSync(path.join(root, 'miniprogram/pages/job-favorites/job-favorites.ts'), 'utf8')
const recruitmentApi = fs.readFileSync(path.join(root, 'miniprogram/utils/recruitment-api.ts'), 'utf8')
const jobsApi = fs.readFileSync(path.join(root, 'miniprogram/utils/jobs-api.ts'), 'utf8')
const contactTs = readSource('miniprogram/pages/candidate-contact-history/candidate-contact-history.ts')
const contactWxml = readSource('miniprogram/pages/candidate-contact-history/candidate-contact-history.wxml')

assertIncludes(appConfig, 'pages/candidate-contact-history/candidate-contact-history')
assertIncludes(profileTs, 'loadCandidateStats')
assertIncludes(profileTs, "url: '/pages/candidate-contact-history/candidate-contact-history'")
assertIncludes(profileTs, "url: '/pages/applications/applications?mode=candidate'")
assertIncludes(profileTs, "url: '/pages/applications/applications?mode=candidate&status=INTERVIEW'")
assertIncludes(profileTs, "url: '/pages/job-favorites/job-favorites'")
assertDoesNotInclude(profileTs, "{ label: '联系', value: '28' }")
assertDoesNotInclude(profileTs, "{ label: '投递', value: '12' }")
assertDoesNotInclude(profileTs, "{ label: '面试', value: '5' }")
assertDoesNotInclude(profileTs, "{ label: '收藏', value: '8' }")
assertIncludes(profileTs, "{ label: '联系', value: '0', url: '/pages/candidate-contact-history/candidate-contact-history' }")
assertIncludes(profileTs, "value: contactsResult.status === 'fulfilled' ? String(counts.contacts) : '0'")
assertDoesNotInclude(contactTs, "error?.message || '联系记录加载失败'")

assertIncludes(recruitmentApi, 'jobStatusText')
assertIncludes(recruitmentApi, 'jobAvailable')
assertIncludes(jobsApi, '/miniprogram/candidate/contact-history')
assertIncludes(applicationsTs, 'dedupeLatestByJobId')
assertIncludes(applicationsTs, "requestedStatus: options.status === 'INTERVIEW' ? 'INTERVIEW' : ''")
assertIncludes(applicationsTs, "itemList: ['标记已查看', '已点击拨号', '邀请面试', '不合适']")
assertIncludes(applicationsTs, "const statuses = ['VIEWED', 'CONTACTED', 'INTERVIEW', 'REJECTED']")
assertIncludes(applicationsWxml, '{{item.jobStatusText}}')
assertIncludes(favoritesTs, 'dedupeLatestByJobId')
assertIncludes(contactTs, 'dedupeLatestByJobId')
assertIncludes(contactWxml, '{{item.contactName}}')
assertIncludes(contactWxml, '{{item.statusText}}')

const { dedupeLatestByJobId } = require('../miniprogram/utils/candidate-activity.ts')
const deduped = dedupeLatestByJobId([
  { id: 'old', jobId: '101', updatedAt: '2026-08-09T10:00:00' },
  { id: 'new', jobId: '101', updatedAt: '2026-08-10T10:00:00' },
  { id: 'other', jobId: '102', updatedAt: '2026-08-08T10:00:00' }
])
assertEqual(deduped.length, 2)
assertEqual(deduped[0].id, 'new')
assertEqual(deduped[1].id, 'other')

function readSource(filePath) {
  const absolute = path.join(root, filePath)
  return fs.existsSync(absolute) ? fs.readFileSync(absolute, 'utf8') : ''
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

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
  }
}
