import { getAuthToken, handleSessionExpired } from './user-session'

export const DEFAULT_API_BASE_URL = 'https://shequtong.icitychina.net/zhaopin'
const API_BASE_URL_STORAGE_KEY = 'zhaopin_api_base_url'

interface ApiResult<T> {
  code: number
  message: string
  data: T
}

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  auth?: boolean
  handleUnauthorized?: boolean
  timeout?: number
}

interface UploadOptions {
  url: string
  filePath: string
  name?: string
  formData?: Record<string, string | number | boolean>
  auth?: boolean
  handleUnauthorized?: boolean
}

function handleUnauthorizedResponse(
  auth: boolean | undefined,
  statusCode: number,
  handleUnauthorized: boolean
): void {
  if (handleUnauthorized && statusCode === 401 && auth !== false) {
    handleSessionExpired()
  }
}

export class ApiRequestError extends Error {
  statusCode: number
  code?: number
  response?: unknown

  constructor(message: string, statusCode: number, code?: number, response?: unknown) {
    super(message)
    this.name = 'ApiRequestError'
    this.statusCode = statusCode
    this.code = code
    this.response = response
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiRequestError && error.statusCode === 401
}

export function request<T>(options: RequestOptions): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'content-type': 'application/json'
  }
  if (options.auth !== false && token) {
    headers.Authorization = `Bearer ${token}`
  }

  return requestWithFallback<T>(options, headers, getApiBaseCandidates(), 0)
}

function requestWithFallback<T>(
  options: RequestOptions,
  headers: Record<string, string>,
  baseUrls: string[],
  index: number
): Promise<T> {
  const baseUrl = baseUrls[index] || DEFAULT_API_BASE_URL
  const requestUrl = `${baseUrl}${options.url}`
  return new Promise((resolve, reject) => {
    wx.request<ApiResult<T>>({
      url: requestUrl,
      method: options.method || 'GET',
      data: options.data,
      header: headers,
      timeout: options.timeout || 8000,
      success: (res) => {
        const body = res.data
        handleUnauthorizedResponse(options.auth, res.statusCode, options.handleUnauthorized !== false)
        if (res.statusCode >= 200 && res.statusCode < 300 && body && body.code === 200) {
          resolve(body.data)
          return
        }
        if (res.statusCode >= 500 && index + 1 < baseUrls.length) {
          requestWithFallback<T>(options, headers, baseUrls, index + 1).then(resolve).catch(reject)
          return
        }
        console.warn('[request failed]', {
          url: requestUrl,
          statusCode: res.statusCode,
          body
        })
        reject(new ApiRequestError(body?.message || `请求失败：${res.statusCode}`, res.statusCode, body?.code, body))
      },
      fail: (err) => {
        console.warn('[request network failed]', {
          url: requestUrl,
          err
        })
        if (index + 1 < baseUrls.length) {
          requestWithFallback<T>(options, headers, baseUrls, index + 1).then(resolve).catch(reject)
          return
        }
        reject(new Error(`${err.errMsg || '网络请求失败'}，当前地址：${baseUrl}`))
      }
    })
  })
}

export function uploadFile<T>(options: UploadOptions): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {}
  if (options.auth !== false && token) {
    headers.Authorization = `Bearer ${token}`
  }

  return uploadFileWithFallback<T>(options, headers, getApiBaseCandidates(), 0)
}

function uploadFileWithFallback<T>(
  options: UploadOptions,
  headers: Record<string, string>,
  baseUrls: string[],
  index: number
): Promise<T> {
  const baseUrl = baseUrls[index] || DEFAULT_API_BASE_URL
  const requestUrl = `${baseUrl}${options.url}`
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: requestUrl,
      filePath: options.filePath,
      name: options.name || 'file',
      formData: options.formData,
      header: headers,
      success: (res) => {
        let body: ApiResult<T> | undefined
        handleUnauthorizedResponse(options.auth, res.statusCode, options.handleUnauthorized !== false)
        try {
          body = JSON.parse(res.data) as ApiResult<T>
        } catch {
          reject(new Error('上传结果解析失败'))
          return
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && body && body.code === 200) {
          resolve(body.data)
          return
        }
        if (res.statusCode >= 500 && index + 1 < baseUrls.length) {
          uploadFileWithFallback<T>(options, headers, baseUrls, index + 1).then(resolve).catch(reject)
          return
        }
        console.warn('[upload failed]', {
          url: requestUrl,
          statusCode: res.statusCode,
          body
        })
        reject(new ApiRequestError(body?.message || `上传失败：${res.statusCode}`, res.statusCode, body?.code, body))
      },
      fail: (err) => {
        console.warn('[upload network failed]', {
          url: requestUrl,
          err
        })
        if (index + 1 < baseUrls.length) {
          uploadFileWithFallback<T>(options, headers, baseUrls, index + 1).then(resolve).catch(reject)
          return
        }
        reject(new Error(`${err.errMsg || '文件上传失败'}，当前地址：${baseUrl}`))
      }
    })
  })
}

export function getApiBaseUrl(): string {
  try {
    const storedUrl = wx.getStorageSync(API_BASE_URL_STORAGE_KEY) as string
    const normalizedUrl = normalizeApiBaseUrl(storedUrl)
    if (isPrivateLanUrl(normalizedUrl)) {
      wx.removeStorageSync(API_BASE_URL_STORAGE_KEY)
      return DEFAULT_API_BASE_URL
    }
    return normalizedUrl
  } catch {
    return DEFAULT_API_BASE_URL
  }
}

export function getGatewayBaseUrl(): string {
  const apiBaseUrl = getApiBaseUrl().replace(/\/+$/, '')
  return apiBaseUrl.endsWith('/zhaopin')
    ? apiBaseUrl.slice(0, -'/zhaopin'.length)
    : apiBaseUrl
}

export function resolveFileUrl(url: string): string {
  const normalizedUrl = (url || '').trim()
  if (!normalizedUrl || normalizedUrl.indexOf('wxfile://') === 0) {
    return normalizedUrl
  }

  const systemFileUrl = isSystemFileUrl(normalizedUrl)
  if (/^https?:\/\//i.test(normalizedUrl) && !systemFileUrl) {
    return normalizedUrl
  }

  const publicPath = normalizedUrl.indexOf('/file/') === 0
    ? `/zhaopin${normalizedUrl}`
    : normalizedUrl
  const resolvedUrl = /^https?:\/\//i.test(publicPath)
    ? publicPath
    : `${getGatewayBaseUrl()}${publicPath.startsWith('/') ? '' : '/'}${publicPath}`
  return systemFileUrl ? appendFileAccessToken(resolvedUrl) : resolvedUrl
}

function isSystemFileUrl(url: string): boolean {
  return url.indexOf('/file/') === 0
    || url.indexOf('/zhaopin/file/') === 0
    || /^https?:\/\/[^/]+\/(?:zhaopin\/)?file\//i.test(url)
}

function appendFileAccessToken(url: string): string {
  const token = getAuthToken()
  if (!token) return url
  const hashIndex = url.indexOf('#')
  const baseUrl = hashIndex >= 0 ? url.slice(0, hashIndex) : url
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : ''
  const separator = baseUrl.indexOf('?') >= 0 ? '&' : '?'
  return `${baseUrl}${separator}token=${encodeURIComponent(token)}${hash}`
}

export function setApiBaseUrl(url: string): string {
  const normalizedUrl = isPrivateLanUrl(url) ? DEFAULT_API_BASE_URL : normalizeApiBaseUrl(url)
  try {
    if (normalizedUrl === DEFAULT_API_BASE_URL) {
      wx.removeStorageSync(API_BASE_URL_STORAGE_KEY)
    } else {
      wx.setStorageSync(API_BASE_URL_STORAGE_KEY, normalizedUrl)
    }
  } catch {
    // Keep request code usable even when storage is unavailable in dev tools.
  }
  return normalizedUrl
}

function normalizeApiBaseUrl(url: string): string {
  const trimmedUrl = (url || '').trim()
  if (!trimmedUrl) {
    return DEFAULT_API_BASE_URL
  }
  return trimmedUrl.replace(/\/+$/, '')
}

function getApiBaseCandidates(): string[] {
  const candidates: string[] = []
  addCandidate(candidates, getApiBaseUrl())
  addCandidate(candidates, DEFAULT_API_BASE_URL)
  return candidates
}

function addCandidate(candidates: string[], url: string) {
  const normalizedUrl = normalizeApiBaseUrl(url)
  if (candidates.indexOf(normalizedUrl) < 0) {
    candidates.push(normalizedUrl)
  }
}

function isPrivateLanUrl(url: string): boolean {
  const normalizedUrl = normalizeApiBaseUrl(url)
  return /^https?:\/\/(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(normalizedUrl)
}
