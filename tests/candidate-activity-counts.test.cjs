const {
  buildCandidateActivityCounts
} = require('../miniprogram/utils/candidate-activity.ts')

const counts = buildCandidateActivityCounts({
  contacts: [
    { id: 'c1', jobId: '101', contactedAt: '2026-08-09T10:00:00' },
    { id: 'c2', jobId: '101', contactedAt: '2026-08-10T10:00:00' },
    { id: 'c3', jobId: '102', contactedAt: '2026-08-08T10:00:00' }
  ],
  applications: [
    { id: 'a1', jobId: '201', status: 'SUBMITTED', updatedAt: '2026-08-09T10:00:00' },
    { id: 'a2', jobId: '201', status: 'INTERVIEW', updatedAt: '2026-08-10T10:00:00' },
    { id: 'a3', jobId: '202', status: 'INTERVIEW', updatedAt: '2026-08-08T10:00:00' },
    { id: 'a4', jobId: '203', status: 'REJECTED', updatedAt: '2026-08-07T10:00:00' }
  ],
  favorites: [
    { id: '301', favoritedAt: '2026-08-09T10:00:00' },
    { id: '301', favoritedAt: '2026-08-10T10:00:00' },
    { id: '302', favoritedAt: '2026-08-08T10:00:00' }
  ]
})

assertEqual(counts.contacts, 2)
assertEqual(counts.applications, 3)
assertEqual(counts.interviews, 2)
assertEqual(counts.favorites, 2)

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
  }
}
