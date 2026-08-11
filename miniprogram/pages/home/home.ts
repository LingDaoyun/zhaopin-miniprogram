import { fetchRecruiterCompanies } from '../../utils/recruiter-api'
import { isUnauthorizedError } from '../../utils/request'
import { loginWithWechatPhone, restoreWechatSession } from '../../utils/wechat-auth'
import {
  EntryMode,
  MiniprogramWechatLoginResult,
  UserSession,
  UserRole,
  clearAccountSession,
  getEntrySession,
  isWechatAutoRestoreSuppressed,
  isAccountLoggedIn,
  saveEntryMode
} from '../../utils/user-session'

const RECRUITER_LOGIN_ROLE = 'HR'

function isRecruiterRole(role?: string | null): role is UserRole {
  return role === 'COMPANY_OWNER' || role === 'HR'
}

function hasRecruiterLoginSession(session = getEntrySession()): boolean {
  return isAccountLoggedIn(session) && !!session.token && isRecruiterRole(session.role)
}

function getReusableAccountEntryMode(session: UserSession): Extract<EntryMode, 'candidate' | 'recruiter'> | undefined {
  if (!isAccountLoggedIn(session) || !session.token) return undefined
  if (session.role === 'CANDIDATE') return 'candidate'
  if (isRecruiterRole(session.role)) return 'recruiter'
  return undefined
}

Page({
  data: {
    recruiterCard: {
      mode: 'recruiter',
      title: '我要招人',
      desc: '登录后自动识别你所在公司的招聘身份'
    },
    candidateCard: {
      mode: 'candidate',
      title: '我要找工作',
      desc: '看附近岗位，合适就投简历'
    },
    browseCard: {
      mode: 'visitor',
      title: '先看看',
      desc: '不登录也能看岗位'
    },
    autoRestoreChecked: false,
    autoRestoreLoading: true,
    candidateLoggedIn: false,
    recruiterLoggedIn: false,
    candidateLoginLoading: false,
    recruiterLoginLoading: false
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.refreshEntryLoginState()
    this.tryAutoRestoreWechatSession()
  },

  refreshEntryLoginState() {
    const session = getEntrySession()
    this.setData({
      candidateLoggedIn: isAccountLoggedIn(session) && session.role === 'CANDIDATE',
      recruiterLoggedIn: hasRecruiterLoginSession(session)
    })
  },

  async tryAutoRestoreWechatSession() {
    if (this.data.autoRestoreChecked) return
    if (isWechatAutoRestoreSuppressed()) {
      this.setData({
        autoRestoreChecked: true,
        autoRestoreLoading: false
      })
      return
    }

    const storedMode = getReusableAccountEntryMode(getEntrySession())
    if (storedMode) {
      this.openJobsHome(storedMode)
      return
    }

    this.setData({ autoRestoreLoading: true })
    try {
      const result = await restoreWechatSession()
      if (!result.loggedIn || !result.login) {
        this.setData({
          autoRestoreChecked: true,
          autoRestoreLoading: false
        })
        return
      }

      this.openJobsHome(isRecruiterRole(result.login.userType) ? 'recruiter' : 'candidate')
    } catch (error) {
      console.warn('[home] restore wechat session failed', error)
      this.setData({
        autoRestoreChecked: true,
        autoRestoreLoading: false
      })
    }
  },

  openJobsHome(mode: Extract<EntryMode, 'candidate' | 'recruiter'>) {
    saveEntryMode(mode)
    this.setData({
      autoRestoreChecked: true,
      autoRestoreLoading: false
    })
    wx.switchTab({
      url: '/pages/jobs/jobs',
      fail: () => wx.reLaunch({ url: '/pages/jobs/jobs' })
    })
  },

  onEntryTap(e: WechatMiniprogram.TouchEvent) {
    const mode = e.currentTarget.dataset.mode as EntryMode | undefined
    if (!mode) return
    if (mode === 'recruiter') {
      this.handleRecruiterEntry()
      return
    }
    if (mode === 'candidate') {
      this.handleCandidateEntry()
      return
    }

    saveEntryMode(mode)
    wx.switchTab({ url: '/pages/jobs/jobs' })
  },

  handleCandidateEntry() {
    const session = getEntrySession()
    if (!isAccountLoggedIn(session) || session.role !== 'CANDIDATE') {
      wx.showToast({ title: '请点击我要找工作授权手机号', icon: 'none' })
      return
    }
    saveEntryMode('candidate')
    wx.switchTab({ url: '/pages/jobs/jobs' })
  },

  async handleRecruiterEntry() {
    const before = getEntrySession()
    if (!hasRecruiterLoginSession(before)) {
      wx.showToast({ title: '请点击我要招人授权手机号', icon: 'none' })
      return
    }

    saveEntryMode('recruiter')
    await this.enterRecruiterWorkspace()
  },

  async onEntryWechatPhoneLogin(e: WechatMiniprogram.CustomEvent) {
    const mode = e.currentTarget.dataset.mode as Extract<EntryMode, 'candidate' | 'recruiter'> | undefined
    if (mode !== 'candidate' && mode !== 'recruiter') return
    const isRecruiter = mode === 'recruiter'
    const loadingKey = isRecruiter ? 'recruiterLoginLoading' : 'candidateLoginLoading'
    if (this.data[loadingKey]) return
    const phoneCode = e.detail?.code
    if (!phoneCode) {
      wx.showToast({ title: '需要授权手机号才能登录', icon: 'none' })
      return
    }

    this.setData({ [loadingKey]: true })
    try {
      const loginRole: UserRole = isRecruiter ? RECRUITER_LOGIN_ROLE : 'CANDIDATE'
      const result = await loginWithWechatPhone(phoneCode, loginRole)
      wx.showToast({ title: '登录成功', icon: 'success' })

      if (isRecruiter) {
        if (!isRecruiterRole(result.userType)) {
          wx.showModal({
            title: '未识别到招聘身份',
            content: '当前微信号暂无招聘身份，是否先登记公司成为老板/招聘员？',
            confirmText: '去登记公司',
            success: (res) => {
              if (!res.confirm) {
                return
              }
              this.navigateToCompanyRegister()
            }
          })
          return
        }
        saveEntryMode('recruiter')
        await this.enterRecruiterWorkspace(result)
        return
      }
      saveEntryMode('candidate')
      wx.switchTab({ url: '/pages/jobs/jobs' })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '登录失败', icon: 'none' })
    } finally {
      this.setData({ [loadingKey]: false })
      this.refreshEntryLoginState()
    }
  },

  noop() {},

  async enterRecruiterWorkspace(loginResult?: MiniprogramWechatLoginResult) {
    wx.showLoading({ title: '正在读取公司' })
    try {
      const companies = loginResult?.companies?.length
        ? loginResult.companies
        : await fetchRecruiterCompanies({ handleUnauthorized: false })

      if (!companies.length) {
        this.navigateToCompanyRegister()
        return
      }

      this.navigateToCompanySelect()
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        clearAccountSession()
        wx.showToast({ title: '登录已过期，请重新授权', icon: 'none' })
        this.refreshEntryLoginState()
        return
      }

      if (error?.statusCode === 403) {
        this.navigateToCompanyRegister()
        return
      }
      this.showCompanyReadFailedRegisterFallback(error)
    } finally {
      wx.hideLoading()
    }
  },

  navigateToCompanyRegister() {
    wx.hideLoading()
    if (!this.canNavigateToCompanyRegister()) return
    wx.navigateTo({
      url: '/pages/company-register/company-register',
      fail: () => {
        wx.showToast({ title: '企业注册页打开失败', icon: 'none' })
      }
    })
  },

  canNavigateToCompanyRegister(): boolean {
    const session = getEntrySession()
    if (hasRecruiterLoginSession(session)) {
      return true
    }

    wx.showToast({ title: '请先点击我要招人授权手机号', icon: 'none' })
    wx.reLaunch({ url: '/pages/home/home?login=recruiter' })
    return false
  },

  navigateToCompanySelect() {
    wx.hideLoading()
    wx.navigateTo({
      url: '/pages/company-select/company-select',
      fail: () => {
        wx.showToast({ title: '公司选择页打开失败', icon: 'none' })
      }
    })
  },

  showCompanyReadFailedRegisterFallback(error: any) {
    wx.hideLoading()
    wx.showModal({
      title: '公司读取失败',
      content: error?.message
        ? `暂时没有读取到公司信息：${error.message}。可以先去登记公司。`
        : '暂时没有读取到公司信息，可以先去登记公司。',
      confirmText: '去登记公司',
      cancelText: '稍后再试',
      success: (res) => {
        if (res.confirm) {
          this.navigateToCompanyRegister()
        }
      }
    })
  },

  onShareAppMessage() {
    return {
      title: '家门口好工作',
      path: '/pages/home/home'
    }
  }
})
