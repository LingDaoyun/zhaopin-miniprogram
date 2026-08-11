export interface FeedbackRecord {
  id: string
  scene?: string
  contact?: string
  content: string
  status?: string
  remark?: string
  createdAt?: string
  updatedAt?: string
}

export interface FeedbackResultItem extends FeedbackRecord {
  statusText: string
  resultText: string
}

const STATUS_TEXT: Record<string, string> = {
  PENDING: '待处理',
  PROCESSING: '处理中',
  DONE: '已处理',
  RESOLVED: '已处理',
  REJECTED: '已关闭'
}

export function resolveFeedbackStatusText(status?: string): string {
  return STATUS_TEXT[normalizeStatus(status)] || STATUS_TEXT.PENDING
}

export function buildFeedbackResultItems(records: FeedbackRecord[]): FeedbackResultItem[] {
  return records.map(record => {
    const remark = (record.remark || '').trim()
    return {
      ...record,
      statusText: resolveFeedbackStatusText(record.status),
      resultText: remark || '等待客服处理'
    }
  })
}

export function buildFeedbackSceneQuery(scene?: string): string {
  const trimmedScene = (scene || '').trim()
  return trimmedScene ? `?scene=${encodeURIComponent(trimmedScene)}` : ''
}

function normalizeStatus(status?: string): string {
  return (status || 'PENDING').trim().toUpperCase()
}
