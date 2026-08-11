const fs = require('node:fs')
const path = require('node:path')

const wxml = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/job-publish/job-publish.wxml'),
  'utf8'
)
const ts = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/job-publish/job-publish.ts'),
  'utf8'
)

if (wxml.includes('placeholder="工作内容：每天主要做什么&#10;')) {
  throw new Error('job details placeholder must not expose HTML entities')
}
if (!wxml.includes('placeholder="{{jobDetailsPlaceholder}}"')) {
  throw new Error('job details placeholder must be provided by page data')
}
if (!ts.includes('jobDetailsPlaceholder')) {
  throw new Error('job publish page must define the job details placeholder')
}
