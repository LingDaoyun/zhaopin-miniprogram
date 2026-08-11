const fs = require('node:fs')
const path = require('node:path')

const recruiterPages = [
  'job-publish',
  'company-select',
  'company-register',
  'company-membership',
  'job-manage',
  'job-viewers',
  'recruitment-stats',
  'recruiter-members'
]

const theme = fs.readFileSync(
  path.join(__dirname, '../miniprogram/styles/recruiter-theme.less'),
  'utf8'
)
if (!theme.includes('@recruiter-page-bg: #eff7ff;')) {
  throw new Error('recruiter theme must use the homepage light blue background')
}
if (!theme.includes('@recruiter-primary: #1994ff;')) {
  throw new Error('recruiter theme must use the homepage blue primary')
}

for (const page of recruiterPages) {
  const source = fs.readFileSync(
    path.join(__dirname, `../miniprogram/pages/${page}/${page}.less`),
    'utf8'
  )
  if (!source.includes('@import "../../styles/recruiter-theme.less";')) {
    throw new Error(`${page} must import recruiter theme`)
  }
  if (/#FFF7E8|#18b97f|#16c784|#0b8f65|radial-gradient|linear-gradient\(135deg/i.test(source)) {
    throw new Error(`${page} still contains legacy theme styles`)
  }
}
