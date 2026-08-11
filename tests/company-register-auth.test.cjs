const fs = require('fs')
const path = require('path')

const companyRegisterTs = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/company-register/company-register.ts'),
  'utf8'
)
const homeTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/home/home.ts'), 'utf8')

assertIncludes(companyRegisterTs, 'ensureRecruiterLogin')
assertIncludes(companyRegisterTs, 'getEntrySession')
assertIncludes(companyRegisterTs, 'isAccountLoggedIn')
assertIncludes(companyRegisterTs, 'handleSessionExpired')
assertIncludes(companyRegisterTs, 'isUnauthorizedError')
assertIncludes(companyRegisterTs, '当前账号不是招聘身份')
assertIncludes(companyRegisterTs, "请先通过“我要招人”完成微信手机号登录")
assertIncludes(companyRegisterTs, 'if (!this.ensureRecruiterLogin()) return')
assertIncludes(homeTs, 'canNavigateToCompanyRegister')
assertIncludes(homeTs, 'if (!this.canNavigateToCompanyRegister()) return')
assertIncludes(homeTs, 'hasRecruiterLoginSession')
assertIncludes(homeTs, '&& !!session.token')
assertIncludes(homeTs, 'fetchRecruiterCompanies({ handleUnauthorized: false })')

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
