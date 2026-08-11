/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const detailTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/job-detail/job-detail.ts'), 'utf8')
const detailWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/job-detail/job-detail.wxml'), 'utf8')

assertMatches(detailWxml, /<button[^>]+open-type="share"[\s\S]*?>[\s\S]*?分享[\s\S]*?<\/button>/)
assertDoesNotMatch(detailWxml, /<view class="bottom-action">\s*<view class="bottom-icon share-icon">/)
assertMatches(detailTs, /buildJobShareContent/)
assertMatches(detailTs, /path:\s*`\/pages\/job-detail\/job-detail\?id=\$\{jobId\}`/)
assertMatches(detailTs, /company/)
assertMatches(detailTs, /salary/)

function assertMatches(source: string, pattern: RegExp): void {
  if (!pattern.test(source)) {
    throw new Error(`Expected source to match ${String(pattern)}`)
  }
}

function assertDoesNotMatch(source: string, pattern: RegExp): void {
  if (pattern.test(source)) {
    throw new Error(`Expected source not to match ${String(pattern)}`)
  }
}
