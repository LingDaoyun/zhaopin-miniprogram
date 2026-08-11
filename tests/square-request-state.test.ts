/// <reference path="../typings/index.d.ts" />

import { createSquareRequestState } from '../miniprogram/utils/square-request-state'

interface DeferredRequest {
  url: string
  resolve(data: unknown): void
  resolveBusinessError(code: number, message: string): void
  reject(message?: string): void
}

const requests: DeferredRequest[] = []
const pageDefinitions: any[] = []

;(globalThis as any).Page = (definition: any) => {
  pageDefinitions.push(definition)
}

;(globalThis as any).wx = {
  getStorageSync() {
    return ''
  },
  removeStorageSync() {},
  request(options: any) {
    requests.push({
      url: options.url,
      resolve(data) {
        options.success({ statusCode: 200, data: { code: 200, data } })
      },
      resolveBusinessError(code, message) {
        options.success({ statusCode: 200, data: { code, message, data: null } })
      },
      reject(message = 'request failed') {
        options.fail({ errMsg: message })
      }
    })
  },
  stopPullDownRefresh() {},
  navigateTo() {},
  showModal() {},
  showToast() {},
  showLoading() {},
  hideLoading() {}
}

async function run(): Promise<void> {
  const requestState = createSquareRequestState()
  const firstTicket = requestState.begin()
  const secondTicket = requestState.begin()
  assertEqual(requestState.isCurrent(firstTicket), false)
  assertEqual(requestState.isCurrent(secondTicket), true)
  requestState.invalidate()
  assertEqual(requestState.isCurrent(secondTicket), false)

  await import('../miniprogram/pages/square/square')
  await import('../miniprogram/pages/square-post-detail/square-post-detail')
  const squareDefinition = pageDefinitions[0]
  const detailDefinition = pageDefinitions[1]
  assert(Boolean(squareDefinition), 'Expected square page definition')
  assert(Boolean(detailDefinition), 'Expected detail page definition')

  const square = createPageInstance(squareDefinition)
  square.data.officialPosts = [officialPost('old')]

  const firstOfficialLoad = square.refreshOfficialPosts()
  const secondOfficialLoad = square.refreshOfficialPosts(true)
  assertEqual(countRequests('/miniprogram/square/posts'), 2)
  assertEqual(countRequests('/miniprogram/square/resumes'), 0)
  requestAt('/miniprogram/square/posts', 1).resolve(officialPage('new'))
  await secondOfficialLoad
  requestAt('/miniprogram/square/posts', 0).resolve(officialPage('stale'))
  await firstOfficialLoad
  assertEqual(square.data.officialPosts[0].id, 'new')

  const missingDetailOriginalWarn = console.warn
  console.warn = () => {}
  try {
    const failedOfficialLoad = square.refreshOfficialPosts(true)
    requestAt('/miniprogram/square/posts', 2).reject()
    await failedOfficialLoad
  } finally {
    console.warn = missingDetailOriginalWarn
  }
  assertEqual(square.data.officialPosts[0].id, 'new')

  const resumeRequestsBeforeRetry = countRequests('/miniprogram/square/resumes')
  const retryLoad = square.onOfficialRetryTap()
  assertEqual(countRequests('/miniprogram/square/posts'), 4)
  assertEqual(countRequests('/miniprogram/square/resumes'), resumeRequestsBeforeRetry)
  requestAt('/miniprogram/square/posts', 3).resolve(officialPage('retried'))
  await retryLoad
  assertEqual(square.data.officialPosts[0].id, 'retried')

  assertEqual(typeof square.refreshResumes, 'undefined')
  assertEqual(typeof square.onResumeContactTap, 'undefined')
  assertEqual(countRequests('/miniprogram/square/resumes'), 0)

  const unloadSquare = createPageInstance(squareDefinition)
  unloadSquare.data.officialPosts = [officialPost('unload-old-official')]
  const officialRequestIndex = countRequests('/miniprogram/square/posts')
  unloadSquare.refreshOfficialPosts()
  unloadSquare.onUnload()
  requestAt('/miniprogram/square/posts', officialRequestIndex).resolve(officialPage('unload-new-official'))
  await flush()
  assertEqual(unloadSquare.data.officialPosts[0].id, 'unload-old-official')

  const detail = createPageInstance(detailDefinition)
  detail.onLoad({ id: 'first' })
  detail.onLoad({ id: 'second' })
  assertEqual(countRequests('/miniprogram/square/posts/'), 2)
  requestAt('/miniprogram/square/posts/', 0).resolve(officialPost('first'))
  requestAt('/miniprogram/square/posts/', 1).resolve(officialPost('second'))
  await flush()
  assertEqual(detail.data.post.id, 'second')

  detail.onLoad({ id: 'unload' })
  detail.onUnload()
  requestAt('/miniprogram/square/posts/', 2).resolve(officialPost('unload'))
  await flush()
  assertEqual(detail.data.post, null)

  const missingDetail = createPageInstance(detailDefinition)
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    missingDetail.onLoad({ id: 'missing' })
    requestAt('/miniprogram/square/posts/', 3).resolveBusinessError(404, '官方信息不存在')
    await flush()
  } finally {
    console.warn = originalWarn
  }
  assertEqual(missingDetail.data.notFound, true)
  assertEqual(missingDetail.data.errorMessage, '没有找到这条官方信息')
}

function createPageInstance(definition: any): any {
  const instance: any = {
    data: JSON.parse(JSON.stringify(definition.data)),
    setData(patch: Record<string, unknown>) {
      Object.assign(this.data, patch)
    }
  }
  Object.entries(definition).forEach(([key, value]) => {
    if (typeof value === 'function') instance[key] = value.bind(instance)
  })
  return instance
}

function officialPost(id: string) {
  return {
    id,
    title: id,
    content: id,
    pinned: false,
    imageFileIds: [],
    imageUrls: [],
    publishedAt: '2026-07-23T08:00:00',
    displayTime: '07-23 08:00'
  }
}

function officialPage(id: string) {
  return { records: [officialPost(id)], total: 1, page: 1, pageSize: 20 }
}

function countRequests(path: string): number {
  return requests.filter((request) => request.url.includes(path)).length
}

function requestAt(path: string, index: number): DeferredRequest {
  const request = requests.filter((item) => item.url.includes(path))[index]
  if (!request) throw new Error(`Missing request ${path} at ${index}`)
  return request
}

async function flush(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
}

run().catch((error) => {
  throw error
})
