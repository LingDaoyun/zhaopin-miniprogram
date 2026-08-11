/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const applicationsTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/applications/applications.ts'), 'utf8')
const applicationsWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/applications/applications.wxml'), 'utf8')
const applicationsLess = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/applications/applications.less'), 'utf8')

assertDoesNotInclude(applicationsWxml, '附件简历')
assertDoesNotInclude(applicationsWxml, 'attachmentName')
assertDoesNotInclude(applicationsWxml, 'attachment-line')
assertDoesNotInclude(applicationsTs, 'attachmentName')
assertDoesNotInclude(applicationsLess, 'attachment-line')

assertIncludes(applicationsWxml, 'item.applyMessage')
assertIncludes(applicationsWxml, 'item.statusText')
assertIncludes(applicationsWxml, 'item.time')
assertIncludes(applicationsWxml, 'bindtap="onCandidatePhoneTap"')
assertIncludes(applicationsWxml, 'data-phone="{{item.candidatePhone}}"')
assertIncludes(applicationsTs, 'async onCandidatePhoneTap')
assertIncludes(applicationsTs, "updateRecruiterApplicationStatus(item.id, 'CONTACTED'")
assertIncludes(applicationsTs, 'wx.makePhoneCall')
assertIncludes(applicationsTs, '已点击拨号')

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual: string, unexpected: string): void {
  if (actual.includes(unexpected)) {
    throw new Error(`Expected source not to include "${unexpected}"`)
  }
}
