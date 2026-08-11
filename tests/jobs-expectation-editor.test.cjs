const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const jobsTs = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.ts'), 'utf8')
const jobsWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.wxml'), 'utf8')
const candidateProfileApi = fs.readFileSync(path.join(root, 'miniprogram/utils/candidate-profile-api.ts'), 'utf8')
const backendRequest = readIfPresent(
  path.join(root, '../zhaopin-backend/zhaopin-user/src/main/java/com/zhaopin/user/interface_/dto/request/MiniprogramCandidateJobIntentionRequest.java'),
)
const backendController = readIfPresent(
  path.join(root, '../zhaopin-backend/zhaopin-user/src/main/java/com/zhaopin/user/interface_/controller/MiniprogramCandidateController.java'),
)

assertIncludes(jobsTs, 'saveCandidateJobIntention')
assertIncludes(jobsTs, 'onExpectationPickerChange')
assertIncludes(jobsWxml, 'class="expectation-picker"')
assertIncludes(jobsWxml, 'bindchange="onExpectationPickerChange"')
assertIncludes(jobsTs, 'saveExpectationPosition')
assertDoesNotInclude(jobsTs, 'OPEN_RESUME_EDITOR_KEY')
assertDoesNotInclude(jobsTs, "wx.switchTab({ url: '/pages/profile/profile' })")
assertDoesNotInclude(jobsTs, 'expectationEditor')

assertDoesNotInclude(jobsWxml, 'expectation-editor-mask')
assertDoesNotInclude(jobsWxml, 'expectation-editor-picker')
assertDoesNotInclude(jobsWxml, '保存求职期望')

assertIncludes(candidateProfileApi, 'saveCandidateJobIntention')
assertIncludes(candidateProfileApi, '/miniprogram/candidate/job-intention')
assertIncludes(backendRequest, 'expectedPosition')
assertIncludes(backendController, '@PutMapping("/job-intention")')
assertIncludes(backendController, 'MiniprogramCandidateJobIntentionRequest')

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

function readIfPresent(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''
}
