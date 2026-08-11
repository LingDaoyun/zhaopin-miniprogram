const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const pageJson = read('miniprogram/pages/recruitment-stats/recruitment-stats.json')
const pageWxml = read('miniprogram/pages/recruitment-stats/recruitment-stats.wxml')
const pageLess = read('miniprogram/pages/recruitment-stats/recruitment-stats.less')
const pageTs = read('miniprogram/pages/recruitment-stats/recruitment-stats.ts')

assertIncludes(pageJson, '"navigationStyle": "custom"')
assertIncludes(pageWxml, 'class="stats-navigation"')
assertIncludes(pageWxml, 'bindtap="onNavigationTap"')
assertIncludes(pageWxml, "{{canNavigateBack ? '返回' : '主页'}}")
assertIncludes(pageLess, 'background: @recruiter-primary;')
assertIncludes(pageLess, '.navigation-home-icon')
assertDoesNotMatch(pageLess, /\.navigation-action\s*\{[^}]*background:\s*#(?:ccc|cccccc|d9d9d9)/is)
assertIncludes(pageTs, 'canNavigateBack: getCurrentPages().length > 1')
assertIncludes(pageTs, "wx.switchTab({ url: '/pages/jobs/jobs'")

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8')
}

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
