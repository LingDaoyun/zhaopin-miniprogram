const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const wxml = read('miniprogram/pages/jobs/jobs.wxml')
const less = read('miniprogram/pages/jobs/jobs.less')

assertIncludes(wxml, 'class="vip-location"')
assertIncludes(wxml, 'class="vip-job-company"')
assertIncludes(wxml, 'class="job-location-city"')
assertIncludes(wxml, 'class="job-location-detail"')
assertIncludes(wxml, '{{item.district || item.city || \'本地\'}}')
assertIncludes(wxml, 'wx:if="{{item.address}}"')

assertRuleColor(less, '.vip-location', '#7b8fa3')
assertRuleColor(less, '.vip-job-company', '#0f2034')
assertRuleColor(less, '.job-location-city', '#7b8fa3')
assertRuleColor(less, '.job-location-detail', '#0f2034')

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8')
}

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertRuleColor(source, selector, color) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const rule = new RegExp(`${escapedSelector}\\s*\\{[^}]*color:\\s*${color}`, 's')
  if (!rule.test(source)) {
    throw new Error(`Expected ${selector} to use ${color}`)
  }
}
