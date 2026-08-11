/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const detailTs = readSource('../miniprogram/pages/application-detail/application-detail.ts')

assertIncludes(detailTs, "import { resolveFileUrl } from '../../utils/request'")
assertIncludes(detailTs, "import { getAuthToken } from '../../utils/user-session'")
assertIncludes(detailTs, 'url: resolveFileUrl(url)')
assertIncludes(detailTs, 'const token = getAuthToken()')
assertIncludes(detailTs, 'Authorization: `Bearer ${token}`')
assertIncludes(detailTs, 'header: buildDownloadHeaders()')

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(__dirname, relativePath), 'utf8')
}

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
