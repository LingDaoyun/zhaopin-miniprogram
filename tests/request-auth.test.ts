/// <reference path="../typings/index.d.ts" />

import { ApiRequestError, request, uploadFile } from '../miniprogram/utils/request'

const state = {
  modalCount: 0,
  removedKeys: [] as string[]
}

const expiredSession = {
  entryMode: 'candidate',
  authStage: 'account',
  token: 'expired-token',
  lastSelectedAt: 1
}

;(globalThis as any).wx = {
  getStorageSync(key: string) {
    return key === 'zhaopin_user_session' ? expiredSession : ''
  },
  removeStorageSync(key: string) {
    state.removedKeys.push(key)
  },
  request(options: any) {
    options.success({
      statusCode: 401,
      data: { code: 401, message: '未登录', data: null }
    })
  },
  uploadFile(options: any) {
    options.success({
      statusCode: 401,
      data: JSON.stringify({ code: 401, message: '未登录', data: null })
    })
  },
  showModal() {
    state.modalCount += 1
  },
  reLaunch() {}
}

async function expectRejected(action: () => Promise<unknown>): Promise<void> {
  const originalWarn = console.warn
  let warningCount = 0
  console.warn = () => {
    warningCount += 1
  }
  try {
    await action()
    throw new Error('Expected request to reject')
  } catch (error) {
    if (!(error instanceof ApiRequestError)) {
      throw new Error(`Expected ApiRequestError, got ${String(error)}`)
    }
  } finally {
    console.warn = originalWarn
  }
  assertEqual(warningCount, 1)
}

async function run(): Promise<void> {
  await expectRejected(() => request({ url: '/public', auth: false }))
  assertEqual(state.modalCount, 0)
  assertEqual(state.removedKeys.length, 0)

  await expectRejected(() => uploadFile({
    url: '/public-upload',
    filePath: '/tmp/public.pdf',
    auth: false
  }))
  assertEqual(state.modalCount, 0)
  assertEqual(state.removedKeys.length, 0)

  await expectRejected(() => request({ url: '/protected' }))
  assertEqual(state.modalCount, 1)
  assertEqual(state.removedKeys.length, 2)

  await expectRejected(() => uploadFile({ url: '/files/upload', filePath: '/tmp/resume.pdf' }))
  assertEqual(state.modalCount, 1)
  assertEqual(state.removedKeys.length, 4)
}

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
}

run().catch((error) => {
  throw error
})
