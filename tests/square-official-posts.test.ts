/// <reference path="../typings/index.d.ts" />

declare function require(name: string): {
  existsSync(path: string): boolean
  readFileSync(path: string, encoding: string): string
  readdirSync(path: string): string[]
  statSync(path: string): { isDirectory(): boolean }
}

const fs = require('fs')
const path = require('path') as unknown as { join(...parts: string[]): string }
const API_BASE_URL = 'https://shequtong.icitychina.net/zhaopin'

interface RequestCall {
  url: string
  data: Record<string, unknown>
  header: Record<string, string>
}

const requestCalls: RequestCall[] = []
const accountSession = {
  entryMode: 'candidate',
  authStage: 'account',
  token: 'account-session-token',
  userId: 7,
  lastSelectedAt: 1
}

;(globalThis as any).wx = {
  getStorageSync(key: string) {
    if (key === 'zhaopin_user_session') return accountSession
    return ''
  },
  removeStorageSync() {},
  request(options: any) {
    requestCalls.push({
      url: options.url,
      data: options.data || {},
      header: options.header || {}
    })
    const isDetail = /posts\/2079000000000000001$/.test(options.url)
    options.success({
      statusCode: 200,
      data: {
        code: 200,
        data: isDetail
          ? {
              id: '2079000000000000001',
              title: '招聘会通知',
              content: '第一行\n第二行',
              publisherName: '平台小编',
              pinned: true,
              imageFileIds: ['2079000000000000002'],
              imageUrls: ['/zhaopin/miniprogram/square/posts/2079000000000000001/images/2079000000000000002'],
              publishedAt: '2026-07-23T08:00:00',
              pinnedAt: '2026-07-23T09:00:00'
            }
          : {
              records: [{
                id: '2079000000000000001',
                title: '招聘会通知',
                content: '第一行\n第二行',
                publisherName: '平台小编',
                pinned: true,
                imageFileIds: ['2079000000000000002'],
                imageUrls: [
                  '/zhaopin/miniprogram/square/posts/2079000000000000001/images/2079000000000000002',
                  'https://cdn.example.com/other.jpg'
                ],
                publishedAt: '2026-07-23T08:00:00',
                pinnedAt: '2026-07-23T09:00:00'
              }],
              total: 1,
              page: 1,
              pageSize: 20
            }
      }
    })
  }
}

async function run(): Promise<void> {
  const squareApi = await import('../miniprogram/utils/square-api') as Record<string, unknown>
  const fetchSquareOfficialPosts = squareApi.fetchSquareOfficialPosts as undefined | ((page?: number, pageSize?: number) => Promise<any>)
  const fetchSquareOfficialPostDetail = squareApi.fetchSquareOfficialPostDetail as undefined | ((id: string) => Promise<any>)
  const buildSquarePostDetailUrl = squareApi.buildSquarePostDetailUrl as undefined | ((id: string) => string)

  assert(Boolean(fetchSquareOfficialPosts), 'Expected fetchSquareOfficialPosts helper')
  assert(Boolean(fetchSquareOfficialPostDetail), 'Expected fetchSquareOfficialPostDetail helper')
  assert(Boolean(buildSquarePostDetailUrl), 'Expected buildSquarePostDetailUrl helper')

  const page = await fetchSquareOfficialPosts!(1, 20)
  assertEqual(page.records[0].id, '2079000000000000001')
  assertEqual(page.records[0].publisherName, '平台小编')
  assertEqual(page.records[0].pinned, true)
  assertEqual(
    page.records[0].imageUrls[0],
    `${API_BASE_URL}/miniprogram/square/posts/2079000000000000001/images/2079000000000000002`
  )
  assertEqual(page.records[0].imageUrls[1], 'https://cdn.example.com/other.jpg')
  assertEqual(requestCalls[0].url, `${API_BASE_URL}/miniprogram/square/posts`)
  assertEqual(requestCalls[0].data.page, 1)
  assertEqual(requestCalls[0].data.pageSize, 20)
  assertEqual(requestCalls[0].header.Authorization, undefined)
  assertEqual(buildSquarePostDetailUrl!('2079000000000000001'), '/pages/square-post-detail/square-post-detail?id=2079000000000000001')

  const detail = await fetchSquareOfficialPostDetail!('2079000000000000001')
  assertEqual(detail.id, '2079000000000000001')
  assertEqual(detail.publisherName, '平台小编')
  assertEqual(
    detail.imageUrls[0],
    `${API_BASE_URL}/miniprogram/square/posts/2079000000000000001/images/2079000000000000002`
  )
  assertEqual(requestCalls[1].url, `${API_BASE_URL}/miniprogram/square/posts/2079000000000000001`)
  assertEqual(requestCalls[1].header.Authorization, undefined)

  assert(!fs.existsSync('miniprogram/utils/square-data.ts'), 'Expected legacy square-data.ts to be deleted')

  const appConfig = readSource('miniprogram/app.json')
  const squareTs = readSource('miniprogram/pages/square/square.ts')
  const squareWxml = readSource('miniprogram/pages/square/square.wxml')
  const detailTs = readSource('miniprogram/pages/square-post-detail/square-post-detail.ts')
  const detailWxml = readSource('miniprogram/pages/square-post-detail/square-post-detail.wxml')
  const detailLess = readSource('miniprogram/pages/square-post-detail/square-post-detail.less')
  const governance = readSource('docs/miniprogram-square-governance.md')
  const squareSurface = `${squareTs}\n${squareWxml}`
  const readOnlySources = readSourceTree('miniprogram/pages/square')
    + readSourceTree('miniprogram/pages/square-post-detail')
    + readSource('miniprogram/utils/square-api.ts')

  assertMatches(appConfig, /pages\/square-post-detail\/square-post-detail/)
  assertDoesNotMatch(squareWxml, /人才简历广场|联系方式|简历|求职方向/)
  assertDoesNotMatch(squareTs, /fetchSquareResumes|unlockSquareResumeContact|refreshResumes|onResumeContactTap|canViewSensitiveResumeInfo/)
  assertDoesNotMatch(readSource('miniprogram/utils/square-api.ts'), /miniprogram\/square\/resumes|fetchSquareResumes|SquareResumeCard|unlockSquareResumeContact/)
  assertDoesNotMatch(squareSurface, /square-data|wx\.(getStorageSync|setStorageSync)|onPublish|onReply|onLike|pending|squarePosts/i)
  assertDoesNotMatch(readOnlySources.replace(/publishedAt|pinnedAt/g, ''), /square-data|wx\.(getStorageSync|setStorageSync)|onPublish|onReply|onLike|pending|squarePosts/i)
  assertDoesNotMatch(squareWxml, /官方信息|官方通知/)
  assertMatches(squareWxml, /暂时没有广场消息/)
  assertMatches(squareWxml, /广场信息加载失败/)
  assertMatches(squareWxml, /item\.publisherName/)
  assertMatches(squareWxml, /bindtap="onOfficialPostTap"/)
  assertMatches(detailTs, /id: String\(options\.id \|\| ''\)/)
  assertDoesNotMatch(detailTs, /Number\(options\.id|parseInt\(options\.id/)
  assertMatches(detailTs, /onShareAppMessage/)
  assertMatches(detailWxml, /wx:for="\{\{post\.imageUrls\}\}"/)
  assertMatches(detailWxml, /wx:if="\{\{!notFound\}\}"/)
  assertMatches(detailWxml, /post\.publisherName/)
  assertMatches(detailWxml, /class="detail-image" src="\{\{item\}\}" mode="aspectFill"/)
  assertMatches(detailLess, /\.post-content\s*\{[\s\S]*?white-space: pre-wrap;/)
  assertMatches(detailLess, /\.image-frame[\s\S]*aspect-ratio: 4 \/ 3/)
  assertDoesNotMatch(`${detailTs}\n${detailWxml}`.replace(/publisherName/g, ''), /onLike|onReply|publish|评论|点赞/)
  assertMatches(governance, /管理员后台发布、上下线和置顶官方信息/)
  assertMatches(governance, /GET \/miniprogram\/square\/posts/)
  assertMatches(governance, /不存在用户发帖、回复、点赞或聊天/)
  assertDoesNotMatch(governance, /square-data|zhaopin_square_pending_(posts|replies)|企业问答|找工互助|当前支持用户发帖|当前支持用户回复/)
}

function readSource(filePath: string): string {
  return fs.readFileSync(filePath, 'utf8')
}

function readSourceTree(directory: string): string {
  return fs.readdirSync(directory)
    .flatMap((name) => {
      const filePath = path.join(directory, name)
      if (fs.statSync(filePath).isDirectory()) return [readSourceTree(filePath)]
      return /\.(ts|wxml|json|less)$/.test(name) ? [readSource(filePath)] : []
    })
    .join('\n')
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
}

function assertMatches(source: string, pattern: RegExp): void {
  if (!pattern.test(source)) throw new Error(`Expected source to match ${String(pattern)}`)
}

function assertDoesNotMatch(source: string, pattern: RegExp): void {
  if (pattern.test(source)) throw new Error(`Expected source not to match ${String(pattern)}`)
}

run().catch((error) => {
  throw error
})
