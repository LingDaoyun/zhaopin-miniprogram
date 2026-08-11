import { createRecruiterJob, fetchRecruiterJobDetail, RecruiterJobPayload, updateRecruiterJob } from '../../utils/recruiter-api'
import { BackendJob, CountyRegion, fetchMiniprogramJobFeatureTags, fetchMiniprogramRegionTree, flattenCountyRegions } from '../../utils/jobs-api'
import { getEntrySession, handleSessionExpired, hasRecruiterAccess } from '../../utils/user-session'
import { createSubmitGuard } from '../../utils/submit-guard'
import { isUnauthorizedError } from '../../utils/request'
import { buildUnifiedRequirement, mergeLegacyJobDetails, validateJobDetails } from '../../utils/job-details'

const jobTypeOptions = ['全职', '兼职', '临时工', '实习']
const jobTypeValues = ['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN']
const experienceOptions = ['经验不限', '1年以内', '1-3年', '3年以上']
const educationOptions = ['学历不限', '初中及以上', '高中/中专', '大专及以上']
const salaryOptions = buildSalaryOptions()
const JOB_LIST_URL = '/pages/job-manage/job-manage'
const jobDetailsPlaceholder = '工作内容：每天主要做什么\n\n需要会什么：技能、证件、班次要求\n\n其他要求：年龄、到岗时间等'
const submitGuard = createSubmitGuard()

Page({
  data: {
    loading: false,
    clientSubmitKey: createClientSubmitKey(),
    mode: 'create',
    jobId: '',
    editCloseSource: '',
    pageTitle: '发布职位',
    pageDesc: '',
    submitText: '提交审核',
    companyId: '',
    companyName: '',
    countyRegions: [] as CountyRegion[],
    regionLabels: [] as string[],
    regionIndex: -1,
    jobTypeOptions,
    experienceOptions,
    educationOptions,
    featureTagOptions: [] as string[],
    salaryLabels: salaryOptions.map((item) => item.label),
    jobDetailsPlaceholder,
    form: {
      title: '',
      department: '',
      jobTypeIndex: 0,
      headCount: '1',
      salaryIndex: 1,
      regionCode: '',
      address: '',
      contactName: '',
      contactPhone: '',
      experienceIndex: 0,
      educationIndex: 0,
      tags: '',
      jobDetails: ''
    }
  },

  onLoad(options?: Record<string, string | undefined>) {
    if (!this.ensureRecruiterCompany()) return
    const editJobId = options?.mode === 'edit' ? String(options?.jobId || '') : ''
    const isEdit = !!editJobId
    this.setData({
      mode: isEdit ? 'edit' : 'create',
      jobId: editJobId,
      clientSubmitKey: isEdit ? '' : createClientSubmitKey(),
      pageTitle: isEdit ? '修改职位' : '发布职位',
      pageDesc: isEdit
        ? `${this.data.companyName} · 改好后会重新提交给管理员审核。`
        : `${this.data.companyName} · 把工资、地址和要求写清楚，求职者更容易投递。`,
      submitText: isEdit ? '重新提交审核' : '提交审核'
    })
    this.loadRegions().then(() => {
      if (isEdit) {
        this.loadJobForEdit(editJobId)
      }
    })
    this.loadFeatureTags()
  },

  ensureRecruiterCompany(): boolean {
    const session = getEntrySession()
    if (!hasRecruiterAccess(session) || !session.activeCompanyId) {
      wx.showModal({
        title: '先选择公司',
        content: '发布职位前，需要先登录招聘身份并选择要招聘的公司。',
        confirmText: '去选择',
        cancelText: '返回',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/company-select/company-select' })
          } else {
            wx.navigateBack()
          }
        }
      })
      return false
    }
    this.setData({
      companyId: session.activeCompanyId,
      companyName: session.activeCompanyName || '当前公司',
      'form.contactPhone': session.phone || ''
    })
    return true
  },

  async loadRegions(): Promise<CountyRegion[]> {
    try {
      const regions = flattenCountyRegions(await fetchMiniprogramRegionTree())
      this.setData({
        countyRegions: regions,
        regionLabels: regions.map((item) => item.label)
      })
      return regions
    } catch (error: any) {
      wx.showToast({ title: error?.message || '地区加载失败', icon: 'none' })
      return []
    }
  },

  async loadJobForEdit(jobId: string) {
    if (!jobId) return
    this.setData({ loading: true })
    try {
      const job = await fetchRecruiterJobDetail(jobId)
      if (job.status === 'CLOSED' && job.closeSource !== 'RECRUITER') {
        wx.showModal({
          title: '不能编辑',
          content: '后台下架的岗位需要先提交申诉，不能直接修改上架。',
          showCancel: false,
          success: () => wx.redirectTo({ url: '/pages/job-manage/job-manage' })
        })
        return
      }
      if (job.status === 'CLOSED' && job.closeSource === 'RECRUITER') {
        this.setData({
          editCloseSource: 'RECRUITER',
          pageTitle: '修改职位',
          pageDesc: `${this.data.companyName} · 这是你主动下架的岗位，保存后会直接重新上架。`,
          submitText: '保存并上架'
        })
      } else {
        this.setData({ editCloseSource: '' })
      }
      this.applyJobToForm(job)
    } catch (error: any) {
      wx.showToast({ title: error?.message || '岗位加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  applyJobToForm(job: BackendJob) {
    const regionIndex = this.data.countyRegions.findIndex((item: CountyRegion) => item.code === job.regionCode)
    const salaryIndex = findSalaryIndex(job.salaryMin, job.salaryMax)
    const jobTypeIndex = Math.max(0, jobTypeValues.indexOf(job.jobType || ''))
    const experienceIndex = Math.max(0, experienceOptions.indexOf(job.experience || ''))
    const educationIndex = Math.max(0, educationOptions.indexOf(job.education || ''))
    this.setData({
      regionIndex,
      'form.title': job.title || '',
      'form.department': job.department || '',
      'form.jobTypeIndex': jobTypeIndex,
      'form.headCount': job.headCount ? String(job.headCount) : '1',
      'form.salaryIndex': salaryIndex,
      'form.regionCode': job.regionCode || '',
      'form.address': job.address || '',
      'form.contactName': job.contactName || '',
      'form.contactPhone': job.contactPhone || this.data.form.contactPhone,
      'form.experienceIndex': experienceIndex,
      'form.educationIndex': educationIndex,
      'form.tags': job.tags || '',
      'form.jobDetails': mergeLegacyJobDetails({
        description: job.description,
        skills: job.requirement?.skills,
        requirement: job.requirement?.description
      })
    })
  },

  onInput(e: any) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  onPickerChange(e: any) {
    const field = e.currentTarget.dataset.field
    const index = Number(e.detail.value)
    if (field === 'region') {
      const region = this.data.countyRegions[index]
      this.setData({
        regionIndex: index,
        'form.regionCode': region ? region.code : ''
      })
      return
    }
    this.setData({ [`form.${field}`]: index })
  },

  async loadFeatureTags() {
    try {
      const tags = await fetchMiniprogramJobFeatureTags()
      this.setData({ featureTagOptions: tags.map((item) => item.name).filter(Boolean) })
    } catch {
      this.setData({ featureTagOptions: ['包吃', '包住', '长白班', '离家近'] })
    }
  },

  onFeatureTagTap(e: any) {
    const tag = String(e.currentTarget.dataset.tag || '')
    if (!tag) return
    const tags = splitTags(this.data.form.tags)
    const index = tags.indexOf(tag)
    if (index >= 0) {
      tags.splice(index, 1)
    } else {
      tags.push(tag)
    }
    this.setData({ 'form.tags': tags.join(', ') })
  },

  async onSubmit() {
    if (this.data.loading || submitGuard.isRunning()) return
    const message = this.validateForm()
    if (message) {
      wx.showToast({ title: message, icon: 'none' })
      return
    }
    await submitGuard.run(async () => {
      this.setData({ loading: true })
      try {
        const payload = this.buildPayload()
        if (this.data.mode === 'edit') {
          await updateRecruiterJob(this.data.jobId, payload)
        } else {
          await createRecruiterJob(payload)
        }
        showSubmitSuccessAndClosePage(this.data.mode, this.data.editCloseSource)
      } catch (error: any) {
        if (isUnauthorizedError(error)) {
          handleSessionExpired({ content: '登录已过期，请重新微信授权后再发布岗位。' })
          return
        }
        wx.showToast({ title: error?.message || '发布失败', icon: 'none' })
      } finally {
        this.setData({ loading: false })
      }
    })
  },

  validateForm(): string {
    const form = this.data.form
    if (!form.title.trim()) return '请填写职位名称'
    if (!form.regionCode) return '请选择工作地区'
    if (!form.address.trim()) return '请填写详细地址'
    if (!form.contactName.trim()) return '请填写联系人'
    if (!form.contactPhone.trim()) return '请填写联系电话'
    return validateJobDetails(form.jobDetails)
  },

  buildPayload(): RecruiterJobPayload {
    const form = this.data.form
    const salary = salaryOptions[form.salaryIndex]
    return {
      companyId: this.data.companyId,
      clientSubmitKey: this.data.mode === 'create' ? this.data.clientSubmitKey : undefined,
      title: form.title.trim(),
      department: form.department.trim(),
      jobType: jobTypeValues[form.jobTypeIndex],
      headCount: Number(form.headCount) || 1,
      salaryMin: salary.min,
      salaryMax: salary.max,
      regionCode: form.regionCode,
      address: form.address.trim(),
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim(),
      experience: experienceOptions[form.experienceIndex],
      education: educationOptions[form.educationIndex],
      tags: form.tags.trim(),
      description: form.jobDetails.trim(),
      requirement: buildUnifiedRequirement()
    }
  }
})

function findSalaryIndex(min?: number, max?: number): number {
  const exactIndex = salaryOptions.findIndex((item) => item.min === min && item.max === max)
  if (exactIndex >= 0) return exactIndex
  const rangeIndex = salaryOptions.findIndex((item) =>
    min !== undefined && max !== undefined && min >= item.min && max <= item.max
  )
  return rangeIndex >= 0 ? rangeIndex : 1
}

function buildSalaryOptions() {
  const options: Array<{ label: string; min: number; max: number }> = []
  for (let min = 1000; min < 15000; min += 1000) {
    const max = min + 1000
    options.push({
      label: `${min}-${max}元`,
      min,
      max
    })
  }
  return options
}

function splitTags(value?: string): string[] {
  if (!value) return []
  return value
    .split(/[,，、\s]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function createClientSubmitKey(): string {
  const random = Math.random().toString(36).slice(2, 12)
  return `job-${Date.now()}-${random}`
}

export function getSubmitSuccessTitle(mode: string, editCloseSource: string): string {
  const isEdit = mode === 'edit'
  const isRecruiterReopen = isEdit && editCloseSource === 'RECRUITER'
  if (isRecruiterReopen) return '已重新上架'
  return isEdit ? '已重新提交审核' : '已提交审核'
}

function showSubmitSuccessAndClosePage(mode: string, editCloseSource: string) {
  wx.showToast({ title: getSubmitSuccessTitle(mode, editCloseSource), icon: 'success' })
  setTimeout(() => {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
    if (pages.length > 1) {
      wx.navigateBack({
        fail: () => wx.redirectTo({ url: JOB_LIST_URL })
      })
      return
    }
    wx.redirectTo({ url: JOB_LIST_URL })
  }, 800)
}
