import {
  buildChatDetailUrl,
  buildJobConversationStartPayload,
  buildJobGreeting
} from '../miniprogram/utils/recruitment-chat'

assertEqual(buildJobGreeting('收银员'), '您好，我对“收银员”很感兴趣，请问还在招聘吗？')
assertEqual(buildJobGreeting('  '), '您好，我对“这个岗位”很感兴趣，请问还在招聘吗？')
assertEqual(
  JSON.stringify(buildJobConversationStartPayload('2068614079119626243', '  收银员  ')),
  JSON.stringify({
    jobId: '2068614079119626243',
    initialMessage: '您好，我对“收银员”很感兴趣，请问还在招聘吗？'
  })
)
assertEqual(
  buildChatDetailUrl({
    id: '2068614079119626243',
    displayName: '张店长',
    jobTitle: '店员/收银',
    companyName: '好工作 & 便利店'
  }),
  '/pages/chat-detail/chat-detail?id=2068614079119626243&name=%E5%BC%A0%E5%BA%97%E9%95%BF&job=%E5%BA%97%E5%91%98%2F%E6%94%B6%E9%93%B6&company=%E5%A5%BD%E5%B7%A5%E4%BD%9C%20%26%20%E4%BE%BF%E5%88%A9%E5%BA%97'
)
assertEqual(
  buildChatDetailUrl(
    { id: '9001' },
    { displayName: '招聘方', jobTitle: '服务员', companyName: '本地餐厅' }
  ),
  '/pages/chat-detail/chat-detail?id=9001&name=%E6%8B%9B%E8%81%98%E6%96%B9&job=%E6%9C%8D%E5%8A%A1%E5%91%98&company=%E6%9C%AC%E5%9C%B0%E9%A4%90%E5%8E%85'
)

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
}
