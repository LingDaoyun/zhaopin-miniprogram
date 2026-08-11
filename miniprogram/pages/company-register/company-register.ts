// @ts-nocheck
const {
  fetchRecruiterCompanyRegistration,
  registerRecruiterCompany,
  resubmitRecruiterCompany,
  uploadCompanyLicense
} = require('../../utils/recruiter-api')
const { isUnauthorizedError, resolveFileUrl } = require('../../utils/request')
const {
  getAuthToken,
  getEntrySession,
  handleSessionExpired,
  isAccountLoggedIn
} = require('../../utils/user-session')

const stepTitles = ['基础信息', '法人/联系人', '经营说明']
const maxLicenseCount = 3
const maxImageSize = 10 * 1024 * 1024
const maxImageSizeText = '10M'
const recruiterLoginRequiredMessage = '请先通过“我要招人”完成微信手机号登录后，再登记公司。'

function isRecruiterSession(session) {
  return isAccountLoggedIn(session)
    && !!session.token
    && (session.role === 'COMPANY_OWNER' || session.role === 'HR')
}

Page({
  data: {
    step: 0,
    stepTitle: stepTitles[0],
    progressText: '1/3',
    progressWidth: '33.3333%',
    loading: false,
    licenseUploading: false,
    mode: 'create',
    companyId: '',
    heroTitle: '登记公司信息',
    heroDesc: '按步骤填，资料会提交给管理员审核。审核通过后就能发布岗位。',
    submitText: '提交审核',
    maxLicenseCount,
    maxImageSizeText,
    licenseFiles: [],
    licenseText: `有营业执照就上传执照，没有就上传门头照或公司实景图，最多${maxLicenseCount}张`,
    form: {
      name: '',
      shortName: '',
      industry: '',
      scale: '',
      unifiedSocialCreditCode: '',
      legalPersonName: '',
      legalPersonPhone: '',
      businessLicenseUrl: '',
      address: '',
      website: '',
      businessScope: '',
      description: ''
    }
  },

  onLoad(options) {
    if (!this.ensureRecruiterLogin()) return
    if (options && options.mode === 'resubmit' && options.companyId) {
      this.setData({
        mode: 'resubmit',
        companyId: String(options.companyId),
        heroTitle: '修改入驻资料',
        heroDesc: '根据审核意见修改资料后重新提交，管理员会重新审核。',
        submitText: '重新提交审核'
      })
      this.loadRegistrationForEdit(String(options.companyId))
    }
  },

  ensureRecruiterLogin() {
    const session = getEntrySession()
    if (isRecruiterSession(session)) {
      return true
    }

    const content = isAccountLoggedIn(session)
      ? '当前账号不是招聘身份，请回到入口点击“我要招人”重新授权手机号。'
      : recruiterLoginRequiredMessage
    this.showRecruiterLoginRequired(content)
    return false
  },

  showRecruiterLoginRequired(content) {
    wx.showModal({
      title: '请先登录',
      content,
      showCancel: false,
      confirmText: '去登录',
      success: () => {
        wx.reLaunch({ url: '/pages/home/home' })
      }
    })
  },

  async loadRegistrationForEdit(companyId) {
    this.setData({ loading: true })
    try {
      const company = await fetchRecruiterCompanyRegistration(companyId)
      const licenseFiles = this.createExistingImageFiles(company.businessLicenseUrl, '资质照片')
      this.setData({
        form: {
          name: company.name || '',
          shortName: company.shortName || '',
          industry: company.industry || '',
          scale: company.scale || '',
          unifiedSocialCreditCode: company.unifiedSocialCreditCode || '',
          legalPersonName: company.legalPersonName || '',
          legalPersonPhone: company.contactPhone || '',
          businessLicenseUrl: company.businessLicenseUrl || '',
          address: company.address || '',
          website: company.website || '',
          businessScope: company.businessScope || '',
          description: company.description || ''
        },
        licenseFiles,
        licenseText: this.getLicenseText(licenseFiles.length)
      })
      this.hydrateExistingImagePreviews('licenseFiles')
      if (company.verificationStatus !== 'REJECTED') {
        wx.showToast({ title: '当前状态不需要重新提交', icon: 'none' })
      }
    } catch (error) {
      wx.showToast({ title: error && error.message ? error.message : '读取资料失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  createExistingImageFiles(urlText, labelPrefix) {
    return this.splitFileUrls(urlText).map((url, index) => ({
      id: `existing_${labelPrefix}_${index}_${url}`,
      name: `${labelPrefix}${index + 1}`,
      previewUrl: '',
      tempFilePath: '',
      originalTempFilePath: this.resolveFilePreviewUrl(url),
      size: 0,
      width: 0,
      height: 0,
      previewFailed: true,
      url,
      fileId: ''
    }))
  },

  async hydrateExistingImagePreviews(filesKey) {
    const files = (this.data[filesKey] || []).slice()
    if (!files.length) return
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index]
      if (!file || !file.url || file.previewUrl) continue
      const source = this.resolveFilePreviewUrl(file.url)
      if (!source) continue
      const localUrl = await this.downloadPreviewSource(source)
      const nextFiles = (this.data[filesKey] || []).slice()
      if (!nextFiles[index] || nextFiles[index].url !== file.url) continue
      nextFiles[index] = {
        ...nextFiles[index],
        previewUrl: localUrl || '',
        tempFilePath: localUrl || '',
        previewFailed: !localUrl
      }
      this.setData({ [filesKey]: nextFiles })
    }
  },

  splitFileUrls(urlText) {
    const value = String(urlText || '').trim()
    if (!value) return []
    if (value.startsWith('[')) {
      try {
        const parsed = JSON.parse(value)
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item || '').trim()).filter(Boolean)
        }
      } catch {
        // Fall through to comma parsing.
      }
    }
    return value.split(',').map((item) => item.trim()).filter(Boolean)
  },

  resolveFilePreviewUrl(url) {
    const value = String(url || '').trim()
    if (!value) return ''
    return resolveFileUrl(value)
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: e.detail.value
    })
  },

  onUploadLicense() {
    this.chooseRegisterImages({
      filesKey: 'licenseFiles',
      uploadingKey: 'licenseUploading',
      textKey: 'licenseText',
      formKey: 'form.businessLicenseUrl',
      maxCount: maxLicenseCount,
      labelPrefix: '资质照片',
      getText: this.getLicenseText
    })
  },

  chooseRegisterImages(options) {
    if (this.data[options.uploadingKey]) return
    const currentFiles = this.data[options.filesKey] || []
    const remainCount = options.maxCount - currentFiles.length
    if (remainCount <= 0) {
      wx.showToast({ title: `最多上传${options.maxCount}张`, icon: 'none' })
      return
    }

    wx.chooseImage({
      count: remainCount,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        this.setData({
          [options.uploadingKey]: true,
          [options.textKey]: '正在处理图片...'
        })
        try {
          const result = await this.prepareImageFiles(
            res.tempFiles || [],
            res.tempFilePaths || [],
            currentFiles.length,
            options.labelPrefix
          )
          const selectedFiles = result.files
          const pickedCount = Math.max((res.tempFiles || []).length, (res.tempFilePaths || []).length)
          if (!selectedFiles.length) {
            wx.showToast({ title: `请选择${maxImageSizeText}以内的图片`, icon: 'none' })
            return
          }
          if (result.oversizedCount > 0) {
            wx.showToast({ title: `已跳过${result.oversizedCount}张超过${maxImageSizeText}的图片`, icon: 'none' })
          } else if (selectedFiles.length < pickedCount) {
            wx.showToast({ title: '有图片未选入，请重新选择', icon: 'none' })
          }
          const files = currentFiles.concat(selectedFiles).slice(0, options.maxCount)
          this.setData({
            [options.filesKey]: files,
            [options.textKey]: options.getText.call(this, files.length),
            [options.formKey]: this.joinUploadedUrls(files)
          })
        } catch (error) {
          wx.showToast({ title: error && error.message ? error.message : '图片处理失败', icon: 'none' })
        } finally {
          this.setData({ [options.uploadingKey]: false })
        }
      },
      fail: () => {
        this.setData({ [options.uploadingKey]: false })
      }
    })
  },

  async prepareImageFiles(tempFiles, tempFilePaths, startIndex, labelPrefix) {
    const files = []
    let oversizedCount = 0
    const total = Math.max(tempFilePaths.length, tempFiles.length)
    for (let index = 0; index < total; index += 1) {
      const rawFile = tempFiles[index] || {}
      const originalPath = rawFile.path || rawFile.tempFilePath || tempFilePaths[index]
      if (!originalPath) continue

      const fileSize = rawFile.size || await this.getFileSizeSafe(originalPath)
      if (fileSize && fileSize > maxImageSize) {
        oversizedCount += 1
        continue
      }

      const normalized = await this.normalizeImagePreviewPath(originalPath)
      files.push({
        id: `${Date.now()}_${startIndex}_${index}`,
        name: `${labelPrefix}${startIndex + files.length + 1}`,
        previewUrl: normalized.previewUrl,
        tempFilePath: originalPath,
        originalTempFilePath: originalPath,
        size: fileSize || 0,
        width: normalized.width || 0,
        height: normalized.height || 0,
        previewFailed: !normalized.previewUrl,
        url: '',
        fileId: ''
      })
    }
    return { files, oversizedCount }
  },

  async normalizeImagePreviewPath(originalPath) {
    const imageInfo = await this.getImageInfoSafe(originalPath)
    if (!imageInfo || !imageInfo.path) {
      return {
        previewUrl: '',
        width: 0,
        height: 0
      }
    }

    const compressedPath = await this.compressImageSafe(imageInfo.path)
    return {
      previewUrl: compressedPath || imageInfo.path,
      width: imageInfo.width || 0,
      height: imageInfo.height || 0
    }
  },

  getImageInfoSafe(src) {
    return new Promise((resolve) => {
      wx.getImageInfo({
        src,
        success: resolve,
        fail: (error) => {
          console.warn('[register image info failed]', { src, error })
          resolve(null)
        }
      })
    })
  },

  getFileSizeSafe(filePath) {
    return new Promise((resolve) => {
      if (!wx.getFileInfo) {
        resolve(0)
        return
      }
      wx.getFileInfo({
        filePath,
        success: (res) => resolve(res.size || 0),
        fail: (error) => {
          console.warn('[register image file info failed]', { filePath, error })
          resolve(0)
        }
      })
    })
  },

  compressImageSafe(src) {
    return new Promise((resolve) => {
      if (!wx.compressImage) {
        resolve('')
        return
      }
      wx.compressImage({
        src,
        quality: 78,
        success: (res) => {
          resolve(res.tempFilePath || '')
        },
        fail: (error) => {
          console.warn('[register image compress failed]', { src, error })
          resolve('')
        }
      })
    })
  },

  onImageThumbError(e) {
    const index = Number(e.currentTarget.dataset.index)
    const filesKey = e.currentTarget.dataset.group || 'licenseFiles'
    if (Number.isNaN(index)) return
    const files = (this.data[filesKey] || []).slice()
    const file = files[index]
    if (!file) return
    files[index] = {
      ...file,
      previewFailed: true,
      previewUrl: ''
    }
    this.setData({ [filesKey]: files })
  },

  onPreviewLicense(e) {
    this.previewRegisterImage('licenseFiles', Number(e.currentTarget.dataset.index || 0))
  },

  previewRegisterImage(filesKey, index) {
    const files = this.data[filesKey] || []
    const target = files[index]
    if (!target) {
      return
    }
    const urls = files.map((file) => this.getPreviewSource(file)).filter(Boolean)
    if (!urls.length) return
    const current = this.getPreviewSource(target) || urls[0]
    wx.previewImage({
      current,
      urls,
      fail: () => {
        this.previewRegisterImageByDownload(files, target)
      }
    })
  },

  getPreviewSource(file) {
    if (!file) return ''
    return file.previewUrl
      || this.resolveFilePreviewUrl(file.url)
      || file.tempFilePath
      || file.originalTempFilePath
      || ''
  },

  async previewRegisterImageByDownload(files, target) {
    const sources = files.map((file) => this.getPreviewSource(file)).filter(Boolean)
    const currentSource = this.getPreviewSource(target) || sources[0]
    if (!currentSource) {
      wx.showToast({ title: '图片地址为空，无法预览', icon: 'none' })
      return
    }
    wx.showLoading({ title: '加载图片...' })
    try {
      const localUrls = []
      for (let i = 0; i < sources.length; i += 1) {
        const localUrl = await this.downloadPreviewSource(sources[i])
        if (localUrl) localUrls.push(localUrl)
      }
      const current = await this.downloadPreviewSource(currentSource)
      const urls = localUrls.length ? localUrls : [current].filter(Boolean)
      if (!current || !urls.length) {
        wx.showToast({ title: '图片暂时无法预览', icon: 'none' })
        return
      }
      wx.previewImage({
        current,
        urls
      })
    } catch (error) {
      wx.showToast({ title: '图片暂时无法预览', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  downloadPreviewSource(source) {
    if (!/^https?:\/\//.test(source)) {
      return Promise.resolve(source)
    }
    const token = getAuthToken ? getAuthToken() : ''
    const header = token ? { Authorization: `Bearer ${token}` } : {}
    return new Promise((resolve) => {
      wx.downloadFile({
        url: source,
        header,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300 && res.tempFilePath) {
            resolve(res.tempFilePath)
            return
          }
          console.warn('[register image preview download failed]', {
            source,
            statusCode: res.statusCode
          })
          resolve('')
        },
        fail: (error) => {
          console.warn('[register image preview download failed]', { source, error })
          resolve('')
        }
      })
    })
  },

  onRemoveLicense(e) {
    this.removeRegisterImage({
      filesKey: 'licenseFiles',
      textKey: 'licenseText',
      formKey: 'form.businessLicenseUrl',
      getText: this.getLicenseText,
      index: Number(e.currentTarget.dataset.index)
    })
  },

  removeRegisterImage(options) {
    if (Number.isNaN(options.index)) return
    const files = (this.data[options.filesKey] || []).filter((_, fileIndex) => fileIndex !== options.index)
    this.setData({
      [options.filesKey]: files,
      [options.textKey]: options.getText.call(this, files.length),
      [options.formKey]: this.joinUploadedUrls(files)
    })
  },

  onPrev() {
    if (this.data.step <= 0) {
      wx.navigateBack()
      return
    }
    this.updateStep(this.data.step - 1)
  },

  onNext() {
    if (!this.validateStep(this.data.step)) return
    this.updateStep(this.data.step + 1)
  },

  async onSubmit() {
    if (this.data.loading) return
    if (!this.ensureRecruiterLogin()) return
    for (let i = 0; i < stepTitles.length; i += 1) {
      if (!this.validateStep(i)) {
        this.updateStep(i)
        return
      }
    }

    this.setData({ loading: true })
    try {
      await this.ensureLicenseUploaded()
      if (this.data.mode === 'resubmit') {
        await resubmitRecruiterCompany(this.data.companyId, this.buildPayload())
      } else {
        await registerRecruiterCompany(this.buildPayload())
      }
      wx.showModal({
        title: '提交成功',
        content: this.data.mode === 'resubmit'
          ? '重新提交成功，请等待管理员审核。'
          : '注册成功，请等待管理员审核。',
        showCancel: false,
        confirmText: '知道了',
        success: () => {
          wx.switchTab({ url: '/pages/profile/profile' })
        }
      })
    } catch (error) {
      if (isUnauthorizedError(error)) {
        handleSessionExpired({
          content: '登录已过期，请重新通过“我要招人”完成微信手机号登录后再提交公司资料。'
        })
        return
      }
      if (error && error.statusCode === 403 && !isRecruiterSession(getEntrySession())) {
        this.showRecruiterLoginRequired('当前账号不是招聘身份，请先通过“我要招人”完成微信手机号登录后再提交公司资料。')
        return
      }
      wx.showToast({ title: error && error.message ? error.message : '提交失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  updateStep(step) {
    const current = Math.max(0, Math.min(step, stepTitles.length - 1))
    const progress = ((current + 1) / stepTitles.length) * 100
    this.setData({
      step: current,
      stepTitle: stepTitles[current],
      progressText: `${current + 1}/${stepTitles.length}`,
      progressWidth: `${progress}%`
    })
  },

  validateStep(step) {
    const form = this.data.form
    if (step === 0) {
      return this.requireFields([
        ['name', '请填写公司名称'],
        ['industry', '请填写所属行业'],
        ['scale', '请选择或填写公司规模']
      ], form)
    }
    if (step === 1) {
      if (!this.requireFields([
        ['legalPersonName', '请填写法人姓名'],
        ['legalPersonPhone', '请填写法人手机号'],
        ['address', '请填写公司地址']
      ], form)) {
        return false
      }
      const hasLicense = this.data.licenseFiles.length > 0 || !!String(form.businessLicenseUrl || '').trim()
      if (!hasLicense) {
        wx.showToast({ title: '请上传营业执照、门头照或公司实景图', icon: 'none' })
        return false
      }
      return true
    }
    return true
  },

  requireFields(rules, form) {
    for (let i = 0; i < rules.length; i += 1) {
      const [field, message] = rules[i]
      if (!String(form[field] || '').trim()) {
        wx.showToast({ title: message, icon: 'none' })
        return false
      }
    }
    return true
  },

  async ensureLicenseUploaded() {
    return this.ensureImageGroupUploaded({
      filesKey: 'licenseFiles',
      uploadingKey: 'licenseUploading',
      textKey: 'licenseText',
      formKey: 'form.businessLicenseUrl',
      uploadFile: uploadCompanyLicense,
      uploadingMessage: '正在上传资质照片...',
      getText: this.getLicenseText
    })
  },

  async ensureImageGroupUploaded(options) {
    const files = (this.data[options.filesKey] || []).slice()
    const pendingFiles = files.filter((file) => !file.url)
    if (!pendingFiles.length) return

    this.setData({
      [options.uploadingKey]: true,
      [options.textKey]: `${options.uploadingMessage}${pendingFiles.length}张`
    })
    try {
      let uploadedCount = 0
      for (let i = 0; i < files.length; i += 1) {
        if (files[i].url) continue
        const uploaded = await options.uploadFile(files[i].tempFilePath)
        uploadedCount += 1
        files[i] = {
          ...files[i],
          url: uploaded.url,
          fileId: uploaded.fileId || '',
          name: uploaded.originalName || files[i].name,
          size: uploaded.fileSize || files[i].size,
          contentType: uploaded.contentType
        }
        this.setData({
          [options.filesKey]: files,
          [options.textKey]: `已上传${uploadedCount}/${pendingFiles.length}张`
        })
      }
      this.setData({
        [options.filesKey]: files,
        [options.uploadingKey]: false,
        [options.textKey]: options.getText.call(this, files.length),
        [options.formKey]: this.joinUploadedUrls(files)
      })
    } catch (error) {
      this.setData({
        [options.uploadingKey]: false,
        [options.textKey]: options.getText.call(this, files.length)
      })
      throw error
    }
  },

  getLicenseText(count) {
    if (!count) return `营业执照、门头照、公司实景图任选上传，最多${maxLicenseCount}张`
    if (count >= maxLicenseCount) return `已上传资质照片${count}张`
    return `已上传资质照片${count}张，还可继续添加`
  },

  joinUploadedUrls(files) {
    return files
      .map((file) => file.url)
      .filter(Boolean)
      .join(',')
  },

  collectUploadedFileIds(files) {
    return files
      .map((file) => String(file.fileId || '').trim())
      .filter((fileId) => fileId.length > 0)
  },

  buildPayload() {
    const form = this.data.form
    const businessLicenseUrl = this.joinUploadedUrls(this.data.licenseFiles) || form.businessLicenseUrl.trim()
    return {
      name: form.name.trim(),
      shortName: form.shortName.trim(),
      unifiedSocialCreditCode: form.unifiedSocialCreditCode.trim(),
      legalPersonName: form.legalPersonName.trim(),
      legalPersonPhone: form.legalPersonPhone.trim(),
      contactName: form.legalPersonName.trim(),
      contactPhone: form.legalPersonPhone.trim(),
      address: form.address.trim(),
      industry: form.industry.trim(),
      scale: form.scale.trim(),
      website: form.website.trim(),
      description: form.description.trim(),
      businessLicenseUrl,
      businessLicenseFileIds: this.collectUploadedFileIds(this.data.licenseFiles),
      businessScope: form.businessScope.trim()
    }
  }
})
