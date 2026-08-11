import {
  BackendFavoriteJob,
  fetchMiniprogramJobFavorites,
  getFavoriteStatusText,
  isFavoriteJobAvailable,
  mapBackendJobToView
} from '../../utils/jobs-api'
import { dedupeLatestByJobId } from '../../utils/candidate-activity'
import { isUnauthorizedError } from '../../utils/request'
import { handleSessionExpired, isAccountLoggedIn, showLoginRequired } from '../../utils/user-session'

interface FavoriteJobItem {
  id: string
  title: string
  salary: string
  company: string
  companyLogo: string
  tags: string[]
  type: string
  publishTime: string
  available: boolean
  statusText: string
  favoritedAt: string
}

function mapFavoriteJob(job: BackendFavoriteJob): FavoriteJobItem {
  const view = mapBackendJobToView(job)
  return {
    id: view.id,
    title: view.title,
    salary: view.salary,
    company: view.company,
    companyLogo: view.companyLogo,
    tags: view.tags,
    type: view.type,
    publishTime: view.publishTime,
    available: isFavoriteJobAvailable(job),
    statusText: getFavoriteStatusText(job),
    favoritedAt: formatFavoriteTime(job.favoritedAt)
  }
}

function formatFavoriteTime(value?: string): string {
  if (!value) return '刚刚收藏'
  const time = new Date(value).getTime()
  if (!Number.isFinite(time)) return '刚刚收藏'
  const diff = Date.now() - time
  if (diff < 60 * 1000) return '刚刚收藏'
  if (diff < 60 * 60 * 1000) return `${Math.max(1, Math.floor(diff / (60 * 1000)))}分钟前收藏`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))}小时前收藏`
  return `${Math.floor(diff / (24 * 60 * 60 * 1000))}天前收藏`
}

Page({
  data: {
    loading: false,
    favorites: [] as FavoriteJobItem[]
  },

  onShow() {
    if (!isAccountLoggedIn()) {
      showLoginRequired()
      return
    }
    this.loadFavorites()
  },

  onPullDownRefresh() {
    this.loadFavorites().finally(() => wx.stopPullDownRefresh())
  },

  async loadFavorites() {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const favorites = dedupeLatestByJobId(await fetchMiniprogramJobFavorites())
      this.setData({ favorites: favorites.map(mapFavoriteJob) })
    } catch (error: any) {
      this.setData({ favorites: [] })
      if (isUnauthorizedError(error)) {
        handleSessionExpired({ content: '登录已过期，请重新微信授权后再查看收藏职位。' })
        return
      }
      wx.showToast({ title: error?.message || '收藏列表加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onJobTap(e: any) {
    const id = String(e.currentTarget.dataset.id || '')
    const available = e.currentTarget.dataset.available === true || e.currentTarget.dataset.available === 'true'
    if (!id || !available) {
      wx.showToast({ title: '该岗位已下线或删除', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/job-detail/job-detail?id=${id}` })
  }
})
