export interface CandidateJobActivity {
  id?: string
  jobId?: string
  updatedAt?: string
  createdAt?: string
  contactedAt?: string
  viewedAt?: string
  favoritedAt?: string
}

export interface CandidateApplicationActivity extends CandidateJobActivity {
  status?: string
}

export interface CandidateActivityCounts {
  contacts: number
  applications: number
  interviews: number
  favorites: number
}

export interface CandidateActivityGroups {
  contacts: CandidateJobActivity[]
  applications: CandidateApplicationActivity[]
  favorites: CandidateJobActivity[]
}

export function dedupeLatestByJobId<T extends CandidateJobActivity>(items: T[]): T[] {
  const latestByJob = new Map<string, T>()
  items.forEach((item) => {
    const jobId = String(item.jobId || item.id || '')
    if (!jobId) return
    const existing = latestByJob.get(jobId)
    if (!existing || getActivityTime(item) > getActivityTime(existing)) {
      latestByJob.set(jobId, item)
    }
  })
  return Array.from(latestByJob.values()).sort((left, right) => getActivityTime(right) - getActivityTime(left))
}

export function buildCandidateActivityCounts(groups: CandidateActivityGroups): CandidateActivityCounts {
  const applications = dedupeLatestByJobId(groups.applications)
  return {
    contacts: dedupeLatestByJobId(groups.contacts).length,
    applications: applications.length,
    interviews: applications.filter((item) => item.status === 'INTERVIEW').length,
    favorites: dedupeLatestByJobId(groups.favorites).length
  }
}

function getActivityTime(item: CandidateJobActivity): number {
  const value = item.updatedAt || item.contactedAt || item.viewedAt || item.favoritedAt || item.createdAt || ''
  const timestamp = new Date(value).getTime()
  if (!Number.isNaN(timestamp)) return timestamp
  const compatibleTimestamp = new Date(value.replace(/-/g, '/').replace('T', ' ')).getTime()
  return Number.isNaN(compatibleTimestamp) ? 0 : compatibleTimestamp
}
