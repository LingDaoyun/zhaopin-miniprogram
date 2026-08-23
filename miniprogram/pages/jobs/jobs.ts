import { filterOptions } from '../../utils/mock-data'
import {
  fetchCandidateProfileCompletion,
  saveCandidateJobIntention
} from '../../utils/candidate-profile-api'
import {
  CountyRegion,
  JobView,
  MiniprogramDisplaySettings,
  excludeVipJobViews,
  fetchMiniprogramDisplaySettings,
  fetchMiniprogramJobs,
  fetchMiniprogramRegionTree,
  fetchMiniprogramVipTopJobs,
  flattenCountyRegions,
  getPageRecords,
  mapVipTopJobViews,
  mapBackendJobToView,
  rankJobsByRecommendation,
  resolveJobTypeFilterValue
} from '../../utils/jobs-api'
import {
  EntryMode,
  getEntrySession,
  isAccountLoggedIn,
  saveEntryMode
} from '../../utils/user-session'
import { loginWithWechatPhone } from '../../utils/wechat-auth'

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300
const FILTER_TYPE_LABELS = {
  salary: '薪资',
  jobType: '班次',
  featureTag: '岗位特色'
}
const expectationPositionOptions = ['普工/操作工', '文员/客服', '销售/导购', '司机/配送', '餐饮/后厨', '家政/保洁', '电工/焊工', '其他']
type ProtectedJobsAction = 'expectation'

let searchDebounceTimer: ReturnType<typeof setTimeout> | undefined
let jobListRequestSeq = 0
let cachedDisplaySettings: MiniprogramDisplaySettings | undefined

/** 后台小程序设置的默认地区（任意层级）；求职期望未配置意向地区时按它展示 */
async function loadDisplaySettingsOnce(): Promise<MiniprogramDisplaySettings | undefined> {
  if (cachedDisplaySettings) return cachedDisplaySettings
  try {
    cachedDisplaySettings = await fetchMiniprogramDisplaySettings()
    return cachedDisplaySettings
  } catch {
    return undefined
  }
}

function isCandidateAccount(session = getEntrySession()): boolean {
  return isAccountLoggedIn(session) && session.entryMode === 'candidate' && session.role === 'CANDIDATE'
}

function clearSearchDebounceTimer() {
  if (searchDebounceTimer !== undefined) {
    clearTimeout(searchDebounceTimer)
    searchDebounceTimer = undefined
  }
}

interface SelectedFilters {
  salary: number
  jobType: number
  featureTag: number
}

interface SalaryRange {
  salaryMin?: number
  salaryMax?: number
}

Page({
  data: {
    jobs: [] as any[],
    vipJobs: [] as any[],
    vipLoaded: false,
    selectedRegionCode: '',
    regionOptions: [] as CountyRegion[],
    isLoggedIn: false,
    candidateLoggedIn: false,
    city: '全部地区',
    expectationTitle: '选择求职期望',
    expectationSummary: '登录后添加意向职位，首页优先推荐',
    expectationActionText: '立即添加',
    expectationPositionOptions,
    expectationPositionIndex: 0,
    recommendationKeyword: '',
    expectationSaving: false,
    candidateLoginLoading: false,
    searchKeyword: '',
    sortMode: 'COMPREHENSIVE' as 'COMPREHENSIVE' | 'LATEST',
    activeFilter: -1,
    showFilter: false,
    showRegionPanel: false,
    filterType: '',
    activeFilterOptions: [] as string[],
    activeFilterValue: 0,
    filterOptions,
    selectedFilters: {
      salary: 0,
      jobType: 0,
      featureTag: 0
    } as SelectedFilters,
    selectedFilterValues: ['', '', ''] as string[],
    filterLabels: ['薪资', '班次', '岗位特色'],
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
    hasMore: false,
    loading: false,
    feedInitialized: false,
    emptyText: '暂无匹配的职位',
    scrollTop: 0,
    showBackTop: false
  },

  onLoad(options: Record<string, string | undefined>) {
    const optionMode = options.mode as EntryMode | undefined
    const session = optionMode ? saveEntryMode(optionMode) : getEntrySession()
    this.setData({
      isLoggedIn: isAccountLoggedIn(session),
      candidateLoggedIn: isCandidateAccount(session)
    })
    this.loadInitialData()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    const session = getEntrySession()
    this.setData({
      isLoggedIn: isAccountLoggedIn(session),
      candidateLoggedIn: isCandidateAccount(session)
    })
    if (!this.data.feedInitialized || this.data.loading) return
    void this.loadExpectationSummary()
    void this.refreshJobFeeds()
  },

  onUnload() {
    clearSearchDebounceTimer()
  },

  async loadInitialData() {
    this.setData({ loading: true, emptyText: '正在加载岗位' })
    try {
      const regions = await fetchMiniprogramRegionTree()
      const countyRegions = flattenCountyRegions(regions)
      const initial = await this.resolveInitialRegion(countyRegions)
      this.setData({
        selectedRegionCode: initial.code,
        city: initial.label || '全部地区',
        regionOptions: initial.options
      })
      await this.loadExpectationSummary()
      await this.refreshJobFeeds()
    } catch (error) {
      this.setData({
        jobs: [],
        total: 0,
        hasMore: false,
        loading: false,
        emptyText: this.getErrorMessage(error)
      })
    } finally {
      this.setData({ feedInitialized: true })
    }
  },

  async refreshJobFeeds() {
    await this.loadVipJobs()
    await this.loadJobs(true)
  },

  async loadVipJobs() {
    try {
      const vipJobs = enrichVipJobViews(mapVipTopJobViews(await fetchMiniprogramVipTopJobs()))
      const jobs = excludeVipJobViews(this.data.jobs, vipJobs)
      this.setData({
        vipJobs,
        vipLoaded: true,
        jobs,
        emptyText: jobs.length > 0 || this.data.loading ? this.data.emptyText : '这个地区暂时没有匹配岗位'
      })
    } catch {
      this.setData({ vipJobs: [], vipLoaded: true })
    }
  },

  /**
   * 初始地区支持三种粒度：后台默认地区可以是省/市/区县。
   * 省/市级时按范围检索（后端按编码前缀匹配），地区面板顶部追加“XX全部”项方便切回整范围。
   */
  async resolveInitialRegion(countyRegions: CountyRegion[]): Promise<{ code: string; label: string; options: CountyRegion[] }> {
    let settings: MiniprogramDisplaySettings | undefined
    try {
      settings = await fetchMiniprogramDisplaySettings()
    } catch {
      settings = undefined
    }

    const defaultCode = settings?.defaultRegionCode || ''
    if (defaultCode) {
      const preferredCounty = countyRegions.find(item => item.code === defaultCode)
      if (preferredCounty) {
        return { code: preferredCounty.code, label: preferredCounty.name, options: countyRegions }
      }
      const level = settings?.regionLevel
      if (level === 1 || level === 2) {
        const scopeName = settings?.defaultRegionName || defaultCode
        const scopeEntry: CountyRegion = {
          code: defaultCode,
          name: scopeName,
          cityName: settings?.cityName || '',
          provinceName: settings?.provinceName || '',
          label: `${scopeName}全部`
        }
        return { code: defaultCode, label: scopeName, options: [scopeEntry, ...countyRegions] }
      }
    }

    try {
      const preview = await fetchMiniprogramJobs({ page: 1, pageSize: 1 })
      const firstJob = getPageRecords(preview)[0]
      const jobCounty = countyRegions.find(item => item.code === firstJob?.regionCode)
      if (jobCounty) return { code: jobCounty.code, label: jobCounty.name, options: countyRegions }
    } catch {
      return this.firstCountySelection(countyRegions)
    }

    return this.firstCountySelection(countyRegions)
  },

  firstCountySelection(countyRegions: CountyRegion[]): { code: string; label: string; options: CountyRegion[] } {
    const first = countyRegions[0]
    return first
      ? { code: first.code, label: first.name, options: countyRegions }
      : { code: '', label: '全部地区', options: countyRegions }
  },

  async loadJobs(reset: boolean) {
    if (this.data.loading && !reset) return
    const nextPage = reset ? 1 : this.data.page + 1
    const searchKeyword = this.data.searchKeyword.trim()
    const keyword = searchKeyword || undefined
    const requestSeq = ++jobListRequestSeq
    this.setData({ loading: true, emptyText: '正在加载岗位' })
    try {
      const result = await fetchMiniprogramJobs({
        ...this.buildFilterParams(),
        page: nextPage,
        pageSize: PAGE_SIZE,
        regionCode: this.data.selectedRegionCode || undefined,
        keyword: keyword || undefined,
        sort: this.data.sortMode
      })
      if (requestSeq !== jobListRequestSeq) return
      const nextJobs = getPageRecords(result).map(mapBackendJobToView)
      const mergedJobs = reset ? nextJobs : [...this.data.jobs, ...nextJobs]
      const recommendedJobs = searchKeyword || this.data.sortMode === 'LATEST'
        ? mergedJobs
        : rankJobsByRecommendation(mergedJobs, this.data.recommendationKeyword)
      const jobs = excludeVipJobViews(recommendedJobs, this.data.vipJobs)
      this.setData({
        jobs,
        page: nextPage,
        pageSize: result.pageSize || PAGE_SIZE,
        total: result.total || 0,
        hasMore: jobs.length < (result.total || 0),
        loading: false,
        emptyText: jobs.length > 0 ? '' : '这个地区暂时没有匹配岗位'
      })
    } catch (error) {
      if (requestSeq !== jobListRequestSeq) return
      this.setData({
        loading: false,
        emptyText: this.getErrorMessage(error)
      })
      wx.showToast({ title: this.getErrorMessage(error), icon: 'none' })
    }
  },

  onSearchInput(e: any) {
    this.setData({ searchKeyword: String(e.detail?.value || '') })
    this.scheduleSearch()
  },

  onSearchConfirm() {
    this.runKeywordSearchNow()
  },

  onSearchClear() {
    if (!this.data.searchKeyword) return
    this.setData({ searchKeyword: '' })
    this.runKeywordSearchNow()
  },

  scheduleSearch() {
    clearSearchDebounceTimer()
    searchDebounceTimer = setTimeout(() => {
      searchDebounceTimer = undefined
      this.loadJobs(true)
    }, SEARCH_DEBOUNCE_MS)
  },

  runKeywordSearchNow() {
    clearSearchDebounceTimer()
    this.loadJobs(true)
  },

  async loadExpectationSummary() {
    const session = getEntrySession()
    // 意向地区没配置时按后台默认地区展示
    const defaultRegionName = (await loadDisplaySettingsOnce())?.defaultRegionName || ''
    if (session.entryMode !== 'candidate' || !isAccountLoggedIn(session)) {
      const nextKeyword = ''
      const previousKeyword = this.data.recommendationKeyword
      this.setData({
        expectationTitle: '选择求职期望',
        expectationSummary: [defaultRegionName, '登录后添加意向职位，首页优先推荐'].filter(Boolean).join(' · '),
        expectationActionText: '立即添加',
        expectationPositionIndex: 0,
        recommendationKeyword: nextKeyword
      })
      if (previousKeyword !== nextKeyword && this.data.jobs.length > 0 && !this.data.searchKeyword.trim()) {
        this.loadJobs(true)
      }
      return
    }
    try {
      const completion = await fetchCandidateProfileCompletion()
      const expectedPosition = resolveExpectationPosition(completion?.intention?.expectedPosition)
      const expectedCity = (completion?.intention?.expectedCity || '').trim() || defaultRegionName
      const jobType = formatJobTypeLabel(completion?.intention?.jobType)
      const summaryParts = [expectedCity, jobType].filter(Boolean)
      const nextKeyword = expectedPosition || ''
      const previousKeyword = this.data.recommendationKeyword
      this.setData({
        expectationTitle: expectedPosition || '选择求职期望',
        expectationSummary: expectedPosition
          ? [summaryParts.join(' · '), '首页会优先推荐这个岗位'].filter(Boolean).join(' · ')
          : [defaultRegionName, '添加期望职位后，首页会优先推荐'].filter(Boolean).join(' · '),
        expectationActionText: expectedPosition ? '修改期望' : '立即添加',
        expectationPositionIndex: getExpectationPositionIndex(expectedPosition),
        recommendationKeyword: nextKeyword
      })
      if (previousKeyword !== nextKeyword && this.data.jobs.length > 0 && !this.data.searchKeyword.trim()) {
        this.loadJobs(true)
      }
    } catch {
      const nextKeyword = ''
      const previousKeyword = this.data.recommendationKeyword
      this.setData({
        expectationTitle: '选择求职期望',
        expectationSummary: [defaultRegionName, '登录后添加意向职位，首页优先推荐'].filter(Boolean).join(' · '),
        expectationActionText: '立即添加',
        expectationPositionIndex: 0,
        recommendationKeyword: nextKeyword
      })
      if (previousKeyword !== nextKeyword && this.data.jobs.length > 0 && !this.data.searchKeyword.trim()) {
        this.loadJobs(true)
      }
    }
  },

  onExpectationPickerChange(e: any) {
    if (this.data.expectationSaving) return
    const index = Number(e.detail?.value)
    const expectedPosition = expectationPositionOptions[index]
    if (!expectedPosition) return
    this.setData({ expectationPositionIndex: index })
    void this.saveExpectationPosition(expectedPosition)
  },

  async onProtectedWechatPhoneLogin(e: WechatMiniprogram.CustomEvent) {
    const action = String(e.currentTarget.dataset.action || '') as ProtectedJobsAction
    if (action !== 'expectation' || this.data.candidateLoginLoading) return
    const phoneCode = e.detail?.code
    if (!phoneCode) {
      wx.showToast({ title: '需要授权手机号才能继续', icon: 'none' })
      return
    }

    this.setData({ candidateLoginLoading: true })
    try {
      await loginWithWechatPhone(phoneCode, 'CANDIDATE')
      saveEntryMode('candidate')
      this.setData({ isLoggedIn: true, candidateLoggedIn: true })
      await this.loadExpectationSummary()
      wx.showToast({ title: '登录成功，请选择岗位', icon: 'success' })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '登录失败', icon: 'none' })
    } finally {
      this.setData({
        candidateLoginLoading: false,
        isLoggedIn: isAccountLoggedIn(getEntrySession()),
        candidateLoggedIn: isCandidateAccount(getEntrySession())
      })
    }
  },

  async saveExpectationPosition(expectedPosition: string) {
    this.setData({ expectationSaving: true })
    try {
      await saveCandidateJobIntention({ expectedPosition })
      wx.showToast({ title: '求职期望已更新', icon: 'success' })
      await this.loadExpectationSummary()
    } catch (error: any) {
      wx.showToast({ title: error?.message || '求职期望保存失败', icon: 'none' })
    } finally {
      this.setData({ expectationSaving: false })
    }
  },

  onSortTap(e: any) {
    const sortMode = String(e.currentTarget.dataset.sortMode || '')
    if (sortMode !== 'COMPREHENSIVE' && sortMode !== 'LATEST') return
    this.setData({
      sortMode,
      activeFilter: -1,
      showFilter: false,
      showRegionPanel: false,
      activeFilterOptions: [],
      activeFilterValue: 0
    }, () => this.loadJobs(true))
  },

  onRegionTap() {
    if (this.data.showRegionPanel) {
      this.onFilterPanelClose()
      return
    }
    this.setData({
      activeFilter: -1,
      showFilter: false,
      showRegionPanel: true,
      activeFilterOptions: [],
      activeFilterValue: 0
    })
  },

  onRegionSelect(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const region = this.data.regionOptions[index] as CountyRegion | undefined
    if (!region) return
    this.setData({
      selectedRegionCode: region.code,
      city: region.name,
      showRegionPanel: false
    }, () => this.loadJobs(true))
  },

  onFilterTap(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    if (this.data.showFilter && this.data.activeFilter === index) {
      this.onFilterPanelClose()
      return
    }
    const filterTypes = ['salary', 'jobType', 'featureTag']
    const filterType = filterTypes[index] as keyof SelectedFilters | undefined
    if (!filterType) return
    this.setData({
      activeFilter: index,
      showFilter: true,
      showRegionPanel: false,
      filterType,
      activeFilterOptions: filterOptions[filterType] || [],
      activeFilterValue: this.data.selectedFilters[filterType] || 0
    })
  },

  onFilterPanelClose() {
    this.setData({
      activeFilter: -1,
      showFilter: false,
      showRegionPanel: false,
      activeFilterOptions: [],
      activeFilterValue: 0
    })
  },

  onFilterSelect(e: any) {
    const type = this.data.filterType as keyof SelectedFilters
    const index = Number(e.currentTarget.dataset.index)
    if (!type || Number.isNaN(index)) return
    const selectedFilters = { ...this.data.selectedFilters, [type]: index }
    this.setData({
      selectedFilters,
      selectedFilterValues: this.buildSelectedFilterValues(selectedFilters),
      activeFilter: -1,
      showFilter: false,
      activeFilterOptions: [],
      activeFilterValue: 0
    }, () => this.loadJobs(true))
  },

  resetFilters() {
    const selectedFilters: SelectedFilters = { salary: 0, jobType: 0, featureTag: 0 }
    this.setData({
      selectedFilters,
      selectedFilterValues: ['', '', ''],
      activeFilter: -1,
      showFilter: false,
      activeFilterOptions: [],
      activeFilterValue: 0
    })
    this.loadJobs(true)
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadJobs(false)
    }
  },

  onPullDownRefresh() {
    this.refreshJobFeeds().finally(() => wx.stopPullDownRefresh())
  },

  onJobTap(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/job-detail/job-detail?id=${id}` })
  },

  buildSelectedFilterValues(selectedFilters: SelectedFilters): string[] {
    return (Object.keys(FILTER_TYPE_LABELS) as Array<keyof SelectedFilters>).map(key => {
      const index = selectedFilters[key] || 0
      const value = filterOptions[key]?.[index]
      return index > 0 && value && value !== '不限' ? value : ''
    })
  },

  buildFilterParams() {
    const filters = this.data.selectedFilters as SelectedFilters
    const params: {
      salaryMin?: number
      salaryMax?: number
      jobType?: string
      featureTag?: string
    } = {}
    const salary = this.resolveSalaryRange(filterOptions.salary[filters.salary])
    const jobType = resolveJobTypeFilterValue(filterOptions.jobType[filters.jobType])
    const featureTag = filterOptions.featureTag[filters.featureTag]
    if (salary.salaryMin !== undefined) params.salaryMin = salary.salaryMin
    if (salary.salaryMax !== undefined) params.salaryMax = salary.salaryMax
    if (jobType) params.jobType = jobType
    if (featureTag && featureTag !== '不限') params.featureTag = featureTag
    return params
  },

  resolveSalaryRange(label: string): SalaryRange {
    if (label === '3K以下') return { salaryMax: 3000 }
    if (label === '3-5K') return { salaryMin: 3000, salaryMax: 5000 }
    if (label === '5-10K') return { salaryMin: 5000, salaryMax: 10000 }
    if (label === '10-15K') return { salaryMin: 10000, salaryMax: 15000 }
    if (label === '15-25K') return { salaryMin: 15000, salaryMax: 25000 }
    if (label === '25-50K') return { salaryMin: 25000, salaryMax: 50000 }
    if (label === '50K以上') return { salaryMin: 50000 }
    return {}
  },

  getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : '岗位加载失败'
  },

  onPageScroll(e: any) {
    this.setData({ showBackTop: e.scrollTop > 600 })
  },

  scrollToTop() {
    wx.pageScrollTo({ scrollTop: 0, duration: 300 })
  },

  onShareAppMessage() {
    return {
      title: '家门口好工作',
      path: '/pages/jobs/jobs'
    }
  }
})

type VipJobView = JobView & {
  vipTags: string[]
  vipLocationText: string
}

function enrichVipJobViews(jobs: JobView[]): VipJobView[] {
  return jobs.map(job => ({
    ...job,
    vipTags: buildVipTags(job),
    vipLocationText: buildVipLocationText(job)
  }))
}

function buildVipTags(job: Pick<JobView, 'tags'>): string[] {
  return Array.from(new Set((job.tags || []).map(item => String(item).trim()).filter(Boolean))).slice(0, 5)
}

function buildVipLocationText(job: Pick<JobView, 'address' | 'district' | 'city' | 'companyStage'>): string {
  return String(job.address || job.district || job.city || job.companyStage || '地址待完善').trim()
}

function resolveExpectationPosition(expectedPosition?: string): string {
  return String(expectedPosition || '').trim()
}

function getExpectationPositionIndex(expectedPosition?: string): number {
  const index = expectationPositionOptions.indexOf(resolveExpectationPosition(expectedPosition))
  return index >= 0 ? index : 0
}

function formatJobTypeLabel(jobType?: string): string {
  if (jobType === 'FULL_TIME') return '全职'
  if (jobType === 'PART_TIME') return '兼职'
  if (jobType === 'TEMPORARY') return '临时工'
  if (jobType === 'INTERN') return '实习'
  return ''
}
