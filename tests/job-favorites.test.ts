/// <reference path="../typings/index.d.ts" />

import {
  getFavoriteStatusText,
  isFavoriteJobAvailable
} from '../miniprogram/utils/jobs-api'

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

assertEqual(isFavoriteJobAvailable({ status: 'PUBLISHED', available: true }), true)
assertEqual(isFavoriteJobAvailable({ status: 'CLOSED', available: false }), false)
assertEqual(getFavoriteStatusText({ status: 'PUBLISHED', available: true, statusText: '在招中' }), '在招中')
assertEqual(getFavoriteStatusText({ status: 'CLOSED', available: false, statusText: '已下架' }), '已下架')

const appJson = fs.readFileSync(path.join(__dirname, '../miniprogram/app.json'), 'utf8')
const profileTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.ts'), 'utf8')
const detailTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/job-detail/job-detail.ts'), 'utf8')

assertIncludes(appJson, 'pages/job-favorites/job-favorites')
assertIncludes(profileTs, "url: '/pages/job-favorites/job-favorites'")
assertIncludes(detailTs, 'fetchMiniprogramJobFavoriteState')
assertIncludes(detailTs, 'favoriteMiniprogramJob')
assertIncludes(detailTs, 'unfavoriteMiniprogramJob')
assertDoesNotInclude(detailTs, 'this.setData({ collected: !this.data.collected })')

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
  }
}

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
