import { ApiRequestError } from '../../utils/request'
import {
  buildSquarePostDetailUrl,
  fetchSquareOfficialPostDetail,
  SquareOfficialPost
} from '../../utils/square-api'
import { createSquareRequestState, SquareRequestState } from '../../utils/square-request-state'

interface SquareDetailRequestState {
  requestState?: SquareRequestState
  loadPromise?: Promise<void>
}

function getRequestState(page: SquareDetailRequestState): SquareRequestState {
  if (!page.requestState) page.requestState = createSquareRequestState()
  return page.requestState
}

Page({
  data: {
    id: '',
    post: null as SquareOfficialPost | null,
    loading: true,
    notFound: false,
    errorMessage: ''
  },

  onLoad(options: Record<string, string | undefined>) {
    this.setData({ id: String(options.id || ''), post: null, loading: true, notFound: false, errorMessage: '' })
    if (!this.data.id) {
      this.setData({ loading: false, notFound: true, errorMessage: '没有找到这条官方信息' })
      return
    }
    this.loadPost(this.data.id)
  },

  loadPost(id: string): Promise<void> {
    const page = this as typeof this & SquareDetailRequestState
    const requestState = getRequestState(page)
    const ticket = requestState.begin()
    this.setData({ loading: true, notFound: false, errorMessage: '' })
    const load = fetchSquareOfficialPostDetail(id).then((post) => {
      if (!requestState.isCurrent(ticket) || this.data.id !== id) return
      this.setData({ post, loading: false })
    }).catch((error) => {
      if (!requestState.isCurrent(ticket) || this.data.id !== id) return
      const notFound = error instanceof ApiRequestError
        && (error.statusCode === 404 || error.code === 404)
      this.setData({
        post: null,
        loading: false,
        notFound,
        errorMessage: notFound ? '没有找到这条官方信息' : '官方信息加载失败'
      })
    }).finally(() => {
      if (requestState.isCurrent(ticket) && page.loadPromise === load) {
        page.loadPromise = undefined
      }
    })
    page.loadPromise = load
    return load
  },

  onUnload() {
    const page = this as typeof this & SquareDetailRequestState
    page.requestState?.invalidate()
    page.loadPromise = undefined
  },

  onRetryTap() {
    if (this.data.id) return this.loadPost(this.data.id)
    return Promise.resolve()
  },

  onShareAppMessage() {
    return {
      title: this.data.post?.title || '家门口好工作官方信息',
      path: buildSquarePostDetailUrl(this.data.id)
    }
  }
})
