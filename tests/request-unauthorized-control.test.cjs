const fs = require('fs')
const path = require('path')

const requestTs = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/request.ts'), 'utf8')
const recruiterApiTs = fs.readFileSync(path.join(__dirname, '../miniprogram/utils/recruiter-api.ts'), 'utf8')

assertIncludes(requestTs, 'handleUnauthorized?: boolean')
assertIncludes(requestTs, 'options.handleUnauthorized !== false')
assertIncludes(recruiterApiTs, 'interface RecruiterRequestOptions')
assertIncludes(recruiterApiTs, 'handleUnauthorized?: boolean')
assertIncludes(recruiterApiTs, 'handleUnauthorized: options.handleUnauthorized')

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
