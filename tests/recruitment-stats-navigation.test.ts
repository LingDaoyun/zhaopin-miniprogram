/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const statsTs = readSource('../miniprogram/pages/recruitment-stats/recruitment-stats.ts')
const statsWxml = readSource('../miniprogram/pages/recruitment-stats/recruitment-stats.wxml')
const recruiterApiTs = readSource('../miniprogram/utils/recruiter-api.ts')
const jobManageTs = readSource('../miniprogram/pages/job-manage/job-manage.ts')
const appJson = readSource('../miniprogram/app.json')
const jobViewersTs = readSource('../miniprogram/pages/job-viewers/job-viewers.ts')
const jobViewersWxml = readSource('../miniprogram/pages/job-viewers/job-viewers.wxml')

assertIncludes(recruiterApiTs, 'viewCount: number')
assertIncludes(recruiterApiTs, 'viewerCount: number')
assertIncludes(recruiterApiTs, 'fetchRecruiterJobViewers')
assertIncludes(statsTs, 'onStatCardTap')
assertIncludes(statsTs, 'status: \'PUBLISHED\'')
assertIncludes(statsTs, 'status: \'DRAFT\'')
assertIncludes(statsTs, 'status: \'CLOSED\'')
assertIncludes(statsTs, 'status: \'REJECTED\'')
assertIncludes(statsTs, '岗位浏览')
assertIncludes(statsTs, 'target: \'viewers\'')
assertIncludes(statsTs, '/pages/job-viewers/job-viewers')
assertIncludes(statsWxml, 'bindtap="onStatCardTap"')
assertIncludes(statsWxml, 'data-status="{{item.status}}"')
assertIncludes(statsWxml, 'data-target="{{item.target}}"')
assertIncludes(jobManageTs, 'resolveFilterIndex')
assertIncludes(jobManageTs, 'options?.status')
assertIncludes(appJson, 'pages/job-viewers/job-viewers')
assertIncludes(jobViewersTs, 'fetchRecruiterJobViewers')
assertIncludes(jobViewersWxml, 'viewerName')
assertIncludes(jobViewersWxml, 'viewerGenderText')
assertIncludes(jobViewersWxml, 'viewedAtText')

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(__dirname, relativePath), 'utf8')
}

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
