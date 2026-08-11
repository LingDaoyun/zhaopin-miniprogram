const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const squareWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/square/square.wxml'), 'utf8')
const squareLess = fs.readFileSync(path.join(root, 'miniprogram/pages/square/square.less'), 'utf8')
const squareTs = fs.readFileSync(path.join(root, 'miniprogram/pages/square/square.ts'), 'utf8')
const messagesWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/messages/messages.wxml'), 'utf8')
const messagesLess = fs.readFileSync(path.join(root, 'miniprogram/pages/messages/messages.less'), 'utf8')

assertDoesNotInclude(messagesWxml, '<text class="page-title">通知</text>')
assertDoesNotInclude(messagesWxml, '投递进展和账号提醒会在这里显示')
assertDoesNotInclude(squareWxml, 'square-hero')
assertDoesNotInclude(squareWxml, '本地招工广场')
assertDoesNotInclude(squareWxml, '招聘会、政策和找工提醒')
assertDoesNotInclude(squareWxml, 'modeText')
assertDoesNotInclude(squareTs, 'resolveModeText')
assertIncludes(squareWxml, '暂时没有广场消息')
assertIncludes(squareWxml, '本地招聘会、政策提醒和用工信息会显示在这里')
assertIncludes(messagesWxml, '暂时没有通知')
assertIncludes(messagesWxml, '有新消息时，会在这里提醒你')
assertIncludes(squareWxml, 'official-empty-mark')
assertIncludes(messagesWxml, 'empty-notice-mark')
assertIncludes(squareLess, '#aee5ff')
assertIncludes(messagesLess, '#aee5ff')
assertIncludes(squareLess, '#1994ff')
assertIncludes(messagesLess, '#1994ff')

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected content to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual, unexpected) {
  if (actual.includes(unexpected)) {
    throw new Error(`Expected content not to include "${unexpected}"`)
  }
}
