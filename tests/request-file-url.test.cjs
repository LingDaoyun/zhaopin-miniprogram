const fs = require('fs')
const path = require('path')
const vm = require('vm')
const ts = require('../../zhaopin-front/node_modules/typescript')

const source = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/request.ts'), 'utf8')
const js = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true
  }
}).outputText

const loadedModule = { exports: {} }
const sandbox = {
  module: loadedModule,
  exports: loadedModule.exports,
  wx: {
    getStorageSync() {
      return ''
    },
    removeStorageSync() {}
  },
  require(requestPath) {
    if (requestPath === './user-session') {
      return {
        getAuthToken: () => 'jwt-token/with-specials',
        handleSessionExpired() {}
      }
    }
    throw new Error(`Unexpected dependency: ${requestPath}`)
  }
}

vm.runInNewContext(js, sandbox, { filename: 'request.ts' })
const { resolveFileUrl } = loadedModule.exports

assertEqual(
  resolveFileUrl('/file/avatar/2026/08/10/avatar.jpg'),
  'https://shequtong.icitychina.net/zhaopin/file/avatar/2026/08/10/avatar.jpg?token=jwt-token%2Fwith-specials'
)
assertEqual(
  resolveFileUrl('https://avatar.example.com/user.jpg'),
  'https://avatar.example.com/user.jpg'
)

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
  }
}
