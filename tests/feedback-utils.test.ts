import {
  buildFeedbackSceneQuery,
  buildFeedbackResultItems,
  resolveFeedbackStatusText
} from '../miniprogram/utils/feedback-utils'
declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

assertEqual(resolveFeedbackStatusText('PENDING'), '待处理')
assertEqual(resolveFeedbackStatusText('PROCESSING'), '处理中')
assertEqual(resolveFeedbackStatusText('DONE'), '已处理')
assertEqual(resolveFeedbackStatusText('RESOLVED'), '已处理')
assertEqual(resolveFeedbackStatusText('UNKNOWN'), '待处理')
assertEqual(buildFeedbackSceneQuery('小程序反馈'), '?scene=%E5%B0%8F%E7%A8%8B%E5%BA%8F%E5%8F%8D%E9%A6%88')
assertEqual(buildFeedbackSceneQuery('  '), '')

const items = buildFeedbackResultItems([
  {
    id: '1',
    content: '登录后发布岗位失败',
    status: 'PENDING',
    createdAt: '2026-07-19 10:00:00'
  },
  {
    id: '2',
    content: '会员申请没有生效',
    status: 'DONE',
    remark: '已经为该公司开通会员',
    createdAt: '2026-07-19 11:00:00'
  }
])

assertEqual(items.length, 2)
assertEqual(items[0].statusText, '待处理')
assertEqual(items[0].resultText, '等待客服处理')
assertEqual(items[1].statusText, '已处理')
assertEqual(items[1].resultText, '已经为该公司开通会员')

const feedbackTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/feedback/feedback.ts'), 'utf8')
const feedbackWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/feedback/feedback.wxml'), 'utf8')
const accountApi = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/account-api.ts'), 'utf8')

assertIncludes(accountApi, '/miniprogram/feedback/contact-setting')
assertIncludes(feedbackTs, 'loadContactSetting')
assertIncludes(feedbackTs, 'wx.previewImage')
assertIncludes(feedbackWxml, '管理员微信')
assertIncludes(feedbackWxml, 'admin-wechat-qr')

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
