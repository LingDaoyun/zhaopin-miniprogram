/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const appConfig = fs.readFileSync(path.join(__dirname, '../miniprogram/app.json'), 'utf8')
const messagesTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/messages/messages.ts'), 'utf8')
const notificationApiTs = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/notification-api.ts'), 'utf8')
const notificationDetailTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/notification-detail/notification-detail.ts'), 'utf8')
const notificationDetailWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/notification-detail/notification-detail.wxml'), 'utf8')
const notificationDetailJson = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/notification-detail/notification-detail.json'), 'utf8')
const applicationDetailTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/application-detail/application-detail.ts'), 'utf8')
const applicationDetailWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/application-detail/application-detail.wxml'), 'utf8')
const applicationDetailLess = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/application-detail/application-detail.less'), 'utf8')

assertIncludes(appConfig, 'pages/application-detail/application-detail')
assertIncludes(appConfig, 'pages/notification-detail/notification-detail')
assertIncludes(messagesTs, "notice.relatedType === 'JOB_APPLICATION'")
assertIncludes(messagesTs, "/pages/application-detail/application-detail?id=${encodeURIComponent(String(notice.relatedId || '').replace('application:', ''))}")
assertIncludes(messagesTs, "isOfficialPostNotice(notice)")
assertIncludes(messagesTs, 'buildSquarePostDetailUrl')
assertIncludes(messagesTs, 'buildNotificationDetailUrl')
assertIncludes(messagesTs, 'wx.navigateTo({ url: buildNotificationDetailUrl(notice.id) })')
assertDoesNotInclude(messagesTs, 'wx.showModal({')
assertIncludes(notificationApiTs, 'buildNotificationDetailUrl')
assertIncludes(notificationDetailTs, 'fetchNotifications')
assertIncludes(notificationDetailTs, 'notification.id === id')
assertIncludes(notificationDetailTs, 'markNotificationRead(notification.id)')
assertIncludes(notificationDetailWxml, 'notice.title')
assertIncludes(notificationDetailWxml, 'notice.content')
assertIncludes(notificationDetailJson, '"navigationBarTitleText": "通知详情"')
assertIncludes(applicationDetailTs, 'fetchRecruiterApplications')
assertIncludes(applicationDetailTs, "application.id === id")
assertIncludes(applicationDetailTs, 'formatGenderText')
assertIncludes(applicationDetailTs, 'candidateAge')
assertIncludes(applicationDetailTs, 'candidateGenderText')
assertIncludes(applicationDetailTs, "updateRecruiterApplicationStatus(this.data.item.id, 'CONTACTED')")
assertIncludes(applicationDetailTs, 'wx.downloadFile')
assertIncludes(applicationDetailTs, 'wx.openDocument')
assertIncludes(applicationDetailTs, 'wx.makePhoneCall')
assertIncludes(applicationDetailTs, 'resolveFileUrl')
assertIncludes(applicationDetailWxml, '基础信息')
assertIncludes(applicationDetailWxml, '详情简历')
assertIncludes(applicationDetailWxml, 'item.candidatePhone')
assertIncludes(applicationDetailWxml, 'item.candidateAgeText')
assertIncludes(applicationDetailWxml, 'item.candidateGenderText')
assertIncludes(applicationDetailLess, '.resume-action')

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
