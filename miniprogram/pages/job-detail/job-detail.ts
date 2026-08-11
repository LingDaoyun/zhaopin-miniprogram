import {
  favoriteMiniprogramJob,
  fetchMiniprogramJobFavoriteState,
  fetchMiniprogramPublicJobDetail,
  fetchMiniprogramSecureJobDetail,
  mapBackendJobToView,
  revealMiniprogramJobContact,
  unfavoriteMiniprogramJob
} from '../../utils/jobs-api'
import { applyJob } from '../../utils/recruitment-api'
import { isUnauthorizedError } from '../../utils/request'
import {
  AsyncRequestGate,
  createAsyncRequestGate,
  getStableSessionIdentity,
  hasStableAccountSession
} from '../../utils/async-request-gate'
import {
  getEntrySession,
  handleSessionExpired,
  isAccountLoggedIn
} from '../../utils/user-session'
import { loginWithWechatPhone } from '../../utils/wechat-auth'

type ProtectedDetailAction = 'collect' | 'contact' | 'address' | 'apply'

function getContactRequestGate(page: any): AsyncRequestGate {
  if (!page.contactRequestGate) page.contactRequestGate = createAsyncRequestGate()
  return page.contactRequestGate as AsyncRequestGate
}

function getContactAuthIdentity(page: any): string {
  return page.contactAuthIdentity || ''
}

function setContactAuthIdentity(page: any, identity: string): void {
  page.contactAuthIdentity = identity
}

export function buildJobShareContent(jobId: string, job?: any) {
  if (!jobId) {
    return {
      title: '家门口好工作',
      path: '/pages/jobs/jobs'
    }
  }
  const title = job
    ? `${job.title || '本地岗位'} · ${job.salary || '薪资面议'}${job.company ? ` | ${job.company}` : ''}`
    : '家门口好工作'
  return {
    title,
    path: `/pages/job-detail/job-detail?id=${jobId}`
  }
}

Page({
  data: {
    jobId: '',
    job: null as any,
    collected: false,
    isLoggedIn: false,
    candidateLoginLoading: false,
    applying: false,
    applyConfirming: false,
    favoriteLoading: false,
    contactLoading: false,
    phoneCalling: false,
    revealedContactName: '',
    revealedContactPhone: ''
  },

  onLoad(options: Record<string, string | undefined>) {
    const id = options.id || ''
    const session = getEntrySession()
    setContactAuthIdentity(this, getStableSessionIdentity(session))
    this.setData({
      jobId: id,
      isLoggedIn: isAccountLoggedIn(session)
    })
    if (id) {
      this.loadJob(id)
    }
  },

  onShow() {
    const session = getEntrySession()
    const isLoggedIn = isAccountLoggedIn(session)
    const authIdentity = getStableSessionIdentity(session)
    const sessionChanged = getContactAuthIdentity(this) !== authIdentity
    const shouldReload = !!this.data.jobId && (this.data.isLoggedIn !== isLoggedIn || sessionChanged)
    if (!isLoggedIn || sessionChanged) this.clearRevealedContact()
    setContactAuthIdentity(this, authIdentity)
    this.setData({ isLoggedIn })
    if (shouldReload) {
      this.loadJob(this.data.jobId)
    }
  },

  onHide() {
    this.clearRevealedContact()
  },

  onUnload() {
    this.clearRevealedContact()
  },

  async loadJob(jobId: string) {
    const loggedIn = isAccountLoggedIn()
    if (!hasStableAccountSession(getEntrySession())) this.clearRevealedContact()
    try {
      const detail = loggedIn
        ? await fetchMiniprogramSecureJobDetail(jobId)
        : await fetchMiniprogramPublicJobDetail(jobId)
      this.setData({ job: mapBackendJobToView(detail), isLoggedIn: loggedIn })
      if (loggedIn) {
        this.loadFavoriteState(jobId)
      } else {
        this.setData({ collected: false })
      }
    } catch (error) {
      if (loggedIn && isUnauthorizedError(error)) {
        this.clearRevealedContact()
        handleSessionExpired({ content: '登录已过期，请重新微信授权后再查看岗位。' })
        return
      }
      if (loggedIn) {
        await this.loadPublicJob(jobId)
        return
      }
      wx.showToast({ title: this.getErrorMessage(error), icon: 'none' })
    }
  },

  async loadPublicJob(jobId: string) {
    this.clearRevealedContact()
    try {
      const detail = await fetchMiniprogramPublicJobDetail(jobId)
      this.setData({ job: mapBackendJobToView(detail), isLoggedIn: false, collected: false })
    } catch (error) {
      wx.showToast({ title: this.getErrorMessage(error), icon: 'none' })
    }
  },

  async loadFavoriteState(jobId: string) {
    try {
      const state = await fetchMiniprogramJobFavoriteState(jobId)
      this.setData({ collected: state.favorited })
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        this.setData({ collected: false })
      }
    }
  },

  async onCollect() {
    if (!this.data.isLoggedIn) {
      return
    }
    if (!this.data.jobId || this.data.favoriteLoading) return
    const nextCollected = !this.data.collected
    this.setData({ favoriteLoading: true })
    try {
      const state = nextCollected
        ? await favoriteMiniprogramJob(this.data.jobId)
        : await unfavoriteMiniprogramJob(this.data.jobId)
      this.setData({ collected: state.favorited })
      wx.showToast({
        title: state.favorited ? '已收藏' : '已取消收藏',
        icon: 'success'
      })
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        handleSessionExpired({ content: '登录已过期，请重新微信授权后再收藏岗位。' })
        return
      }
      wx.showToast({ title: error?.message || '收藏操作失败', icon: 'none' })
    } finally {
      this.setData({ favoriteLoading: false })
    }
  },

  async onRevealContact() {
    const session = getEntrySession()
    if (!this.data.isLoggedIn || !hasStableAccountSession(session)) {
      this.clearRevealedContact()
      return
    }
    if (!this.data.jobId || this.data.revealedContactPhone || this.data.contactLoading) return

    const jobId = this.data.jobId
    const gate = getContactRequestGate(this)
    const ticket = gate.begin(session, jobId)
    this.setData({ contactLoading: true })
    try {
      const contact = await revealMiniprogramJobContact(jobId)
      const currentSession = getEntrySession()
      if (!gate.isCurrent(ticket, currentSession, this.data.jobId)) {
        if (!hasStableAccountSession(currentSession)) this.clearRevealedContact()
        return
      }
      this.setData({
        revealedContactName: contact.contactName,
        revealedContactPhone: contact.contactPhone
      })
    } catch (error: any) {
      const currentSession = getEntrySession()
      if (!gate.isCurrent(ticket, currentSession, this.data.jobId)) {
        if (!hasStableAccountSession(currentSession)) this.clearRevealedContact()
        return
      }
      if (isUnauthorizedError(error)) {
        this.clearRevealedContact()
        handleSessionExpired({ content: '登录已过期，请重新微信授权后再查看招聘电话。' })
        return
      }
      wx.showToast({ title: error?.message || '招聘电话获取失败', icon: 'none' })
    } finally {
      if (gate.isCurrent(ticket, getEntrySession(), this.data.jobId)) {
        this.setData({ contactLoading: false })
      }
    }
  },

  onCallRecruiter() {
    const phoneNumber = this.data.revealedContactPhone
    if (!phoneNumber || this.data.phoneCalling) return
    this.setData({ phoneCalling: true })
    wx.makePhoneCall({
      phoneNumber,
      complete: () => this.setData({ phoneCalling: false })
    })
  },

  onApply() {
    if (!this.data.isLoggedIn) {
      return
    }
    if (this.data.applying || this.data.applyConfirming) return
    const job = this.data.job
    if (!job) return

    this.setData({ applyConfirming: true })
    wx.showModal({
      title: '确认投递',
      content: '投递后，该企业可以查看你本次投递的简历和手机号，并通过电话联系你。',
      confirmText: '投递',
      success: async (res) => {
        if (!res.confirm) {
          this.setData({ applyConfirming: false })
          return
        }
        this.setData({ applying: true, applyConfirming: false })
        try {
          await applyJob({
            jobId: this.data.jobId,
            applyMessage: `我想应聘「${job.title}」，请联系我。`,
            contactConsent: true
          })
          this.showApplySuccess()
        } catch (error: any) {
          if (isUnauthorizedError(error)) {
            handleSessionExpired({ content: '登录已过期，请重新微信授权后再投递。' })
            return
          }
          wx.showToast({ title: error?.message || '投递失败', icon: 'none' })
        } finally {
          this.setData({ applying: false })
        }
      },
      fail: () => this.setData({ applyConfirming: false }),
      complete: () => {
        if (!this.data.applying) this.setData({ applyConfirming: false })
      }
    })
  },

  async onProtectedWechatPhoneLogin(e: WechatMiniprogram.CustomEvent) {
    const actionValue = String(e.currentTarget.dataset.action || '')
    if (!['collect', 'contact', 'address', 'apply'].includes(actionValue) || this.data.candidateLoginLoading) {
      return
    }
    const action = actionValue as ProtectedDetailAction
    const phoneCode = e.detail?.code
    if (!phoneCode) {
      wx.showToast({ title: '需要授权手机号才能继续', icon: 'none' })
      return
    }

    this.setData({ candidateLoginLoading: true })
    try {
      await loginWithWechatPhone(phoneCode, 'CANDIDATE')
      this.setData({ isLoggedIn: true })
      wx.showToast({ title: '登录成功', icon: 'success' })

      if (action === 'address') {
        await this.loadJob(this.data.jobId)
        return
      }
      if (action === 'collect') {
        await this.onCollect()
        return
      }
      if (action === 'contact') {
        await this.onRevealContact()
        return
      }
      this.onApply()
    } catch (error: any) {
      wx.showToast({ title: error?.message || '登录失败', icon: 'none' })
    } finally {
      this.setData({
        candidateLoginLoading: false,
        isLoggedIn: isAccountLoggedIn(getEntrySession())
      })
    }
  },

  clearRevealedContact() {
    getContactRequestGate(this).invalidate()
    this.setData({
      revealedContactName: '',
      revealedContactPhone: '',
      contactLoading: false,
      phoneCalling: false
    })
  },

  showApplySuccess() {
    wx.showModal({
      title: '投递成功',
      content: '投递成功，招聘方可以查看你授权的手机号并通过电话联系你。',
      confirmText: '我的投递',
      cancelText: '知道了',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({ url: '/pages/applications/applications?mode=candidate' })
        }
      }
    })
  },

  getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : '岗位加载失败'
  },

  onShareAppMessage() {
    return buildJobShareContent(this.data.jobId, this.data.job)
  }
})
