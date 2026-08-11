const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const api = read('miniprogram/utils/recruiter-api.ts')
const page = read('miniprogram/pages/job-viewers/job-viewers.ts')
const template = read('miniprogram/pages/job-viewers/job-viewers.wxml')
const style = read('miniprogram/pages/job-viewers/job-viewers.less')

assertIncludes(api, 'viewerAvatarUrl?: string')
assertIncludes(api, 'unlockRecruiterResumeContact')
assertIncludes(api, '/resume-contacts/unlock')
assertIncludes(page, "import { resolveFileUrl } from '../../utils/request'")
assertIncludes(page, 'onRevealPhoneTap')
assertIncludes(page, 'revealedPhone')
assertIncludes(template, 'viewer-avatar-image')
assertIncludes(template, '{{item.viewerName}}')
assertIncludes(template, 'bindtap="onRevealPhoneTap"')
assertIncludes(template, '{{item.revealedPhone}}')
assertIncludes(template, '查看手机号')
assertIncludes(style, '.viewer-avatar')
assertIncludes(style, '.phone-action')

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8')
}

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
