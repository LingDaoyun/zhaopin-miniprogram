import { request, resolveFileUrl } from './request'

export interface SquareOfficialPost {
  id: string
  title: string
  content: string
  publisherName: string
  pinned: boolean
  imageFileIds: string[]
  imageUrls: string[]
  publishedAt?: string
  pinnedAt?: string
  displayTime: string
}

export interface SquareOfficialPostPage {
  records: SquareOfficialPost[]
  total: number
  page: number
  pageSize: number
}

interface BackendSquareOfficialPost {
  id: string
  title?: string
  content?: string
  publisherName?: string
  pinned?: boolean
  imageFileIds?: string[]
  imageUrls?: string[]
  publishedAt?: string
  pinnedAt?: string
}

interface BackendSquareOfficialPostPage {
  records?: BackendSquareOfficialPost[]
  total?: number
  page?: number
  pageSize?: number
}

export async function fetchSquareOfficialPosts(page = 1, pageSize = 20): Promise<SquareOfficialPostPage> {
  const result = await request<BackendSquareOfficialPostPage>({
    url: '/miniprogram/square/posts',
    method: 'GET',
    data: { page, pageSize },
    auth: false
  })
  return {
    records: (result.records || []).map(mapSquareOfficialPost),
    total: result.total || 0,
    page: result.page || page,
    pageSize: result.pageSize || pageSize
  }
}

export async function fetchSquareOfficialPostDetail(id: string): Promise<SquareOfficialPost> {
  const result = await request<BackendSquareOfficialPost>({
    url: `/miniprogram/square/posts/${id}`,
    method: 'GET',
    auth: false
  })
  return mapSquareOfficialPost(result)
}

export function buildSquarePostDetailUrl(id: string): string {
  return `/pages/square-post-detail/square-post-detail?id=${encodeURIComponent(id)}`
}

function mapSquareOfficialPost(post: BackendSquareOfficialPost): SquareOfficialPost {
  return {
    id: String(post.id),
    title: post.title || '',
    content: post.content || '',
    publisherName: normalizePublisherName(post.publisherName),
    pinned: !!post.pinned,
    imageFileIds: (post.imageFileIds || []).map((id) => String(id)),
    imageUrls: (post.imageUrls || []).map(resolveSquareImageUrl),
    publishedAt: post.publishedAt,
    pinnedAt: post.pinnedAt,
    displayTime: formatSquarePostTime(post.publishedAt)
  }
}

function normalizePublisherName(value?: string): string {
  const normalized = (value || '').trim()
  return normalized || '平台管理员'
}

function resolveSquareImageUrl(url: string): string {
  const normalizedUrl = (url || '').trim()
  return resolveFileUrl(normalizedUrl)
}

function formatSquarePostTime(value?: string): string {
  if (!value) return ''
  const date = new Date(value.replace(/-/g, '/'))
  if (Number.isNaN(date.getTime())) return value
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${month}-${day} ${hour}:${minute}`
}
