import {
  buildSquarePostDetailUrl,
  fetchSquareOfficialPosts,
  SquareOfficialPost
} from '../../utils/square-api'
import { createSquareRequestState, SquareRequestState } from '../../utils/square-request-state'

interface SquarePageRequestState {
  officialRequestState?: SquareRequestState
  officialRefreshPromise?: Promise<void>
}

function getOfficialRequestState(page: SquarePageRequestState): SquareRequestState {
  if (!page.officialRequestState) page.officialRequestState = createSquareRequestState()
  return page.officialRequestState
}

Page({
  data: {
    officialPosts: [] as SquareOfficialPost[],
    officialLoading: false,
    officialError: false
  },

  onLoad() {
    this.refreshOfficialPosts()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.refreshOfficialPosts()
  },

  async onPullDownRefresh() {
    try {
      await this.refreshOfficialPosts(true)
    } finally {
      wx.stopPullDownRefresh()
    }
  },

  refreshOfficialPosts(force = false): Promise<void> {
    const page = this as typeof this & SquarePageRequestState
    if (page.officialRefreshPromise && !force) return page.officialRefreshPromise

    const requestState = getOfficialRequestState(page)
    const ticket = requestState.begin()
    this.setData({ officialLoading: true })
    const load = fetchSquareOfficialPosts(1, 20).then((result) => {
      if (!requestState.isCurrent(ticket)) return
      this.setData({
        officialPosts: result.records,
        officialLoading: false,
        officialError: false
      })
    }).catch((error) => {
      if (!requestState.isCurrent(ticket)) return
      console.warn('[square official posts failed]', error)
      this.setData({ officialLoading: false, officialError: true })
    }).finally(() => {
      if (requestState.isCurrent(ticket) && page.officialRefreshPromise === load) {
        page.officialRefreshPromise = undefined
      }
    })
    page.officialRefreshPromise = load
    return load
  },

  onOfficialRetryTap(): Promise<void> {
    return this.refreshOfficialPosts(true)
  },

  onOfficialPostTap(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '')
    if (!id) return
    wx.navigateTo({ url: buildSquarePostDetailUrl(id) })
  },

  onShareAppMessage() {
    return {
      title: '家门口好工作广场',
      path: '/pages/square/square'
    }
  },

  onUnload() {
    const page = this as typeof this & SquarePageRequestState
    page.officialRequestState?.invalidate()
    page.officialRefreshPromise = undefined
  }
})
