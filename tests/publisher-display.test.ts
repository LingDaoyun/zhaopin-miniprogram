/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const squareApiTs = readSource('../miniprogram/utils/square-api.ts')
const notificationApiTs = readSource('../miniprogram/utils/notification-api.ts')
const squareWxml = readSource('../miniprogram/pages/square/square.wxml')
const squareDetailWxml = readSource('../miniprogram/pages/square-post-detail/square-post-detail.wxml')
const messagesTs = readSource('../miniprogram/pages/messages/messages.ts')
const messagesWxml = readSource('../miniprogram/pages/messages/messages.wxml')
const notificationDetailWxml = readSource('../miniprogram/pages/notification-detail/notification-detail.wxml')

assertIncludes(squareApiTs, 'publisherName')
assertIncludes(notificationApiTs, 'publisherName')
assertIncludes(messagesTs, 'publisherName: item.publisherName')
assertIncludes(squareWxml, 'item.publisherName')
assertIncludes(squareDetailWxml, 'post.publisherName')
assertIncludes(messagesWxml, 'item.publisherName')
assertIncludes(notificationDetailWxml, 'notice.publisherName')

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(__dirname, relativePath), 'utf8')
}

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
