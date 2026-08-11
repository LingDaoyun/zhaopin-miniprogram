const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const profileWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/profile/profile.wxml'), 'utf8')
const profileLess = fs.readFileSync(path.join(root, 'miniprogram/pages/profile/profile.less'), 'utf8')

assertDoesNotInclude(profileWxml, 'class="profile-bg"')
assertDoesNotInclude(profileWxml, 'class="menu-item card"')
assertDoesNotInclude(profileWxml, '继续验证老板、招聘员和无公司分支')
assertIncludes(profileLess, '#aee5ff')
assertIncludes(profileLess, '#1994ff')
assertIncludes(profileLess, '#ff6b1a')
assertDoesNotInclude(profileLess, '#FFF7E8')
assertDoesNotInclude(profileLess, '#18B892')
assertDoesNotInclude(profileLess, '#0E9F7C')
assertDoesNotInclude(profileLess, '#16c784')
assertDoesNotInclude(profileLess, 'flat override')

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
