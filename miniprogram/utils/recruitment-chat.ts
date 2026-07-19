export interface ConversationNavigationData {
  id: string
  displayName?: string
  jobTitle?: string
  companyName?: string
}

export interface ConversationNavigationFallback {
  displayName?: string
  jobTitle?: string
  companyName?: string
}

export interface JobConversationStartPayload {
  jobId: string
  initialMessage: string
}

export function buildJobGreeting(jobTitle?: string): string {
  const title = jobTitle?.trim() || '这个岗位'
  return `您好，我对“${title}”很感兴趣，请问还在招聘吗？`
}

export function buildJobConversationStartPayload(
  jobId: string | number,
  jobTitle?: string
): JobConversationStartPayload {
  return {
    jobId: String(jobId),
    initialMessage: buildJobGreeting(jobTitle)
  }
}

export function buildChatDetailUrl(
  conversation: ConversationNavigationData,
  fallback: ConversationNavigationFallback = {}
): string {
  const params = [
    `id=${encodeURIComponent(conversation.id)}`,
    `name=${encodeURIComponent(conversation.displayName || fallback.displayName || '招聘方')}`,
    `job=${encodeURIComponent(conversation.jobTitle || fallback.jobTitle || '')}`,
    `company=${encodeURIComponent(conversation.companyName || fallback.companyName || '')}`
  ]
  return `/pages/chat-detail/chat-detail?${params.join('&')}`
}
