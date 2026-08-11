const fs = require('fs')
const path = require('path')

const pageTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/company-register/company-register.ts'), 'utf8')
const pageWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/company-register/company-register.wxml'), 'utf8')

assertIncludes(pageTs, "const stepTitles = ['基础信息', '法人/联系人', '经营说明']")
assertIncludes(pageTs, "progressText: '1/3'")
assertIncludes(pageTs, "progressWidth: '33.3333%'")
assertIncludes(pageTs, 'const progress = ((current + 1) / stepTitles.length) * 100')
assertIncludes(pageWxml, 'wx:elif="{{step === 1}}"')
assertIncludes(pageWxml, '法人/联系人')
assertIncludes(pageWxml, '法人/联系人姓名')
assertIncludes(pageWxml, '法人/联系人手机号')
assertIncludes(pageWxml, 'data-field="address"')
assertIncludes(pageWxml, 'wx:else')
assertIncludes(pageWxml, 'wx:if="{{step < 2}}"')
assertIncludes(pageTs, 'contactName: form.legalPersonName.trim()')
assertIncludes(pageTs, 'contactPhone: form.legalPersonPhone.trim()')
assertDoesNotInclude(pageWxml, '联系人</text>')
assertDoesNotInclude(pageWxml, '联系电话</text>')
assertDoesNotInclude(pageWxml, '联系邮箱</text>')
assertDoesNotInclude(pageWxml, '法人/联系人信息用于平台审核联系')
assertDoesNotInclude(pageWxml, '有营业执照就传执照；没有营业执照')
assertDoesNotInclude(pageTs, "['contactName', '请填写联系人']")
assertDoesNotInclude(pageTs, "['contactPhone', '请填写联系电话']")
assertDoesNotInclude(pageTs, "contactEmail: ''")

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
