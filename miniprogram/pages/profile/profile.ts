import {
  AccountUserInfo,
  clearAccountSession,
  getEntryModeLabel,
  getEntrySession,
  getStoredAccountUser,
  isAccountLoggedIn,
  maskPhone,
  returnToRoleSelection,
  saveAccountAvatar,
  saveStoredAccountUser,
  showLoginRequired,
  suppressWechatAutoRestore
} from '../../utils/user-session'
import { uploadAccountAvatar } from '../../utils/account-api'
import {
  CandidateProfileCompletion,
  fetchCandidateProfileCompletion,
  saveCandidateProfileCompletion,
  uploadResumeAttachment
} from '../../utils/candidate-profile-api'
import { fetchRecruiterJobStats, fetchRecruiterMembers } from '../../utils/recruiter-api'
import { fetchMyApplications, fetchRecruiterApplications } from '../../utils/recruitment-api'
import { fetchMiniprogramDisplaySettings, fetchMiniprogramJobContactHistory, fetchMiniprogramJobFavorites } from '../../utils/jobs-api'
import { buildCandidateActivityCounts } from '../../utils/candidate-activity'
import { AsyncRequestGate, createAsyncRequestGate } from '../../utils/async-request-gate'
import { checkRecruiterJobPublishCapacity, showRecruiterJobPublishLimit } from '../../utils/recruiter-publish-guard'
import { resolveFileUrl } from '../../utils/request'

const app = getApp<IAppOption>()
const OPEN_RESUME_EDITOR_KEY = 'zhaopin_open_resume_editor'

interface StatItem {
  label: string
  value: string
  url?: string
}

interface MenuItem {
  icon: string
  title: string
  desc: string
  url?: string
  action?: 'editResume' | 'publishJob'
}

const candidateMenus: MenuItem[] = [
  { icon: '简', title: '我的简历', desc: '点击编辑求职资料', action: 'editResume' },
  { icon: '藏', title: '收藏职位', desc: '查看收藏岗位状态', url: '/pages/job-favorites/job-favorites' },
  { icon: '投', title: '投递记录', desc: '查看投递和招聘方联系情况', url: '/pages/applications/applications' }
]

const recruiterMenus: MenuItem[] = [
  { icon: '选', title: '选择公司', desc: '多家公司时先选一个', url: '/pages/company-select/company-select' },
  { icon: '会', title: '企业会员', desc: '查看权益、套餐和开通方式', url: '/pages/company-membership/company-membership' },
  { icon: '发', title: '发布职位', desc: '写清工资、地址和要求', action: 'publishJob' },
  { icon: '岗', title: '岗位管理', desc: '查看在招、退回和下架岗位', url: '/pages/job-manage/job-manage' },
  { icon: '历', title: '收到的简历', desc: '看看谁投了简历', url: '/pages/applications/applications' },
  { icon: '员', title: '招聘员管理', desc: '管理公司里的招聘成员', url: '/pages/recruiter-members/recruiter-members' },
  { icon: '数', title: '招聘效果', desc: '看看岗位审核和在招情况', url: '/pages/recruitment-stats/recruitment-stats' },
  { icon: '服', title: '问题反馈', desc: '联系客服和企业微信', url: '/pages/feedback/feedback' }
]

const visitorMenus: MenuItem[] = [
  { icon: '看', title: '浏览记录', desc: '最近看过的岗位', url: '' },
  { icon: '职', title: '求职身份', desc: '选择后可投递和完善简历', url: '' },
  { icon: '招', title: '招聘身份', desc: '选择后可认证企业并发布岗位', url: '' },
  { icon: '服', title: '问题反馈', desc: '联系客服和企业微信', url: '/pages/feedback/feedback' }
]

const candidateStats: StatItem[] = [
  { label: '联系', value: '0', url: '/pages/candidate-contact-history/candidate-contact-history' },
  { label: '投递', value: '0', url: '/pages/applications/applications?mode=candidate' },
  { label: '面试', value: '0', url: '/pages/applications/applications?mode=candidate&status=INTERVIEW' },
  { label: '收藏', value: '0', url: '/pages/job-favorites/job-favorites' }
]

const recruiterStats: StatItem[] = [
  { label: '岗位数量', value: '--', url: '/pages/job-manage/job-manage' },
  { label: '投递', value: '--' },
  { label: '待处理', value: '--' },
  { label: 'HR', value: '--' }
]

const visitorStats: StatItem[] = [
  { label: '浏览', value: '0' },
  { label: '收藏', value: '-' },
  { label: '投递', value: '-' },
  { label: '通知', value: '-' }
]

const ageOptions = Array.from({ length: 50 }, (_, index) => `${index + 16}岁`)
const genderOptions = ['女', '男', '不透露']
const genderValues = [0, 1, -1]
const currentStatusOptions = ['正在找工作', '在职想看看', '学生找实习', '不要打扰']
const currentStatusValues = ['ACTIVE_SEEKING', 'EMPLOYED_OPEN', 'STUDENT', 'DO_NOT_DISTURB']
const expectedPositionOptions = ['普工/操作工', '文员/客服', '销售/导购', '司机/配送', '餐饮/后厨', '家政/保洁', '电工/焊工', '其他']
const jobTypeOptions = ['全职', '兼职', '临时工', '实习']
const jobTypeValues = ['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN']
const baseSkillOptions = ['电工', '焊工', '叉车', 'CNC/数控', '缝纫', '驾驶', '电脑办公', '客服沟通', '收银', '后厨']

interface CompletionSkillOption {
  label: string
  selected: boolean
}

interface CompletionForm {
  realName: string
  phone: string
  age: number | null
  ageIndex: number
  gender: number
  genderIndex: number
  city: string
  currentStatus: string
  currentStatusIndex: number
  expectedPosition: string
  expectedPositionIndex: number
  customPosition: string
  expectedCity: string
  jobType: string
  jobTypeIndex: number
  customSkills: string
  selfEvaluation: string
  attachmentFileId: string
  attachmentName: string
  attachmentUrl: string
  attachmentContentType: string
  attachmentSize: number
}

function createDefaultCompletionForm(phone = ''): CompletionForm {
  return {
    realName: '',
    phone,
    age: null,
    ageIndex: 0,
    gender: -1,
    genderIndex: 2,
    city: '',
    currentStatus: currentStatusValues[0],
    currentStatusIndex: 0,
    expectedPosition: expectedPositionOptions[0],
    expectedPositionIndex: 0,
    customPosition: '',
    expectedCity: '',
    jobType: jobTypeValues[0],
    jobTypeIndex: 0,
    customSkills: '',
    selfEvaluation: '',
    attachmentFileId: '',
    attachmentName: '',
    attachmentUrl: '',
    attachmentContentType: '',
    attachmentSize: 0
  }
}

function buildSkillOptions(skills?: string): CompletionSkillOption[] {
  const selected = splitSkills(skills)
  return baseSkillOptions.map((label) => ({
    label,
    selected: selected.includes(label)
  }))
}

function splitSkills(skills?: string): string[] {
  if (!skills) return []
  return skills
    .split(/[，,\s]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

function getCurrentStatusLabel(value?: string): string {
  const index = currentStatusValues.indexOf(value || '')
  return index >= 0 ? currentStatusOptions[index] : '正在找工作'
}

function getCandidateStatsRequestGate(page: any): AsyncRequestGate {
  if (!page.candidateStatsRequestGate) page.candidateStatsRequestGate = createAsyncRequestGate()
  return page.candidateStatsRequestGate as AsyncRequestGate
}

Page({
  data: {
    userInfo: null as any,
    modeLabel: '游客浏览',
    headerTitle: '先逛逛',
    headerSubtitle: '不登录也能浏览公开岗位',
    headerAvatar: '游',
    headerAvatarUrl: '',
    avatarUpdating: false,
    headerTags: ['公开岗位', '公司信息', '搜索筛选'],
    statsList: visitorStats,
    menuList: visitorMenus,
    isLoggedIn: false,
    completionVisible: false,
    completionStep: 0,
    completionChecking: false,
    completionLoading: false,
    completionUploadLoading: false,
    completionDismissed: false,
    completionForm: createDefaultCompletionForm(),
    completionSkillOptions: buildSkillOptions(),
    // 意向地区未手动选择过时，按后台小程序设置的默认地区展示
    defaultExpectedRegion: '',
    ageOptions,
    genderOptions,
    currentStatusOptions,
    expectedPositionOptions,
    jobTypeOptions,
    showProgress: false,
    progressTitle: '简历完成度',
    progressPercent: '85%',
    progressWidth: '85%',
    progressTip: '完善项目经验可提高至95%'
  },

  onLoad() {
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo })
    }
    this.applyEntryMode()
    this.loadDefaultExpectedRegion()
  },

  async loadDefaultExpectedRegion() {
    try {
      const settings = await fetchMiniprogramDisplaySettings()
      const chain = [settings?.provinceName, settings?.cityName, settings?.districtName]
        .filter(Boolean)
        .join(' ')
        .trim()
      this.setData({ defaultExpectedRegion: chain || settings?.defaultRegionName || '' })
    } catch {
      this.setData({ defaultExpectedRegion: '' })
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3, hidden: this.data.completionVisible })
    }
    this.applyEntryMode()
    this.openResumeEditorFromEntry()
    this.maybePromptProfileCompletion()
  },

  onHide() {
    getCandidateStatsRequestGate(this).invalidate()
    this.setCustomTabBarHidden(false)
  },

  onUnload() {
    getCandidateStatsRequestGate(this).invalidate()
    this.setCustomTabBarHidden(false)
  },

  onMenuTap(e: any) {
    const index = e.currentTarget.dataset.index
    const item = this.data.menuList[index] as MenuItem | undefined
    if (!item) return
    if (item.action === 'editResume') {
      this.onResumeEditTap()
      return
    }
    if (item.action === 'publishJob') {
      this.onPublishJobTap()
      return
    }
    if (item && item.url) {
      const session = getEntrySession()
      if (shouldBlockRecruiterMenu(item.title, session.activeCompanyAuditStatus, session.entryMode)) {
        showRecruiterCompanyAuditPrompt(session.activeCompanyAuditStatus)
        return
      }
      wx.navigateTo({ url: item.url })
      return
    }
    wx.showToast({ title: '功能开发中', icon: 'none' })
  },

  onResumeEditTap() {
    const session = getEntrySession()
    if (!isAccountLoggedIn(session)) {
      showLoginRequired()
      return
    }
    if (session.entryMode !== 'candidate') {
      wx.showToast({ title: '请先切换到求职入口', icon: 'none' })
      return
    }
    this.openProfileCompletionEditor()
  },

  async onPublishJobTap() {
    const session = getEntrySession()
    if (shouldBlockRecruiterMenu('发布职位', session.activeCompanyAuditStatus, session.entryMode)) {
      showRecruiterCompanyAuditPrompt(session.activeCompanyAuditStatus)
      return
    }
    if (!session.activeCompanyId) {
      wx.navigateTo({ url: '/pages/company-select/company-select' })
      return
    }
    wx.showLoading({ title: '正在检查名额' })
    try {
      const decision = await checkRecruiterJobPublishCapacity(session.activeCompanyId)
      wx.hideLoading()
      if (!decision.allowed) {
        showRecruiterJobPublishLimit(decision, { companyId: session.activeCompanyId })
        return
      }
    } catch (error: any) {
      wx.hideLoading()
      wx.showToast({ title: error?.message || '发布名额检查失败', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/job-publish/job-publish' })
  },

  onStatTap(e: any) {
    const index = Number(e.currentTarget.dataset.index || 0)
    const item = this.data.statsList[index] as StatItem | undefined
    if (!item?.url) return
    const session = getEntrySession()
    if (item.url.includes('/job-manage') && shouldBlockRecruiterMenu('岗位管理', session.activeCompanyAuditStatus, session.entryMode)) {
      showRecruiterCompanyAuditPrompt(session.activeCompanyAuditStatus)
      return
    }
    wx.navigateTo({ url: item.url })
  },

  onLogoutTap() {
    if (!this.data.isLoggedIn) {
      wx.showToast({ title: '当前还没有登录', icon: 'none' })
      return
    }
    wx.showModal({
      title: '退出当前账号',
      content: '退出后会清理掉当前登录状态。',
      confirmText: '退出登录',
      cancelText: '取消',
      success: (res) => {
        if (!res.confirm) return
        suppressWechatAutoRestore()
        clearAccountSession()
        this.notifyTabBarSessionChange()
        app.globalData.userInfo = undefined
        app.globalData.userSession = getEntrySession()
        this.setData({
          userInfo: null,
          completionVisible: false,
          completionDismissed: false,
          completionForm: createDefaultCompletionForm(),
          completionSkillOptions: buildSkillOptions()
        })
        this.setCustomTabBarHidden(false)
        this.applyEntryMode()
        wx.showToast({ title: '已退出登录', icon: 'success' })
      }
    })
  },

  onSwitchEntryTap() {
    returnToRoleSelection()
    this.notifyTabBarSessionChange()
    app.globalData.userSession = getEntrySession()
    this.setCustomTabBarHidden(false)
    wx.reLaunch({ url: '/pages/home/home' })
  },

  onEditProfile() {
    if (!this.data.isLoggedIn) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    const session = getEntrySession()
    if (session.entryMode !== 'candidate') {
      wx.showToast({ title: '招聘资料暂未开放编辑', icon: 'none' })
      return
    }
    this.onResumeEditTap()
  },

  notifyTabBarSessionChange() {
    if (typeof this.getTabBar !== 'function' || !this.getTabBar()) return
    const tabBar = this.getTabBar()
    if (typeof tabBar.handleSessionChange === 'function') {
      void tabBar.handleSessionChange()
    }
  },

  onAlbumAvatarTap() {
    if (!this.data.isLoggedIn) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    if (this.data.avatarUpdating) return
    void this.chooseAndUploadAvatar()
  },

  async onChooseWechatAvatar(e: WechatMiniprogram.CustomEvent) {
    if (!this.data.isLoggedIn || this.data.avatarUpdating) return
    const filePath = String(e.detail?.avatarUrl || '')
    if (!filePath) {
      wx.showToast({ title: '没有获取到微信头像', icon: 'none' })
      return
    }
    await this.uploadAvatarFile(filePath, '头像已更新', '头像更新失败')
  },

  async chooseAndUploadAvatar() {
    try {
      const filePath = await this.chooseAvatarFile()
      await this.uploadAvatarFile(filePath, '头像已上传', '上传失败')
    } catch (error: any) {
      if (error?.message !== 'cancel') {
        wx.showToast({ title: error?.message || '上传失败', icon: 'none' })
      }
    }
  },

  async uploadAvatarFile(filePath: string, successTitle: string, failureTitle: string) {
    this.setData({ avatarUpdating: true })
    try {
      const result = await uploadAccountAvatar(filePath)
      this.applyAvatarUrl(result.avatarUrl)
      wx.showToast({ title: successTitle, icon: 'success' })
    } catch (error: any) {
      wx.showToast({ title: error?.message || failureTitle, icon: 'none' })
    } finally {
      this.setData({ avatarUpdating: false })
    }
  },

  chooseAvatarFile(): Promise<string> {
    return new Promise((resolve, reject) => {
      const wxAny = wx as any
      if (wxAny.chooseMedia) {
        wxAny.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          success: (res: any) => {
            const filePath = res.tempFiles?.[0]?.tempFilePath
            filePath ? resolve(filePath) : reject(new Error('没有选择图片'))
          },
          fail: () => reject(new Error('cancel'))
        })
        return
      }

      wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const filePath = res.tempFilePaths[0]
          filePath ? resolve(filePath) : reject(new Error('没有选择图片'))
        },
        fail: () => reject(new Error('cancel'))
      })
    })
  },

  applyAvatarUrl(avatarUrl: string) {
    const normalizedAvatarUrl = resolveFileUrl(avatarUrl)
    const storedUser = saveAccountAvatar(avatarUrl)
    const fallbackUser = this.data.userInfo
      ? { ...this.data.userInfo, avatarUrl }
      : undefined
    const userInfo = storedUser || fallbackUser
    if (userInfo) {
      app.globalData.userInfo = userInfo
      this.setData({ userInfo })
    }
    this.setData({ headerAvatarUrl: normalizedAvatarUrl })
  },

  async maybePromptProfileCompletion(force = false) {
    const session = getEntrySession()
    if (session.entryMode !== 'candidate' || !isAccountLoggedIn(session)) return
    if (this.data.completionVisible || this.data.completionChecking) return
    if (!force && this.data.completionDismissed) return

    this.setData({ completionChecking: true })
    try {
      const completion = await fetchCandidateProfileCompletion()
      this.applyProfileCompletion(completion)
      if (completion.profileCompletionRequired && (force || !this.data.completionDismissed)) {
        this.openCompletionDialog(completion)
      }
    } catch (error: any) {
      wx.showToast({ title: error?.message || '资料状态获取失败', icon: 'none' })
    } finally {
      this.setData({ completionChecking: false })
    }
  },

  async openProfileCompletionEditor() {
    if (this.data.completionChecking) return
    this.setData({ completionChecking: true, completionDismissed: false })
    try {
      const completion = await fetchCandidateProfileCompletion()
      this.applyProfileCompletion(completion)
      this.openCompletionDialog(completion)
    } catch (error: any) {
      wx.showToast({ title: error?.message || '资料获取失败', icon: 'none' })
    } finally {
      this.setData({ completionChecking: false })
    }
  },

  openResumeEditorFromEntry() {
    const session = getEntrySession()
    if (session.entryMode !== 'candidate') return
    try {
      const shouldOpen = wx.getStorageSync(OPEN_RESUME_EDITOR_KEY)
      if (!shouldOpen) return
      wx.removeStorageSync(OPEN_RESUME_EDITOR_KEY)
    } catch {
      return
    }
    void this.openProfileCompletionEditor()
  },

  openCompletionDialog(completion?: CandidateProfileCompletion) {
    this.setCustomTabBarHidden(true)
    this.setData({
      completionVisible: true,
      completionStep: 0,
      completionForm: this.buildCompletionForm(completion),
      completionSkillOptions: buildSkillOptions(completion?.intention?.skills)
    })
  },

  onCompletionClose() {
    this.setCustomTabBarHidden(false)
    this.setData({
      completionVisible: false,
      completionDismissed: true
    })
  },

  onCompletionInput(e: any) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`completionForm.${field}`]: e.detail.value
    })
  },

  onCompletionPickerChange(e: any) {
    const field = e.currentTarget.dataset.field
    const index = Number(e.detail.value)
    if (field === 'age') {
      this.setData({
        'completionForm.ageIndex': index,
        'completionForm.age': index + 16
      })
      return
    }
    if (field === 'gender') {
      this.setData({
        'completionForm.genderIndex': index,
        'completionForm.gender': genderValues[index]
      })
      return
    }
    if (field === 'currentStatus') {
      this.setData({
        'completionForm.currentStatusIndex': index,
        'completionForm.currentStatus': currentStatusValues[index]
      })
      return
    }
    if (field === 'expectedPosition') {
      this.setData({
        'completionForm.expectedPositionIndex': index,
        'completionForm.expectedPosition': expectedPositionOptions[index],
        'completionForm.customPosition': index === expectedPositionOptions.length - 1 ? this.data.completionForm.customPosition : ''
      })
      return
    }
    if (field === 'jobType') {
      this.setData({
        'completionForm.jobTypeIndex': index,
        'completionForm.jobType': jobTypeValues[index]
      })
    }
  },

  onCompletionCityChange(e: any) {
    const region = e.detail.value as string[]
    this.setData({
      'completionForm.city': region.filter(Boolean).join(' ')
    })
  },

  onCompletionExpectedCityChange(e: any) {
    const region = e.detail.value as string[]
    this.setData({
      'completionForm.expectedCity': region.filter(Boolean).join(' ')
    })
  },

  onCompletionSkillTap(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const options = this.data.completionSkillOptions.map((item: CompletionSkillOption, optionIndex: number) => ({
      ...item,
      selected: optionIndex === index ? !item.selected : item.selected
    }))
    this.setData({ completionSkillOptions: options })
  },

  onCompletionPrev() {
    if (this.data.completionStep <= 0) {
      this.onCompletionClose()
      return
    }
    this.setData({ completionStep: 0 })
  },

  onCompletionNext() {
    if (!this.validateCompletionBasic()) return
    this.setData({ completionStep: 1 })
  },

  async onCompletionSubmit() {
    if (this.data.completionLoading) return
    if (!this.validateCompletionBasic() || !this.validateCompletionIntention()) return

    this.setData({ completionLoading: true })
    try {
      const completion = await saveCandidateProfileCompletion(this.buildCompletionPayload())
      this.applyProfileCompletion(completion)
      this.setCustomTabBarHidden(false)
      this.setData({
        completionVisible: false,
        completionDismissed: true
      })
      wx.showToast({ title: '资料已保存', icon: 'success' })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ completionLoading: false })
    }
  },

  setCustomTabBarHidden(hidden: boolean) {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3, hidden })
    }
  },

  onCompletionChooseResume() {
    if (this.data.completionUploadLoading) return
    this.setData({ completionUploadLoading: true })
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf', 'doc', 'docx'],
      success: async (res) => {
        try {
          const file = res.tempFiles[0] as any
          const selectedFileName = String(file.name || '').trim()
          const uploaded = await uploadResumeAttachment(file.path, selectedFileName)
          this.setData({
            'completionForm.attachmentFileId': uploaded.fileId || '',
            'completionForm.attachmentName': selectedFileName || uploaded.originalName || '附件简历',
            'completionForm.attachmentUrl': uploaded.url,
            'completionForm.attachmentContentType': uploaded.contentType,
            'completionForm.attachmentSize': uploaded.fileSize
          })
          wx.showToast({ title: '简历已上传', icon: 'success' })
        } catch (error: any) {
          wx.showToast({ title: error?.message || '上传失败', icon: 'none' })
        } finally {
          this.setData({ completionUploadLoading: false })
        }
      },
      fail: () => {
        this.setData({ completionUploadLoading: false })
      }
    })
  },

  onCompletionRemoveResume() {
    this.setData({
      'completionForm.attachmentFileId': '',
      'completionForm.attachmentName': '',
      'completionForm.attachmentUrl': '',
      'completionForm.attachmentContentType': '',
      'completionForm.attachmentSize': 0
    })
  },

  noop() {},

  applyEntryMode() {
    const session = getEntrySession()
    const userInfo = this.data.userInfo || app.globalData.userInfo || getStoredAccountUser()
    const mode = session.entryMode
    const isLoggedIn = isAccountLoggedIn(session)

    this.setData({ isLoggedIn })

    if (mode === 'candidate' && isLoggedIn && userInfo) {
      this.setData({
        modeLabel: getEntryModeLabel(mode),
        headerTitle: userInfo.name,
        headerSubtitle: userInfo.status,
        headerAvatar: userInfo.avatar,
        headerAvatarUrl: resolveFileUrl(userInfo.avatarUrl || ''),
        headerTags: [userInfo.position, userInfo.experience, userInfo.education],
        statsList: candidateStats,
        menuList: [...candidateMenus, { icon: '服', title: '问题反馈', desc: '联系客服和企业微信', url: '/pages/feedback/feedback' }],
        showProgress: true,
        progressTitle: '简历完成度',
        progressPercent: '85%',
        progressWidth: '85%',
        progressTip: '完善项目经验可提高至95%'
      })
      void this.loadCandidateStats()
      return
    }

    if (mode === 'recruiter') {
      const isHr = session.activeCompanyRole === 'HR'
      const isOwner = session.activeCompanyRole === 'COMPANY_OWNER'
      const companyName = session.activeCompanyName
      const auditStatus = session.activeCompanyAuditStatus
      const auditPassed = auditStatus === 'APPROVED'
      const auditRejected = auditStatus === 'REJECTED'
      const menuList = isOwner
        ? [
            ...recruiterMenus.slice(0, 1),
            { icon: '企', title: '企业注册', desc: '登记新公司或补充企业资料', url: '/pages/company-register/company-register' },
            ...recruiterMenus.slice(1)
          ]
        : recruiterMenus
      this.setData({
        modeLabel: isHr ? '招聘员' : '招聘管理',
        headerTitle: companyName || '招聘工作台',
        headerSubtitle: companyName
          ? (auditPassed ? '公司已审核，可以处理招聘' : auditRejected ? '公司审核未通过，请修改后再提交' : '公司资料已提交，等待管理员审核')
          : '处理岗位、查看投递和联系求职者',
        headerAvatar: '招',
        headerTags: companyName
          ? [isHr ? '招聘员' : '老板', auditPassed ? '已审核' : '待审核', '当前公司']
          : ['招聘', '岗位', '简历'],
        statsList: recruiterStats,
        menuList,
        showProgress: true,
        progressTitle: isOwner ? '企业认证进度' : '公司绑定状态',
        progressPercent: companyName ? (auditPassed ? '已通过' : auditRejected ? '未通过' : '待审核') : '未登记',
        progressWidth: companyName ? (auditPassed ? '100%' : auditRejected ? '45%' : '65%') : '25%',
        progressTip: companyName
          ? (auditPassed ? '可以继续发布岗位和处理简历' : auditRejected ? '请根据审核意见调整公司资料' : '管理员审核通过后可以正式发布岗位')
          : (isOwner ? '登记公司并通过审核后可以发布岗位' : '加入公司并通过审核后可以处理招聘')
      })
      if (session.activeCompanyId) {
        this.loadRecruiterJobStats(session.activeCompanyId)
      }
      return
    }

    this.setData({
      modeLabel: getEntryModeLabel('visitor'),
      headerTitle: '先逛逛',
      headerSubtitle: '不登录也能浏览公开岗位',
      headerAvatar: '游',
      headerAvatarUrl: '',
      headerTags: ['公开岗位', '公司信息', '搜索筛选'],
      statsList: visitorStats,
      menuList: visitorMenus,
      showProgress: false
    })
  },

  async loadRecruiterJobStats(companyId: string) {
    try {
      const [jobStatsResult, applicationsResult, membersResult] = await Promise.allSettled([
        fetchRecruiterJobStats(companyId),
        fetchRecruiterApplications(),
        fetchRecruiterMembers(companyId)
      ])
      const stats = jobStatsResult.status === 'fulfilled' ? jobStatsResult.value : undefined
      const applications = applicationsResult.status === 'fulfilled' ? applicationsResult.value : []
      const members = membersResult.status === 'fulfilled' ? membersResult.value : []
      const pendingApplications = applications.filter((application) => application.status === 'SUBMITTED').length
      const hrCount = members.filter((member) => member.role === 'HR' && member.status === 'APPROVED').length
      this.setData({
        statsList: [
          { label: '岗位数量', value: String(stats?.totalJobs || 0), url: '/pages/job-manage/job-manage' },
          { label: '投递', value: String(applications.length) },
          { label: '待处理', value: String(pendingApplications) },
          { label: 'HR', value: String(hrCount) }
        ]
      })
    } catch (_error) {
      this.setData({ statsList: recruiterStats })
    }
  },

  async loadCandidateStats() {
    const session = getEntrySession()
    if (session.entryMode !== 'candidate' || !isAccountLoggedIn(session)) {
      getCandidateStatsRequestGate(this).invalidate()
      return
    }

    const gate = getCandidateStatsRequestGate(this)
    const ticket = gate.begin(session, 'candidate-stats')
    const [contactsResult, applicationsResult, favoritesResult] = await Promise.allSettled([
      fetchMiniprogramJobContactHistory(),
      fetchMyApplications(),
      fetchMiniprogramJobFavorites()
    ])
    const currentSession = getEntrySession()
    if (currentSession.entryMode !== 'candidate' || !gate.isCurrent(ticket, currentSession, 'candidate-stats')) {
      return
    }

    const contacts = contactsResult.status === 'fulfilled' ? contactsResult.value : []
    const applications = applicationsResult.status === 'fulfilled' ? applicationsResult.value : []
    const favorites = favoritesResult.status === 'fulfilled' ? favoritesResult.value : []
    const counts = buildCandidateActivityCounts({ contacts, applications, favorites })
    this.setData({
      statsList: [
        {
          label: '联系',
          value: contactsResult.status === 'fulfilled' ? String(counts.contacts) : '0',
          url: '/pages/candidate-contact-history/candidate-contact-history'
        },
        {
          label: '投递',
          value: applicationsResult.status === 'fulfilled' ? String(counts.applications) : '0',
          url: '/pages/applications/applications?mode=candidate'
        },
        {
          label: '面试',
          value: applicationsResult.status === 'fulfilled' ? String(counts.interviews) : '0',
          url: '/pages/applications/applications?mode=candidate&status=INTERVIEW'
        },
        {
          label: '收藏',
          value: favoritesResult.status === 'fulfilled' ? String(counts.favorites) : '0',
          url: '/pages/job-favorites/job-favorites'
        }
      ]
    })
  },

  buildCompletionForm(completion?: CandidateProfileCompletion): CompletionForm {
    const session = getEntrySession()
    const storedUser = getStoredAccountUser()
    const basic = completion?.basic
    const intention = completion?.intention
    const age = basic?.age || null
    const ageIndex = age ? Math.max(0, Math.min(age - 16, ageOptions.length - 1)) : 0
    const genderIndex = genderValues.includes(basic?.gender ?? -1)
      ? genderValues.indexOf(basic?.gender ?? -1)
      : 2
    const currentStatus = basic?.currentStatus || intention?.currentStatus || currentStatusValues[0]
    const currentStatusIndex = Math.max(0, currentStatusValues.indexOf(currentStatus))
    const existingPosition = intention?.expectedPosition || expectedPositionOptions[0]
    const expectedPositionIndex = expectedPositionOptions.includes(existingPosition)
      ? expectedPositionOptions.indexOf(existingPosition)
      : expectedPositionOptions.length - 1
    const jobType = intention?.jobType || jobTypeValues[0]
    const jobTypeIndex = Math.max(0, jobTypeValues.indexOf(jobType))
    const selectedSkills = splitSkills(intention?.skills)
    const customSkills = selectedSkills
      .filter((skill) => !baseSkillOptions.includes(skill))
      .join('，')

    return {
      realName: basic?.realName || storedUser?.name || '',
      phone: basic?.phone || session.phone || '',
      age,
      ageIndex,
      gender: basic?.gender ?? -1,
      genderIndex,
      city: basic?.city || '',
      currentStatus,
      currentStatusIndex,
      expectedPosition: expectedPositionIndex === expectedPositionOptions.length - 1 ? '其他' : existingPosition,
      expectedPositionIndex,
      customPosition: expectedPositionIndex === expectedPositionOptions.length - 1 ? existingPosition : '',
      expectedCity: intention?.expectedCity || '',
      jobType,
      jobTypeIndex,
      customSkills,
      selfEvaluation: intention?.selfEvaluation || '',
      attachmentFileId: intention?.attachmentFileId || '',
      attachmentName: intention?.attachmentName || '',
      attachmentUrl: intention?.attachmentUrl || '',
      attachmentContentType: intention?.attachmentContentType || '',
      attachmentSize: intention?.attachmentSize || 0
    }
  },

  validateCompletionBasic(): boolean {
    const form = this.data.completionForm
    if (!form.realName.trim()) {
      wx.showToast({ title: '请填写真实姓名', icon: 'none' })
      return false
    }
    if (!form.phone.trim()) {
      wx.showToast({ title: '请填写常用手机号', icon: 'none' })
      return false
    }
    if (!form.age) {
      wx.showToast({ title: '请选择年龄', icon: 'none' })
      return false
    }
    if (!form.city.trim()) {
      wx.showToast({ title: '请选择常住地区', icon: 'none' })
      return false
    }
    return true
  },

  validateCompletionIntention(): boolean {
    const position = this.resolveExpectedPosition()
    if (!position) {
      wx.showToast({ title: '请选择或填写意向岗位', icon: 'none' })
      return false
    }
    if (!this.resolveSkills()) {
      wx.showToast({ title: '请选择专业技能', icon: 'none' })
      return false
    }
    return true
  },

  buildCompletionPayload() {
    const form = this.data.completionForm
    return {
      realName: form.realName.trim(),
      phone: form.phone.trim(),
      age: form.age || 16,
      gender: form.gender >= 0 ? form.gender : undefined,
      city: form.city.trim(),
      currentStatus: form.currentStatus,
      expectedPosition: this.resolveExpectedPosition(),
      expectedCity: (form.expectedCity || '').trim(),
      jobType: form.jobType,
      skills: this.resolveSkills(),
      selfEvaluation: form.selfEvaluation.trim(),
      attachmentFileId: form.attachmentFileId || undefined
    }
  },

  resolveExpectedPosition(): string {
    const form = this.data.completionForm
    if (form.expectedPositionIndex === expectedPositionOptions.length - 1) {
      return form.customPosition.trim()
    }
    return form.expectedPosition
  },

  resolveSkills(): string {
    const selected = this.data.completionSkillOptions
      .filter((item: CompletionSkillOption) => item.selected)
      .map((item: CompletionSkillOption) => item.label)
    const customSkills = splitSkills(this.data.completionForm.customSkills)
    return [...selected, ...customSkills].join('，')
  },

  applyProfileCompletion(completion: CandidateProfileCompletion) {
    const basic = completion.basic
    const intention = completion.intention
    const previous = getStoredAccountUser()
    const displayName = basic.realName || previous?.name || '求职用户'
    const skills = splitSkills(intention?.skills)
    const accountUser: AccountUserInfo = {
      id: basic.userId,
      name: displayName,
      avatar: displayName.slice(0, 1),
      avatarUrl: previous?.avatarUrl || this.data.headerAvatarUrl || '',
      position: intention?.expectedPosition || previous?.position || '求职者',
      experience: basic.age ? `${basic.age}岁` : '待完善',
      education: skills[0] || '技能待完善',
      status: getCurrentStatusLabel(basic.currentStatus || intention?.currentStatus),
      phone: maskPhone(basic.phone),
      email: previous?.email || ''
    }
    saveStoredAccountUser(accountUser)
    this.setData({
      userInfo: accountUser,
      progressTitle: '资料完成度',
      progressPercent: `${completion.completionPercent}%`,
      progressWidth: `${completion.completionPercent}%`,
      progressTip: completion.profileCompletionRequired ? '完善后更方便老板联系你' : '资料已完善，可以放心投递岗位'
    })
    app.globalData.userInfo = accountUser
    this.applyEntryMode()
    this.setData({
      progressTitle: '资料完成度',
      progressPercent: `${completion.completionPercent}%`,
      progressWidth: `${completion.completionPercent}%`,
      progressTip: completion.profileCompletionRequired ? '完善后更方便老板联系你' : '资料已完善，可以放心投递岗位'
    })
  }
})

function shouldBlockRecruiterMenu(title: string, auditStatus?: string, entryMode?: string): boolean {
  if (entryMode !== 'recruiter' || auditStatus === 'APPROVED') return false
  return ['发布职位', '岗位管理', '收到的简历', '招聘员管理', '招聘效果'].includes(title)
}

function showRecruiterCompanyAuditPrompt(auditStatus?: string) {
  const rejected = auditStatus === 'REJECTED'
  wx.showModal({
    title: rejected ? '公司审核未通过' : '公司正在审核中',
    content: rejected
      ? '当前公司审核未通过，请修改资料后重新提交。'
      : '当前公司正在审核中，审核通过后才能使用招聘功能。',
    showCancel: false,
    confirmText: '知道了'
  })
}
