const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('../../zhaopin-front/node_modules/typescript')

const root = path.join(__dirname, '..')
const sourcePath = path.join(root, 'miniprogram/pages/home/home.ts')
const source = fs.readFileSync(sourcePath, 'utf8')
const output = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true
  }
}).outputText

let session
let pageDefinition
let restoreCalls = 0
let savedMode = ''
let navigatedUrl = ''

const sandbox = {
  console,
  Promise,
  Page(definition) {
    pageDefinition = definition
  },
  wx: {
    switchTab(options) {
      navigatedUrl = options.url
    },
    reLaunch(options) {
      navigatedUrl = options.url
    },
    showToast() {},
    showLoading() {},
    hideLoading() {},
    showModal() {},
    navigateTo() {}
  },
  require(requestPath) {
    if (requestPath === '../../utils/recruiter-api') {
      return { fetchRecruiterCompanies: async () => [] }
    }
    if (requestPath === '../../utils/request') {
      return { isUnauthorizedError: () => false }
    }
    if (requestPath === '../../utils/wechat-auth') {
      return {
        loginWithWechatPhone: async () => undefined,
        restoreWechatSession: async () => {
          restoreCalls += 1
          return { loggedIn: false }
        }
      }
    }
    if (requestPath === '../../utils/user-session') {
      return {
        clearAccountSession() {},
        getEntrySession: () => session,
        isWechatAutoRestoreSuppressed: () => false,
        isAccountLoggedIn: (value) => value.authStage === 'account',
        saveEntryMode: (mode) => {
          savedMode = mode
        }
      }
    }
    throw new Error(`Unexpected import: ${requestPath}`)
  },
  exports: {},
  module: { exports: {} }
}

vm.runInNewContext(output, sandbox, { filename: sourcePath })

runStoredSessionCase('candidate', 'CANDIDATE')
runStoredSessionCase('recruiter', 'COMPANY_OWNER')

function runStoredSessionCase(expectedMode, role) {
  session = {
    entryMode: expectedMode,
    authStage: 'account',
    role,
    token: `${expectedMode}-token`,
    lastSelectedAt: 1
  }
  restoreCalls = 0
  savedMode = ''
  navigatedUrl = ''

  const page = {
    ...pageDefinition,
    data: { ...pageDefinition.data, autoRestoreChecked: false },
    setData(values) {
      Object.assign(this.data, values)
    }
  }

  page.tryAutoRestoreWechatSession()

  assertEqual(restoreCalls, 0)
  assertEqual(savedMode, expectedMode)
  assertEqual(navigatedUrl, '/pages/jobs/jobs')
}

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
  }
}
