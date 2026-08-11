const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const appConfig = JSON.parse(fs.readFileSync(path.join(root, 'miniprogram/app.json'), 'utf8'))
const tabBarLess = fs.readFileSync(path.join(root, 'miniprogram/custom-tab-bar/index.less'), 'utf8')
const jobsLess = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.less'), 'utf8')
const homeLess = fs.readFileSync(path.join(root, 'miniprogram/pages/home/home.less'), 'utf8')

const primaryBlue = '#1994ff'

assertEqual(appConfig.window.navigationBarBackgroundColor, primaryBlue)
assertEqual(appConfig.tabBar.selectedColor, primaryBlue)

assertMatches(tabBarLess, /\.tab-item\.active\s*\{[\s\S]*?color:\s*#1994ff;/)
assertMatches(tabBarLess, /\.tab-item\.active::before\s*\{[\s\S]*?background:\s*#1994ff;/)
assertDoesNotMatch(tabBarLess, /#0E9F7C|#FFB23F|rgba\(255,\s*137,\s*52/)

assertDoesNotMatch(jobsLess, /\.vip-slot\s*\{/)
assertDoesNotMatch(jobsLess, /\.vip-header\s*\{/)

const brandMarkBlock = homeLess.match(/\.brand-mark\s*\{[\s\S]*?\}/i)?.[0] || ''
assertMatches(brandMarkBlock, /background:\s*#1994ff;/i)
assertDoesNotMatch(brandMarkBlock, /linear-gradient\([^}]*#16c784/i)

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected "${actual}" to equal "${expected}"`)
  }
}

function assertMatches(actual, expected) {
  if (!expected.test(actual)) {
    throw new Error(`Expected source to match ${String(expected)}`)
  }
}

function assertDoesNotMatch(actual, unexpected) {
  if (unexpected.test(actual)) {
    throw new Error(`Expected source not to match ${String(unexpected)}`)
  }
}
