/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const notificationApi = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/notification-api.ts'), 'utf8')
const messagesWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/messages/messages.wxml'), 'utf8')

assertIncludes(notificationApi, 'fetchRecruiterApplications')
assertIncludes(notificationApi, 'hasRecruiterAccess')
assertIncludes(notificationApi, "id: `application:${application.id}`")
assertIncludes(notificationApi, "type: 'JOB_APPLICATION'")
assertIncludes(notificationApi, "title: '收到新的投递'")
assertIncludes(notificationApi, "updateRecruiterApplicationStatus(applicationId, 'VIEWED')")
assertIncludes(notificationApi, "systemNotifications.concat(applicationNotifications)")
assertIncludes(messagesWxml, "item.type === 'application'")

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
