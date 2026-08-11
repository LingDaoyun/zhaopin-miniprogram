export const JOB_DETAILS_MAX_LENGTH = 800

export interface LegacyJobDetails {
  description?: string
  skills?: string
  requirement?: string
}

const sectionHeadings = {
  description: /工作内容[：:]/,
  skills: /需要会什么[：:]/,
  requirement: /其他要求[：:]/
}

export function mergeLegacyJobDetails(input: LegacyJobDetails): string {
  const description = String(input.description || '').trim()
  const skills = String(input.skills || '').trim()
  const requirement = String(input.requirement || '').trim()
  const blocks: string[] = []

  if (description) {
    blocks.push(sectionHeadings.description.test(description) ? description : `工作内容：\n${description}`)
  }
  if (skills && !sectionHeadings.skills.test(description)) {
    blocks.push(`需要会什么：\n${skills}`)
  }
  if (requirement && !sectionHeadings.requirement.test(description)) {
    blocks.push(`其他要求：\n${requirement}`)
  }

  return blocks.join('\n\n')
}

export function validateJobDetails(value: string): string {
  const length = String(value || '').trim().length
  if (!length) return '请填写岗位详情'
  if (length > JOB_DETAILS_MAX_LENGTH) return '岗位详情最多填写800字'
  return ''
}

export function buildUnifiedRequirement(): { skills: string; description: string } {
  return { skills: '', description: '' }
}
