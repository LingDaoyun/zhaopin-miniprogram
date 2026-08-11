const test = require('node:test')
const assert = require('node:assert/strict')

test('merges legacy job details without losing sections', async () => {
  const { mergeLegacyJobDetails } = await import('../miniprogram/utils/job-details.ts')

  assert.equal(
    mergeLegacyJobDetails({
      description: '装配零件',
      skills: '会用扳手',
      requirement: '能上白班'
    }),
    '工作内容：\n装配零件\n\n需要会什么：\n会用扳手\n\n其他要求：\n能上白班'
  )
  assert.equal(
    mergeLegacyJobDetails({
      description: '工作内容：\n装配零件',
      skills: '会用扳手',
      requirement: '能上白班'
    }),
    '工作内容：\n装配零件\n\n需要会什么：\n会用扳手\n\n其他要求：\n能上白班'
  )
})

test('validates the unified job details length', async () => {
  const { validateJobDetails } = await import('../miniprogram/utils/job-details.ts')

  assert.equal(validateJobDetails(''), '请填写岗位详情')
  assert.equal(validateJobDetails('岗'.repeat(801)), '岗位详情最多填写800字')
  assert.equal(validateJobDetails('岗'.repeat(800)), '')
})

test('clears legacy requirement values in the save payload', async () => {
  const { buildUnifiedRequirement } = await import('../miniprogram/utils/job-details.ts')

  assert.deepEqual(buildUnifiedRequirement(), { skills: '', description: '' })
})
