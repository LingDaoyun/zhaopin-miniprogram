/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const membershipUtils = readSource('../miniprogram/utils/membership-utils.ts')
const companyMembershipTs = readSource('../miniprogram/pages/company-membership/company-membership.ts')

assertIncludes(membershipUtils, "MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL = '/pages/company-select/company-select'")
assertIncludes(companyMembershipTs, 'wx.redirectTo({ url: MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL })')
assertDoesNotInclude(companyMembershipTs, 'wx.switchTab({ url: MEMBERSHIP_APPLICATION_SUCCESS_REDIRECT_URL })')

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(__dirname, relativePath), 'utf8')
}

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}

function assertDoesNotInclude(actual: string, expected: string): void {
  if (actual.includes(expected)) {
    throw new Error(`Expected source not to include "${expected}"`)
  }
}
