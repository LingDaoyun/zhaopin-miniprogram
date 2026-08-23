import { request } from './request'

export interface RegionNode {
  code: string
  name: string
  level: number
  children?: RegionNode[]
}

export interface CountyRegion {
  code: string
  name: string
  cityName: string
  provinceName: string
  label: string
}

export interface BackendJobRequirement {
  skills?: string
  description?: string
}

export interface BackendJob {
  id: string
  companyId?: string
  title?: string
  companyName?: string
  department?: string
  jobType?: string
  headCount?: number
  description?: string
  salaryMin?: number
  salaryMax?: number
  regionCode?: string
  provinceName?: string
  cityName?: string
  districtName?: string
  city?: string
  district?: string
  address?: string
  contactName?: string
  contactPhone?: string
  contactWechat?: string
  experience?: string
  education?: string
  tags?: string
  status?: string
  reviewRemark?: string
  closeSource?: string
  publishedAt?: string
  lastRefreshedAt?: string
  refreshCountDate?: string
  refreshCountToday?: number
  refreshRemainingToday?: number
  vipTopUntil?: string
  viewCount?: number
  createdAt?: string
  requirement?: BackendJobRequirement
}

export interface BackendFavoriteJob extends BackendJob {
  favoritedAt?: string
  available?: boolean
  statusText?: string
}

export interface PageResult<T> {
  records?: T[]
  list?: T[]
  total: number
  page: number
  pageSize: number
}

export interface JobQueryParams {
  page?: number
  pageSize?: number
  keyword?: string
  regionCode?: string
  salaryMin?: number
  salaryMax?: number
  jobType?: string
  featureTag?: string
  sort?: 'COMPREHENSIVE' | 'LATEST'
}

export interface MiniprogramDisplaySettings {
  defaultRegionCode?: string
  defaultRegionName?: string
  defaultCityCode?: string
  defaultCityName?: string
  /** 默认地区层级：1-省 2-市 3-区县；省/市级时岗位检索按范围匹配 */
  regionLevel?: number
  provinceName?: string
  cityName?: string
  districtName?: string
}

export interface RecruiterView {
  name: string
  position: string
  avatar: string
  activeTime: string
}

export interface JobContact {
  jobId: string
  companyId: string
  contactName: string
  contactPhone: string
}

export interface JobFavoriteState {
  jobId: string
  favorited: boolean
}

export interface MiniprogramJobContactHistory {
  id: string
  jobId: string
  companyId?: string
  jobTitle: string
  companyName: string
  contactName: string
  contactPhone?: string
  status?: string
  statusText: string
  available: boolean
  contactedAt?: string
}

export interface JobView {
  id: string
  title: string
  salary: string
  salaryDesc: string
  company: string
  companyLogo: string
  companyStage: string
  companySize: string
  companyIndustry: string
  tags: string[]
  city: string
  district: string
  address: string
  recruiter: RecruiterView
  description: string[]
  requirements: string[]
  benefits: string[]
  publishTime: string
  education: string
  experience: string
  type: string
  vipTopUntil?: string
}

export interface SelectedFilterChip {
  key: string
  label: string
  value: string
  text: string
}

export function fetchMiniprogramRegionTree(): Promise<RegionNode[]> {
  return request<RegionNode[]>({ url: '/miniprogram/regions/tree', auth: false })
}

export function fetchMiniprogramJobs(params: JobQueryParams = {}): Promise<PageResult<BackendJob>> {
  return request<PageResult<BackendJob>>({
    url: `/miniprogram/jobs${toQuery(params)}`,
    auth: false
  })
}

export function fetchMiniprogramVipTopJobs(): Promise<BackendJob[]> {
  return request<BackendJob[]>({
    url: '/miniprogram/jobs/vip-top',
    auth: false
  })
}

export function fetchMiniprogramDisplaySettings(): Promise<MiniprogramDisplaySettings> {
  return request<MiniprogramDisplaySettings>({
    url: '/miniprogram/settings/display',
    auth: false
  })
}

export interface JobFeatureTag {
  id: number
  name: string
}

export function fetchMiniprogramJobFeatureTags(): Promise<JobFeatureTag[]> {
  return request<JobFeatureTag[]>({
    url: '/miniprogram/job-feature-tags',
    auth: false
  })
}

export function fetchMiniprogramPublicJobDetail(jobId: string): Promise<BackendJob> {
  return request<BackendJob>({ url: `/miniprogram/jobs/${jobId}`, auth: false })
}

export function fetchMiniprogramSecureJobDetail(jobId: string): Promise<BackendJob> {
  return request<BackendJob>({ url: `/miniprogram/jobs/${jobId}/secure-detail` })
}

export function revealMiniprogramJobContact(jobId: string): Promise<JobContact> {
  return request<JobContact>({ url: `/miniprogram/jobs/${jobId}/contact` })
}

export function fetchMiniprogramJobContactHistory(): Promise<MiniprogramJobContactHistory[]> {
  return request<MiniprogramJobContactHistory[]>({ url: '/miniprogram/candidate/contact-history' })
}

export function fetchMiniprogramJobFavorites(): Promise<BackendFavoriteJob[]> {
  return request<BackendFavoriteJob[]>({ url: '/miniprogram/candidate/job-favorites' })
}

export function fetchMiniprogramJobFavoriteState(jobId: string): Promise<JobFavoriteState> {
  return request<JobFavoriteState>({ url: `/miniprogram/jobs/${jobId}/favorite` })
}

export function favoriteMiniprogramJob(jobId: string): Promise<JobFavoriteState> {
  return request<JobFavoriteState>({
    url: `/miniprogram/jobs/${jobId}/favorite`,
    method: 'POST'
  })
}

export function unfavoriteMiniprogramJob(jobId: string): Promise<JobFavoriteState> {
  return request<JobFavoriteState>({
    url: `/miniprogram/jobs/${jobId}/favorite`,
    method: 'DELETE'
  })
}

export function isFavoriteJobAvailable(job: Pick<BackendFavoriteJob, 'available' | 'status'>): boolean {
  return job.available === true && job.status === 'PUBLISHED'
}

export function getFavoriteStatusText(job: Pick<BackendFavoriteJob, 'available' | 'status' | 'statusText'>): string {
  if (job.statusText) return job.statusText
  if (isFavoriteJobAvailable(job)) return '在招中'
  if (job.status === 'CLOSED') return '已下架'
  if (job.status === 'REJECTED') return '审核未通过'
  if (job.status === 'DRAFT') return '待审核'
  return '不可查看'
}

export function flattenCountyRegions(regions: RegionNode[]): CountyRegion[] {
  const counties: CountyRegion[] = []
  regions.forEach(province => {
    const cityNodes = province.children || []
    cityNodes.forEach(city => {
      const districtNodes = city.children || []
      districtNodes.forEach(county => {
        if (county.level === 3) {
          counties.push({
            code: county.code,
            name: county.name,
            cityName: city.name,
            provinceName: province.name,
            label: `${city.name} · ${county.name}`
          })
        }
      })
    })
  })
  return counties
}

export function mapBackendJobToView(job: BackendJob): JobView {
  const company = job.companyName || '本地企业'
  const recruiterName = job.contactName || '招聘负责人'
  const description = splitText(job.description)
  const requirementLines = splitText(job.requirement?.description)
  const skillLines = splitText(job.requirement?.skills)
  const tags = buildTags(job)
  const jobTypeLabel = formatJobType(job.jobType)
  return {
    id: job.id,
    title: job.title || '本地岗位',
    salary: formatSalary(job.salaryMin, job.salaryMax),
    salaryDesc: '',
    company,
    companyLogo: getLogoText(company),
    companyStage: company,
    companySize: job.headCount ? `招${job.headCount}人` : '规模待完善',
    companyIndustry: job.department || jobTypeLabel || '本地服务',
    tags,
    city: job.cityName || job.city || '',
    district: job.districtName || job.district || '',
    address: job.address || '',
    recruiter: {
      name: recruiterName,
      position: job.department || '招聘负责人',
      avatar: getLogoText(recruiterName).slice(0, 1),
      activeTime: formatPublishTime(job.publishedAt || job.createdAt)
    },
    description: description.length > 0 ? description : ['企业暂未填写详细描述，可先关注薪资和岗位要求。'],
    requirements: [...requirementLines, ...skillLines].length > 0
      ? [...requirementLines, ...skillLines]
      : buildFallbackRequirements(job),
    benefits: tags.length > 0 ? tags : ['本地就业', '就近工作'],
    publishTime: formatPublishTime(job.publishedAt || job.createdAt),
    education: job.education || '学历不限',
    experience: job.experience || '经验不限',
    type: jobTypeLabel || '全职',
    vipTopUntil: job.vipTopUntil
  }
}

export function selectVipTopJobViews(jobs: BackendJob[], now = new Date()): JobView[] {
  const nowTime = now.getTime()
  const selectedCompanyKeys = new Set<string>()
  return jobs
    .filter(job => {
      if (!job.vipTopUntil) return false
      const untilTime = new Date(job.vipTopUntil).getTime()
      return Number.isFinite(untilTime) && untilTime > nowTime
    })
    .filter(job => {
      const companyId = String(job.companyId || '').trim()
      const companyKey = companyId || `job:${String(job.id)}`
      if (selectedCompanyKeys.has(companyKey)) return false
      selectedCompanyKeys.add(companyKey)
      return true
    })
    .slice(0, 3)
    .map(mapBackendJobToView)
}

export function mapVipTopJobViews(jobs: BackendJob[], now = new Date()): JobView[] {
  return selectVipTopJobViews(jobs, now)
}

export function rankJobsByRecommendation(jobs: JobView[], recommendation?: string): JobView[] {
  const tokens = String(recommendation || '')
    .split(/[\/、，,\s]+/)
    .map(item => item.trim())
    .filter(Boolean)
  if (tokens.length === 0) return jobs

  return jobs
    .map((job, index) => ({ job, index }))
    .sort((left, right) => {
      const score = (job: JobView): number => {
        const title = job.title || ''
        const text = [title, ...(job.description || []), job.company || ''].join(' ')
        return tokens.reduce((total, token) => {
          if (title.includes(token)) return total + 2
          return total + (text.includes(token) ? 1 : 0)
        }, 0)
      }
      return score(right.job) - score(left.job) || left.index - right.index
    })
    .map(item => item.job)
}

export function excludeVipJobViews<T extends { id: string }>(jobs: T[], vipJobs: Array<{ id: string }>): T[] {
  if (!vipJobs.length) return jobs
  const vipJobIds = new Set(vipJobs.map(job => job.id))
  return jobs.filter(job => !vipJobIds.has(job.id))
}

export function resolveInitialRegionPreference(
  counties: CountyRegion[],
  storedRegionCode?: string,
  defaultRegionCode?: string
): CountyRegion | undefined {
  const storedCounty = counties.find(item => item.code === storedRegionCode)
  if (storedCounty) return storedCounty
  return counties.find(item => item.code === defaultRegionCode)
}

export function buildSelectedFilterChips<K extends string>(
  selectedFilters: Partial<Record<K, number>>,
  options: Record<K, string[]>,
  labels: Record<K, string>
): SelectedFilterChip[] {
  return (Object.keys(labels) as K[]).reduce<SelectedFilterChip[]>((chips, key) => {
    const index = Number(selectedFilters[key] || 0)
    const value = options[key]?.[index]
    if (index > 0 && value && value !== '不限') {
      const label = labels[key]
      chips.push({
        key,
        label,
        value,
        text: `${label}：${value}`
      })
    }
    return chips
  }, [])
}

export function getPageRecords<T>(page: PageResult<T>): T[] {
  return page.records || page.list || []
}

function toQuery(params: JobQueryParams): string {
  const keys = Object.keys(params) as Array<keyof JobQueryParams>
  const parts = keys
    .filter(key => params[key] !== undefined && params[key] !== '')
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key]))}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}

function buildTags(job: BackendJob): string[] {
  return dedupeTags([
    formatJobType(job.jobType),
    ...splitTags(job.tags)
  ]).slice(0, 5)
}

export function resolveJobTypeFilterValue(label?: string): string | undefined {
  if (!label || label === '不限') return undefined
  const map: Record<string, string> = {
    全职: 'FULL_TIME',
    兼职: 'PART_TIME',
    临时工: 'TEMPORARY',
    半天班: 'TEMPORARY',
    实习: 'INTERN',
    远程: 'REMOTE'
  }
  return map[label] || label
}

export function formatJobType(jobType?: string): string {
  if (!jobType) return ''
  const map: Record<string, string> = {
    FULL_TIME: '全职',
    PART_TIME: '兼职',
    TEMPORARY: '临时工',
    INTERN: '实习',
    REMOTE: '远程'
  }
  return map[jobType] || jobType
}

function buildFallbackRequirements(job: BackendJob): string[] {
  const requirements = ['工作认真负责，能稳定到岗']
  if (job.experience) requirements.push(`经验要求：${job.experience}`)
  if (job.education) requirements.push(`学历要求：${job.education}`)
  return requirements
}

function splitText(text?: string): string[] {
  if (!text) return []
  return text
    .split(/[\n\r；;]/)
    .map(item => item.replace(/^[\s\d.、-]+/, '').trim())
    .filter(Boolean)
}

function splitTags(tags?: string): string[] {
  if (!tags) return []
  return tags
    .split(/[,，、\s]+/)
    .map(item => item.trim())
    .filter(Boolean)
}

function dedupeTags(tags: string[]): string[] {
  const seen = new Set<string>()
  return tags.reduce<string[]>((result, tag) => {
    const normalized = tag.trim()
    if (!normalized || seen.has(normalized)) return result
    seen.add(normalized)
    result.push(normalized)
    return result
  }, [])
}

function formatSalary(min?: number, max?: number): string {
  if (min && max && min !== max) return `${min}-${max}/月`
  if (min && max && min === max) return `${min}/月`
  if (min) return `${min}起`
  if (max) return `${max}以内`
  return '薪资面议'
}

function formatPublishTime(dateText?: string): string {
  if (!dateText) return '近期发布'
  const date = new Date(dateText.replace(/-/g, '/'))
  const timestamp = date.getTime()
  if (Number.isNaN(timestamp)) return '近期发布'
  const diffDays = Math.floor((Date.now() - timestamp) / 86400000)
  if (diffDays <= 0) return '今天发布'
  if (diffDays === 1) return '昨天发布'
  if (diffDays < 30) return `${diffDays}天前发布`
  return '近期发布'
}

function getLogoText(name: string): string {
  const text = name.trim()
  if (!text) return '企'
  return text.length >= 2 ? text.slice(0, 2) : text
}
