# Mini-program Instant Job Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every job-card “立即沟通” action create or reuse the real backend conversation, send one automatic greeting on first contact, and open the chat page.

**Architecture:** Keep `/miniprogram/conversations/start` as the single backend entry point and reuse its existing `job_id + candidate_user_id` conversation identity. Add a small pure utility for greeting copy and encoded chat navigation, then use it from both the jobs list and job detail pages. Use the existing synchronous submit guard so rapid taps cannot issue concurrent start requests.

**Tech Stack:** WeChat Mini Program, TypeScript 4.9, WXML, Spring Boot 3.2, Docker Compose

## Global Constraints

- Default greeting is exactly `您好，我对“{岗位名称}”很感兴趣，请问还在招聘吗？`.
- Existing conversations are reused and must not receive another automatic greeting.
- All mini-program backend paths remain under `/miniprogram/**`.
- Business IDs remain strings in TypeScript and are never converted with `Number(...)`.
- Existing uncommitted and untracked workspace changes must not be reverted or staged as part of this feature.
- Backend services run only through the root Docker Compose stack.

---

### Task 1: Recruitment Chat Utility

**Files:**
- Create: `miniprogram/utils/recruitment-chat.ts`
- Create: `tests/recruitment-chat.test.ts`

**Interfaces:**
- Consumes: string-safe job IDs and conversation response fields `id`, `displayName`, `jobTitle`, and `companyName`.
- Produces: `buildJobGreeting(jobTitle?: string): string`, `buildJobConversationStartPayload(jobId, jobTitle)`, and `buildChatDetailUrl(conversation, fallback?): string`.

- [ ] **Step 1: Write the failing test**

```ts
import {
  buildChatDetailUrl,
  buildJobConversationStartPayload,
  buildJobGreeting
} from '../miniprogram/utils/recruitment-chat'

assertEqual(buildJobGreeting('收银员'), '您好，我对“收银员”很感兴趣，请问还在招聘吗？')
assertEqual(buildJobGreeting('  '), '您好，我对“这个岗位”很感兴趣，请问还在招聘吗？')
assertEqual(
  JSON.stringify(buildJobConversationStartPayload('2068614079119626243', '  收银员  ')),
  JSON.stringify({
    jobId: '2068614079119626243',
    initialMessage: '您好，我对“收银员”很感兴趣，请问还在招聘吗？'
  })
)
assertEqual(
  buildChatDetailUrl({
    id: '2068614079119626243',
    displayName: '张店长',
    jobTitle: '店员/收银',
    companyName: '好工作 & 便利店'
  }),
  '/pages/chat-detail/chat-detail?id=2068614079119626243&name=%E5%BC%A0%E5%BA%97%E9%95%BF&job=%E5%BA%97%E5%91%98%2F%E6%94%B6%E9%93%B6&company=%E5%A5%BD%E5%B7%A5%E4%BD%9C%20%26%20%E4%BE%BF%E5%88%A9%E5%BA%97'
)
assertEqual(
  buildChatDetailUrl(
    { id: '9001' },
    { displayName: '招聘方', jobTitle: '服务员', companyName: '本地餐厅' }
  ),
  '/pages/chat-detail/chat-detail?id=9001&name=%E6%8B%9B%E8%81%98%E6%96%B9&job=%E6%9C%8D%E5%8A%A1%E5%91%98&company=%E6%9C%AC%E5%9C%B0%E9%A4%90%E5%8E%85'
)

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) throw new Error(`Expected ${String(expected)}, got ${String(actual)}`)
}
```

- [ ] **Step 2: Run the test and verify RED**

Run:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
```

Expected: FAIL with `Cannot find module '../miniprogram/utils/recruitment-chat'`.

- [ ] **Step 3: Add the minimal utility**

```ts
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
```

- [ ] **Step 4: Run the test and verify GREEN**

Run:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
```

Expected: exit code `0` with no output.

- [ ] **Step 5: Check the new files without staging unrelated work**

Run:

```bash
git diff --check -- miniprogram/utils/recruitment-chat.ts tests/recruitment-chat.test.ts
```

Expected: exit code `0`.

---

### Task 2: Connect the Jobs-page Button

**Files:**
- Modify: `miniprogram/pages/jobs/jobs.ts:1-20,41-74,287-298`
- Modify: `miniprogram/pages/jobs/jobs.wxml:150-164`
- Reuse: `miniprogram/utils/recruitment-api.ts`
- Reuse: `miniprogram/utils/submit-guard.ts`

**Interfaces:**
- Consumes: `startConversation(payload)`, `createSubmitGuard()`, `buildJobConversationStartPayload()`, and `buildChatDetailUrl()`.
- Produces: a real `onChatTap(e)` action and `chatJobId` loading state.

- [ ] **Step 1: Run the tested chat contract as the page-wiring baseline**

Run:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
```

Expected: exit code `0`; payload and navigation behavior are already covered by Task 1's red-green cycle.

- [ ] **Step 2: Wire the jobs page to the existing API**

Add imports for `startConversation`, `buildChatDetailUrl`, `buildJobConversationStartPayload`, and `createSubmitGuard`. Create one module-level guard:

```ts
const chatStartGuard = createSubmitGuard()
```

Add `chatJobId: ''` to page data and replace the fake handler with:

```ts
async onChatTap(e: any) {
  if (!this.data.isLoggedIn) {
    showLoginRequired()
    return
  }
  const jobId = String(e.currentTarget.dataset.id || '')
  const jobTitle = String(e.currentTarget.dataset.title || '').trim()
  if (!jobId || chatStartGuard.isRunning()) return

  await chatStartGuard.run(async () => {
    this.setData({ chatJobId: jobId })
    try {
      const conversation = await startConversation(
        buildJobConversationStartPayload(jobId, jobTitle)
      )
      wx.navigateTo({ url: buildChatDetailUrl(conversation) })
    } catch (error: any) {
      wx.showToast({ title: error?.message || '沟通发起失败', icon: 'none' })
    } finally {
      this.setData({ chatJobId: '' })
    }
  })
}
```

Pass the job data and show a stable loading label in WXML:

```xml
<view
  class="chat-btn {{isLoggedIn ? '' : 'chat-btn-locked'}}"
  data-id="{{item.id}}"
  data-title="{{item.title}}"
  catchtap="onChatTap"
>
  <text class="chat-btn-text">
    {{chatJobId === item.id ? '进入中' : (isLoggedIn ? '立即沟通' : '先登录')}}
  </text>
</view>
```

- [ ] **Step 3: Run focused tests and TypeScript compilation**

Run:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
npx -y -p typescript@4.9.5 tsc -p tsconfig.json --noEmit --skipLibCheck
```

Expected: both commands exit `0`.

- [ ] **Step 4: Inspect only the feature files**

Run:

```bash
git diff --check -- miniprogram/pages/jobs/jobs.ts miniprogram/pages/jobs/jobs.wxml miniprogram/utils/recruitment-chat.ts tests/recruitment-chat.test.ts
```

Expected: exit code `0`; do not stage the pre-existing untracked jobs page.

---

### Task 3: Unify Job-detail Behavior

**Files:**
- Modify: `miniprogram/pages/job-detail/job-detail.ts:1-12,78-99,156-168`
- Reuse: `miniprogram/utils/recruitment-chat.ts`
- Reuse: `miniprogram/utils/submit-guard.ts`

**Interfaces:**
- Consumes: the same tested payload builder, URL builder, conversation API, and synchronous guard as the jobs page.
- Produces: identical automatic greeting and rapid-tap behavior from job detail.

- [ ] **Step 1: Run the chat contract before refactoring**

Run:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
```

Expected: exit code `0` and title whitespace normalization remains covered.

- [ ] **Step 2: Replace detail-page duplicate logic**

Add the same helper and submit-guard imports, define a module-level `chatStartGuard`, and replace `onChat()` with:

```ts
async onChat() {
  if (!this.data.isLoggedIn) {
    showLoginRequired()
    return
  }
  const job = this.data.job
  if (!job || chatStartGuard.isRunning()) return

  await chatStartGuard.run(async () => {
    this.setData({ chatLoading: true })
    try {
      const conversation = await startConversation(
        buildJobConversationStartPayload(this.data.jobId, job.title)
      )
      this.navigateToConversation(conversation)
    } catch (error: any) {
      wx.showToast({ title: error?.message || '沟通发起失败', icon: 'none' })
    } finally {
      this.setData({ chatLoading: false })
    }
  })
}
```

Keep `navigateToConversation()` for the post-application flow, but replace its body with the shared URL builder:

```ts
navigateToConversation(conversation: MiniprogramConversation) {
  const job = this.data.job
  wx.navigateTo({
    url: buildChatDetailUrl(conversation, {
      displayName: job?.recruiter?.name,
      jobTitle: job?.title,
      companyName: job?.company
    })
  })
}
```

- [ ] **Step 3: Run all mini-program utility tests and compile**

Run:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/feedback-utils.test.ts
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/jobs-api.test.ts
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/membership-utils.test.ts
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
npx -y -p typescript@4.9.5 tsc -p tsconfig.json --noEmit --skipLibCheck
```

Expected: every test and TypeScript compilation exits `0`.

- [ ] **Step 4: Verify the complete scoped diff**

Run:

```bash
git diff --check
```

Expected: exit code `0` with no whitespace errors.

---

### Task 4: Runtime and Gateway Verification

**Files:**
- No production file changes expected.
- Verify: root `docker-compose.yml`, resume-service runtime, and mini-program API routes.

**Interfaces:**
- Consumes: `POST /zhaopin/miniprogram/conversations/start` and `GET /zhaopin/miniprogram/conversations/{id}/messages`.
- Produces: evidence that the first start stores one message and the second start reuses the conversation without another message.

- [ ] **Step 1: Verify Docker services are healthy**

Run from `/Users/mac/IdeaProjects/zhaopin`:

```bash
docker compose ps
```

Expected: gateway, auth, job, resume, user, MySQL, Redis, Nacos, MinIO, and admin frontend are running.

- [ ] **Step 2: Run backend regression tests**

Run from `/Users/mac/IdeaProjects/zhaopin/zhaopin-backend`:

```bash
mvn -pl zhaopin-resume -am test
```

Expected: Maven `BUILD SUCCESS` with zero failed tests.

- [ ] **Step 3: Exercise the start endpoint twice through the gateway**

Query a candidate and published-job pair that does not yet have a conversation:

```bash
ZHAOPIN_CHAT_ROW="$(docker compose exec -T gw-lsh-zhaopin-mysql sh -lc 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -Nse "SELECT CONCAT(CAST(u.id AS CHAR), CHAR(9), u.username, CHAR(9), CAST(j.id AS CHAR), CHAR(9), j.title) FROM zhaopin_user.user u JOIN zhaopin_job.job j ON j.status = '\''PUBLISHED'\'' LEFT JOIN zhaopin_resume.recruitment_conversation c ON c.candidate_user_id = u.id AND c.job_id = j.id WHERE u.user_type = '\''CANDIDATE'\'' AND c.id IS NULL ORDER BY u.created_at, j.created_at LIMIT 1"')"
IFS=$'\t' read -r ZHAOPIN_CANDIDATE_ID ZHAOPIN_CANDIDATE_USERNAME ZHAOPIN_JOB_ID ZHAOPIN_JOB_TITLE <<< "$ZHAOPIN_CHAT_ROW"
export ZHAOPIN_CANDIDATE_ID ZHAOPIN_CANDIDATE_USERNAME ZHAOPIN_JOB_ID ZHAOPIN_JOB_TITLE
```

Generate a short-lived candidate JWT without printing the configured secret:

```bash
ZHAOPIN_TOKEN="$(node <<'NODE'
const crypto = require('crypto')
const fs = require('fs')
const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter(line => line && !line.startsWith('#'))
    .map(line => {
      const index = line.indexOf('=')
      return [line.slice(0, index), line.slice(index + 1)]
    })
)
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const header = encode({ alg: 'HS256', typ: 'JWT' })
const payload = encode({
  sub: process.env.ZHAOPIN_CANDIDATE_USERNAME,
  userId: process.env.ZHAOPIN_CANDIDATE_ID,
  username: process.env.ZHAOPIN_CANDIDATE_USERNAME,
  userType: 'CANDIDATE',
  roles: ['ROLE_CANDIDATE'],
  iat: now,
  exp: now + 3600
})
const unsigned = `${header}.${payload}`
const signature = crypto.createHmac('sha256', env.JWT_SECRET).update(unsigned).digest('base64url')
process.stdout.write(`${unsigned}.${signature}`)
NODE
)"
export ZHAOPIN_TOKEN
```

Build the payload with string IDs and call the gateway twice:

```bash
ZHAOPIN_CHAT_BODY="$(node -e 'process.stdout.write(JSON.stringify({jobId: process.env.ZHAOPIN_JOB_ID, candidateName: "联调求职者", initialMessage: `您好，我对“${process.env.ZHAOPIN_JOB_TITLE}”很感兴趣，请问还在招聘吗？`}))')"
ZHAOPIN_CHAT_FIRST="$(curl -sS -H "Authorization: Bearer $ZHAOPIN_TOKEN" -H 'Content-Type: application/json' --data-binary "$ZHAOPIN_CHAT_BODY" http://localhost:28080/zhaopin/miniprogram/conversations/start)"
ZHAOPIN_CHAT_SECOND="$(curl -sS -H "Authorization: Bearer $ZHAOPIN_TOKEN" -H 'Content-Type: application/json' --data-binary "$ZHAOPIN_CHAT_BODY" http://localhost:28080/zhaopin/miniprogram/conversations/start)"
export ZHAOPIN_CHAT_FIRST ZHAOPIN_CHAT_SECOND
node -e 'const first=JSON.parse(process.env.ZHAOPIN_CHAT_FIRST); const second=JSON.parse(process.env.ZHAOPIN_CHAT_SECOND); if (!first.data?.id || first.data.id !== second.data?.id) throw new Error("conversation was not reused"); process.stdout.write(first.data.id)'
```

Expected: both responses have the same string conversation `id`.

- [ ] **Step 4: Read the conversation messages**

Read and verify the conversation messages:

```bash
ZHAOPIN_CONVERSATION_ID="$(node -e 'const body=JSON.parse(process.env.ZHAOPIN_CHAT_FIRST); process.stdout.write(body.data.id)')"
ZHAOPIN_MESSAGES="$(curl -sS -H "Authorization: Bearer $ZHAOPIN_TOKEN" "http://localhost:28080/zhaopin/miniprogram/conversations/$ZHAOPIN_CONVERSATION_ID/messages")"
export ZHAOPIN_MESSAGES
node -e 'const body=JSON.parse(process.env.ZHAOPIN_MESSAGES); const greeting=`您好，我对“${process.env.ZHAOPIN_JOB_TITLE}”很感兴趣，请问还在招聘吗？`; const matches=(body.data || []).filter(item => item.content === greeting); if (matches.length !== 1 || !matches[0].mine) throw new Error(`expected one candidate greeting, got ${matches.length}`)'
```

Expected: the automatic greeting appears once, `mine` is `true`, and no duplicate message is created by the second start request.

- [ ] **Step 5: Final source verification**

Run immediately before reporting completion:

```bash
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/feedback-utils.test.ts
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/jobs-api.test.ts
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/membership-utils.test.ts
npx -y -p typescript@4.9.5 -p ts-node@10.9.2 ts-node --compiler-options '{"module":"CommonJS"}' tests/recruitment-chat.test.ts
npx -y -p typescript@4.9.5 tsc -p tsconfig.json --noEmit --skipLibCheck
```

Then run from `/Users/mac/IdeaProjects/zhaopin/zhaopin-backend`:

```bash
mvn -pl zhaopin-resume -am test
git diff --check
```

Finally run from `/Users/mac/IdeaProjects/zhaopin/miniprogram`:

```bash
git diff --check
```
