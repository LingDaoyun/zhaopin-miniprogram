/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const jobManageTs = readSource('../miniprogram/pages/job-manage/job-manage.ts')
const jobManageWxml = readSource('../miniprogram/pages/job-manage/job-manage.wxml')
const jobsWxml = readSource('../miniprogram/pages/jobs/jobs.wxml')

assertIncludes(jobManageTs, 'topExpireText')
assertIncludes(jobManageTs, 'refreshQuotaText')
assertIncludes(jobManageTs, 'getRefreshQuotaText')
assertIncludes(jobManageTs, 'getTopExpireText')
assertIncludes(jobManageWxml, 'item.topExpireText')
assertIncludes(jobManageWxml, 'item.refreshQuotaText')
assertDoesNotInclude(jobsWxml, 'topExpireText')
assertDoesNotInclude(jobsWxml, 'refreshQuotaText')

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(__dirname, relativePath), 'utf8')
}

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual: string, expected: string): void {
  if (actual.includes(expected)) {
    throw new Error(`Expected source not to include "${expected}"`)
  }
}
