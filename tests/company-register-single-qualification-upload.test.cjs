const fs = require('fs')
const path = require('path')

const pageTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/company-register/company-register.ts'), 'utf8')
const pageWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/company-register/company-register.wxml'), 'utf8')

assertIncludes(pageWxml, '营业执照 / 门头照 / 公司实景')
assertIncludes(pageTs, '营业执照、门头照或公司实景图')
assertIncludes(pageTs, '正在上传资质照片')
assertDoesNotInclude(pageWxml, '门头 / 公司实景 / 其他概况')
assertDoesNotInclude(pageWxml, 'onUploadCompanyImage')
assertDoesNotInclude(pageWxml, 'companyImages')
assertDoesNotInclude(pageTs, 'uploadCompanyOverviewImage')
assertDoesNotInclude(pageTs, 'ensureCompanyImagesUploaded')
assertDoesNotInclude(pageTs, 'onRemoveCompanyImage')
assertDoesNotInclude(pageTs, 'companyImages')

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual, unexpected) {
  if (actual.includes(unexpected)) {
    throw new Error(`Expected source not to include "${unexpected}"`)
  }
}
