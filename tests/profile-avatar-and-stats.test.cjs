const fs = require('fs')
const path = require('path')

const profileTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.ts'), 'utf8')
const profileWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.wxml'), 'utf8')

assertIncludes(profileTs, 'chooseAvatar')
assertIncludes(profileWxml, 'open-type="chooseAvatar"')
assertIncludes(profileWxml, 'bindchooseavatar="onChooseWechatAvatar"')
assertIncludes(profileTs, 'onChooseWechatAvatar')
assertIncludes(profileTs, 'uploadAccountAvatar')
assertIncludes(profileTs, 'this.applyAvatarUrl(result.avatarUrl)')
assertIncludes(profileTs, "import { resolveFileUrl } from '../../utils/request'")
assertIncludes(profileTs, 'const normalizedAvatarUrl = resolveFileUrl(avatarUrl)')
assertIncludes(profileTs, 'const storedUser = saveAccountAvatar(avatarUrl)')
assertIncludes(profileTs, 'headerAvatarUrl: resolveFileUrl(userInfo.avatarUrl || \'\')')
assertDoesNotInclude(profileWxml, '相册上传')
assertDoesNotInclude(profileWxml, '微信头像')
assertDoesNotInclude(profileWxml, 'avatar-edit-mask')
assertDoesNotInclude(profileTs, '当前基础库不支持微信头像选择')
assertDoesNotInclude(profileTs, 'updateAccountAvatar(profile.avatarUrl)')

assertIncludes(profileTs, 'fetchRecruiterApplications')
assertIncludes(profileTs, 'fetchRecruiterMembers')
assertIncludes(profileTs, "content: '退出后会清理掉当前登录状态。'")
assertDoesNotInclude(profileTs, '已选公司，方便重新测试别的账号')
assertIncludes(profileTs, "status === 'SUBMITTED'")
assertIncludes(profileTs, "role === 'HR'")
assertDoesNotInclude(profileTs, "value: '42'")
assertDoesNotInclude(profileTs, "value: '9'")
assertDoesNotInclude(profileTs, "value: '3'")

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
