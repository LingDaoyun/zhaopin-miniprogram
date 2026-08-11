const fs = require('fs')
const path = require('path')
const vm = require('vm')
const ts = require('../../zhaopin-front/node_modules/typescript')

const root = path.join(__dirname, '..')
const jobsLess = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.less'), 'utf8')
const jobsWxml = fs.readFileSync(path.join(root, 'miniprogram/pages/jobs/jobs.wxml'), 'utf8')
const jobsApiSource = fs.readFileSync(path.join(root, 'miniprogram/utils/jobs-api.ts'), 'utf8')
const jobsApi = loadJobsApi()

const vipJobs = jobsApi.selectVipTopJobViews([
  {
    id: '1',
    title: '收银员',
    companyName: '会员便利店',
    salaryMin: 5000,
    salaryMax: 8000
  },
  {
    id: '2',
    title: '后厨',
    companyName: '过期置顶店',
    vipTopUntil: '2026-07-18T10:00:00'
  },
  {
    id: '3',
    title: '店员',
    companyName: '有效置顶店',
    vipTopUntil: '2026-07-20T10:00:00'
  }
], new Date('2026-07-19T10:00:00'))

assertEqual(vipJobs.length, 1)
assertEqual(vipJobs[0].id, '3')

const normalJobs = jobsApi.excludeVipJobViews([
  { id: '1', title: '收银员' },
  { id: '4', title: '服务员' }
], vipJobs)

assertEqual(normalJobs.length, 2)
assertEqual(normalJobs[0].id, '1')
assertEqual(normalJobs[1].id, '4')

const serverVipJobs = jobsApi.mapVipTopJobViews([
  {
    id: '5',
    title: '货车司机',
    companyName: '会员运输公司',
    vipTopUntil: '2026-08-09T18:13:46'
  },
  {
    id: '6',
    title: '物业经理',
    companyName: '金博大'
  },
  {
    id: '7',
    title: '送货司机',
    companyName: '运输公司',
    vipTopUntil: '2026-08-12T18:13:46'
  }
], new Date('2026-08-11T10:00:00'))
assertEqual(serverVipJobs.length, 1)
assertEqual(serverVipJobs[0].id, '7')

const companyVipJobs = jobsApi.mapVipTopJobViews([
  { id: '11', companyId: 'company-a', title: 'A新岗位', vipTopUntil: '2026-08-12T12:00:00' },
  { id: '12', companyId: 'company-a', title: 'A旧岗位', vipTopUntil: '2026-08-12T11:00:00' },
  { id: '13', companyId: 'company-b', title: 'B岗位', vipTopUntil: '2026-08-12T10:00:00' },
  { id: '14', companyId: 'company-c', title: 'C岗位', vipTopUntil: '2026-08-12T09:00:00' },
  { id: '15', companyId: 'company-d', title: 'D岗位', vipTopUntil: '2026-08-12T08:00:00' }
], new Date('2026-08-11T10:00:00'))
assertEqual(companyVipJobs.length, 3)
assertEqual(companyVipJobs[0].id, '11')
assertEqual(companyVipJobs[1].id, '13')
assertEqual(companyVipJobs[2].id, '14')

const ordinaryAfterVipSelection = jobsApi.excludeVipJobViews([
  { id: '11' },
  { id: '12' },
  { id: '13' },
  { id: '14' },
  { id: '15' }
], companyVipJobs)
assertEqual(ordinaryAfterVipSelection.length, 2)
assertEqual(ordinaryAfterVipSelection[0].id, '12')
assertEqual(ordinaryAfterVipSelection[1].id, '15')

const recommendedJobs = jobsApi.rankJobsByRecommendation([
  { id: '6', title: '文员', description: ['熟悉办公软件'] },
  { id: '7', title: '货车司机', description: ['负责短途运输'] },
  { id: '8', title: '销售', description: ['有司机经验优先'] }
], '司机/配送')
assertEqual(recommendedJobs[0].id, '7')
assertEqual(recommendedJobs[1].id, '8')
assertEqual(recommendedJobs[2].id, '6')

const chips = jobsApi.buildSelectedFilterChips(
  { salary: 3, jobType: 2, featureTag: 0 },
  {
    salary: ['不限', '3K以下', '3-5K', '5-10K'],
    jobType: ['不限', '全职', '兼职'],
    featureTag: ['不限', '包吃']
  },
  {
    salary: '薪资',
    jobType: '班次',
    featureTag: '岗位特色'
  }
)

assertEqual(chips.length, 2)
assertEqual(chips[0].text, '薪资：5-10K')
assertEqual(chips[1].text, '班次：兼职')

assertIncludes(jobsWxml, 'class="job-card-foot"')
assertIncludes(jobsWxml, 'class="job-location"')
assertIncludes(jobsWxml, 'class="vip-location"')
assertIncludes(jobsLess, '.expectation-strip')
assertIncludes(jobsLess, '.rank-tabs')
assertIncludes(jobsLess, '.vip-job')
assertIncludes(jobsLess, 'border: 2rpx solid #9ed8f7;')
assertIncludes(jobsApiSource, "sort?: 'COMPREHENSIVE' | 'LATEST'")

function loadJobsApi() {
  const source = fs.readFileSync(path.join(root, 'miniprogram/utils/jobs-api.ts'), 'utf8')
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true
    }
  }).outputText

  const module = { exports: {} }
  const sandbox = {
    module,
    exports: module.exports,
    require: requestPath => {
      if (requestPath === './request') {
        return {
          request: () => {
            throw new Error('request should not be called by mapping tests')
          }
        }
      }
      return require(requestPath)
    }
  }
  vm.runInNewContext(js, sandbox, { filename: path.join(root, 'miniprogram/utils/jobs-api.ts') })
  return module.exports
}

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
  }
}

function assertIncludes(actual, expected) {
  if (!actual.includes(expected)) {
    throw new Error(`Expected content to include "${expected}"`)
  }
}
