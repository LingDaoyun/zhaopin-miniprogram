# Recruiter Pages UI And Job Details Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Merge the three recruiter job-description inputs into one 800-character field and make all recruiter secondary pages use one flat visual system.

**Architecture:** Keep the backend contract and database unchanged. Add a pure TypeScript compatibility module that converts legacy description/skills/requirements into one editable value, then make `job-publish` use it as the single source of truth. Centralize recruiter colors and reusable Less mixins in one theme file while preserving page-specific business layouts.

**Tech Stack:** WeChat Miniprogram, TypeScript, WXML, Less, Node.js built-in test runner.

## Global Constraints

- Use Docker Compose for backend services; this plan does not require backend changes.
- The job details input has exactly one editor and a hard limit of 800 characters.
- Existing `description`, `requirement.skills`, and `requirement.description` content must survive the first edit.
- New and edited jobs store their unified content in `description` and clear both legacy requirement values.
- Recruiter pages use `#f4f8f6` background, `#18b97f` primary actions, `#ff6b1a` emphasis, and no radial or blue-green button gradients.
- Do not change recruiter permissions, company roles, membership limits, refresh rules, API paths, or candidate-home information architecture.

---

### Task 1: Unified Job Details Model

**Files:**
- Create: `miniprogram/utils/job-details.ts`
- Create: `tests/job-details.test.cjs`
- Modify: `miniprogram/pages/job-publish/job-publish.ts`
- Modify: `miniprogram/pages/job-publish/job-publish.wxml`

**Interfaces:**
- Produces: `mergeLegacyJobDetails(input: LegacyJobDetails): string`
- Produces: `validateJobDetails(value: string): string`
- Produces: `buildUnifiedRequirement(): { skills: string; description: string }`

- [ ] **Step 1: Write the failing compatibility test**

Create a Node test that imports `job-details.ts` with Node 24 type stripping, then verifies empty segments are omitted, existing headings are not duplicated, and an 801-character value is rejected:

```js
const test = require('node:test')
const assert = require('node:assert/strict')

test('merges legacy job details once and enforces 800 characters', async () => {
  const { mergeLegacyJobDetails, validateJobDetails } = await import('../miniprogram/utils/job-details.ts')
  assert.equal(mergeLegacyJobDetails({ description: '装配零件', skills: '会用扳手', requirement: '能上白班' }),
    '工作内容：\n装配零件\n\n需要会什么：\n会用扳手\n\n其他要求：\n能上白班')
  assert.equal(mergeLegacyJobDetails({ description: '工作内容：\n装配零件', skills: '', requirement: '' }),
    '工作内容：\n装配零件')
  assert.equal(validateJobDetails(''), '请填写岗位详情')
  assert.equal(validateJobDetails('岗'.repeat(801)), '岗位详情最多填写800字')
  assert.equal(validateJobDetails('岗'.repeat(800)), '')
})
```

- [ ] **Step 2: Run the test and verify RED**

Run: `node --experimental-strip-types --test tests/job-details.test.cjs`

Expected: FAIL because `miniprogram/utils/job-details.ts` does not exist.

- [ ] **Step 3: Implement the pure compatibility module**

Implement heading-aware merging and validation:

```ts
export const JOB_DETAILS_MAX_LENGTH = 800

export interface LegacyJobDetails {
  description?: string
  skills?: string
  requirement?: string
}

const sections = [
  { heading: '工作内容：', key: 'description' },
  { heading: '需要会什么：', key: 'skills' },
  { heading: '其他要求：', key: 'requirement' }
] as const

export function mergeLegacyJobDetails(input: LegacyJobDetails): string {
  const description = (input.description || '').trim()
  if (/工作内容[：:]|需要会什么[：:]|其他要求[：:]/.test(description)) return description
  return sections
    .map(({ heading, key }) => {
      const value = (input[key] || '').trim()
      return value ? `${heading}\n${value}` : ''
    })
    .filter(Boolean)
    .join('\n\n')
}

export function validateJobDetails(value: string): string {
  const length = value.trim().length
  if (!length) return '请填写岗位详情'
  if (length > JOB_DETAILS_MAX_LENGTH) return '岗位详情最多填写800字'
  return ''
}

export function buildUnifiedRequirement() {
  return { skills: '', description: '' }
}
```

- [ ] **Step 4: Run the test and verify GREEN**

Run: `node --experimental-strip-types --test tests/job-details.test.cjs`

Expected: one passing suite with no failures.

- [ ] **Step 5: Replace the three page fields with one field**

Change form state to `jobDetails`; load edit data through `mergeLegacyJobDetails`; validate with `validateJobDetails`; build payload as:

```ts
description: form.jobDetails.trim(),
requirement: buildUnifiedRequirement()
```

Use one WXML editor:

```xml
<view class="field details-field">
  <view class="field-heading">
    <text class="field-label">岗位详情</text>
    <text class="field-count {{form.jobDetails.length > 800 ? 'over-limit' : ''}}">{{form.jobDetails.length}}/800</text>
  </view>
  <textarea
    class="field-textarea details-textarea"
    maxlength="800"
    placeholder="工作内容：每天主要做什么\n\n需要会什么：技能、证件、班次要求\n\n其他要求：年龄、到岗时间等"
    value="{{form.jobDetails}}"
    data-field="jobDetails"
    bindinput="onInput"
  ></textarea>
</view>
```

- [ ] **Step 6: Run existing publish tests and commit**

Run:

```bash
node --experimental-strip-types --test tests/job-details.test.cjs
node --test tests/job-publish-salary-options.test.cjs
node --test tests/job-publish-success-return.test.cjs
```

Expected: all tests pass.

Commit:

```bash
git add miniprogram/utils/job-details.ts tests/job-details.test.cjs miniprogram/pages/job-publish/job-publish.ts miniprogram/pages/job-publish/job-publish.wxml
git commit -m "feat: unify recruiter job details input"
```

### Task 2: Shared Recruiter Theme And Publish Page

**Files:**
- Create: `miniprogram/styles/recruiter-theme.less`
- Create: `tests/recruiter-theme-contract.test.cjs`
- Modify: `miniprogram/pages/job-publish/job-publish.less`
- Modify: `miniprogram/pages/job-publish/job-publish.wxml`

**Interfaces:**
- Produces Less variables `@recruiter-page-bg`, `@recruiter-primary`, `@recruiter-accent`, `@recruiter-text`, `@recruiter-muted`, `@recruiter-line`.
- Produces mixins `.recruiter-page()`, `.recruiter-surface()`, `.recruiter-primary-button()`.

- [ ] **Step 1: Write the failing theme contract test**

The test initially checks `job-publish.less`, then later tasks extend the same array:

```js
const fs = require('node:fs')
const path = require('node:path')

const recruiterPages = ['job-publish']
for (const page of recruiterPages) {
  const source = fs.readFileSync(path.join(__dirname, `../miniprogram/pages/${page}/${page}.less`), 'utf8')
  if (!source.includes('@import "../../styles/recruiter-theme.less";')) throw new Error(`${page} must import recruiter theme`)
  if (/#FFF7E8|radial-gradient|linear-gradient\(135deg,\s*#16c784/i.test(source)) {
    throw new Error(`${page} still contains legacy theme styles`)
  }
}
```

- [ ] **Step 2: Run the contract test and verify RED**

Run: `node --test tests/recruiter-theme-contract.test.cjs`

Expected: FAIL listing pages that do not import the theme and contain legacy colors.

- [ ] **Step 3: Create the shared Less theme**

```less
@recruiter-page-bg: #f4f8f6;
@recruiter-primary: #18b97f;
@recruiter-primary-pressed: #109665;
@recruiter-accent: #ff6b1a;
@recruiter-text: #122033;
@recruiter-muted: #667085;
@recruiter-weak: #8a94a3;
@recruiter-line: rgba(15, 23, 42, 0.08);

.recruiter-page() {
  min-height: 100vh;
  padding: 24rpx 28rpx 148rpx;
  background: @recruiter-page-bg;
  box-sizing: border-box;
}

.recruiter-surface() {
  border: 1rpx solid @recruiter-line;
  border-radius: 16rpx;
  background: #fff;
  box-shadow: none;
}

.recruiter-primary-button() {
  height: 88rpx;
  border-radius: 16rpx;
  background: @recruiter-primary;
  color: #fff;
  font-weight: 900;
}
```

- [ ] **Step 4: Redesign the publish page**

Import the theme, replace the large hero with a compact title/company row, apply four full-width white sections, make controls at least `72rpx` high, give the details editor `300rpx` stable height, and use a pure-green fixed submit button. Remove the old override block instead of stacking another override.

- [ ] **Step 5: Run theme and job-details tests**

Run:

```bash
node --test tests/recruiter-theme-contract.test.cjs
node --experimental-strip-types --test tests/job-details.test.cjs
```

Expected: both tests pass.

- [ ] **Step 6: Commit**

```bash
git add miniprogram/styles/recruiter-theme.less tests/recruiter-theme-contract.test.cjs miniprogram/pages/job-publish/job-publish.less miniprogram/pages/job-publish/job-publish.wxml
git commit -m "style: refresh recruiter job publish page"
```

### Task 3: Company Flow Pages

**Files:**
- Modify: `miniprogram/pages/company-select/company-select.less`
- Modify: `miniprogram/pages/company-select/company-select.wxml`
- Modify: `miniprogram/pages/company-register/company-register.less`
- Modify: `miniprogram/pages/company-register/company-register.wxml`
- Modify: `miniprogram/pages/company-membership/company-membership.less`
- Modify: `miniprogram/pages/company-membership/company-membership.wxml`
- Modify: `tests/company-select-theme-unification.test.cjs`
- Modify: `tests/recruiter-secondary-pages-theme.test.cjs`
- Modify: `tests/recruiter-theme-contract.test.cjs`

**Interfaces:**
- Consumes the shared Less variables and mixins from Task 2.
- Preserves every existing WXML event binding and page data property.

- [ ] **Step 1: Import the recruiter theme in all three pages**

Add `@import "../../styles/recruiter-theme.less";` and apply `.recruiter-page()` to each page root.

- [ ] **Step 2: Normalize company selection**

Use a compact title row; render company name, identity, audit state, and membership state on aligned rows; use green for the selected company and orange for pending/rejected notices. Keep “进入公司”“查看会员/开通会员”“修改资料” actions and their current handlers.

- [ ] **Step 3: Normalize company registration**

Keep the existing three-step flow and upload behavior. Change only structure classes needed for a flat step indicator, aligned labels, white input surfaces, compact textareas, thumbnail upload grids, and a pure-green bottom action.

- [ ] **Step 4: Normalize company membership**

Use one status band, a flat entitlement list, and single-level plan choices. Preserve package selection, application submission, and return-refresh behavior.

- [ ] **Step 5: Update company theme contracts**

Replace assertions for `#aee5ff`, `#1994ff`, and `#b9dbf5` with assertions for the shared import, `#f4f8f6`, `#18b97f`, and `#ff6b1a`. Extend `recruiterPages` in `recruiter-theme-contract.test.cjs` to:

```js
const recruiterPages = [
  'job-publish',
  'company-select',
  'company-register',
  'company-membership'
]
```

- [ ] **Step 6: Run company-flow regression tests**

Run:

```bash
node --test tests/company-select-theme-unification.test.cjs
node --test tests/company-register-auth.test.cjs
node --test tests/company-register-contact-step-collapse.test.cjs
node --test tests/company-register-single-qualification-upload.test.cjs
node --experimental-strip-types tests/company-membership-return.test.ts
node --test tests/recruiter-theme-contract.test.cjs
```

Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add miniprogram/pages/company-select miniprogram/pages/company-register miniprogram/pages/company-membership tests/company-select-theme-unification.test.cjs tests/recruiter-secondary-pages-theme.test.cjs tests/recruiter-theme-contract.test.cjs
git commit -m "style: unify recruiter company pages"
```

### Task 4: Recruiter Workbench Pages

**Files:**
- Modify: `miniprogram/pages/job-manage/job-manage.less`
- Modify: `miniprogram/pages/job-manage/job-manage.wxml`
- Modify: `miniprogram/pages/job-viewers/job-viewers.less`
- Modify: `miniprogram/pages/job-viewers/job-viewers.wxml`
- Modify: `miniprogram/pages/recruitment-stats/recruitment-stats.less`
- Modify: `miniprogram/pages/recruitment-stats/recruitment-stats.wxml`
- Modify: `miniprogram/pages/recruiter-members/recruiter-members.less`
- Modify: `miniprogram/pages/recruiter-members/recruiter-members.wxml`
- Modify: `tests/recruiter-secondary-pages-theme.test.cjs`
- Modify: `tests/recruiter-theme-contract.test.cjs`

**Interfaces:**
- Consumes the shared theme from Task 2.
- Preserves filters, refresh quotas, edit/close/delete/appeal actions, viewer navigation, statistics navigation, and member creation.

- [ ] **Step 1: Migrate job management**

Replace the oversized hero with an aligned title/action row; use a flat segmented filter; keep status, salary, refresh quota, rejection reason, and all action buttons visible. Primary “发岗位” is green; destructive actions use text/red treatment, not another filled button.

- [ ] **Step 2: Migrate job viewers**

Use a compact title, flat viewer rows, stable empty state, and clear job/person/time hierarchy. Long names and titles must use `min-width: 0` plus ellipsis without collapsing adjacent data.

- [ ] **Step 3: Migrate recruitment statistics**

Replace colored left-border cards and gradient actions with a two-column flat metric grid. Keep every card clickable through its existing binding and keep the total summary visually first.

- [ ] **Step 4: Migrate recruiter members**

Use one aligned phone-input/add-button row, flat member rows, and role labels in green/orange. Preserve owner-only add behavior and readonly copy.

- [ ] **Step 5: Complete the recruiter theme contract**

Update the existing secondary-page color assertions to the shared recruiter colors. Extend `recruiterPages` to the final list:

```js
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
```

- [ ] **Step 6: Run workbench tests and full theme contract**

Run:

```bash
node --experimental-strip-types tests/job-manage-refresh-info.test.ts
node --test tests/job-refresh-quota.test.cjs
node --experimental-strip-types tests/recruitment-stats-navigation.test.ts
node --test tests/recruiter-secondary-pages-theme.test.cjs
node --test tests/recruiter-theme-contract.test.cjs
```

Expected: every test passes and the theme contract reports zero legacy recruiter pages.

- [ ] **Step 7: Commit**

```bash
git add miniprogram/pages/job-manage miniprogram/pages/job-viewers miniprogram/pages/recruitment-stats miniprogram/pages/recruiter-members tests/recruiter-secondary-pages-theme.test.cjs tests/recruiter-theme-contract.test.cjs
git commit -m "style: unify recruiter workbench pages"
```

### Task 5: Integration Verification

**Files:**
- Modify only files required by concrete verification failures.

**Interfaces:**
- Validates all outputs from Tasks 1-4 together.

- [ ] **Step 1: Run all repository tests**

Run: `for test_file in tests/*.test.cjs; do node --test "$test_file" || exit 1; done`

Expected: all CommonJS Node tests pass.

- [ ] **Step 2: Run TypeScript tests with Node 24 type stripping**

Run:

```bash
for test_file in tests/*.test.ts; do
  node --experimental-strip-types "$test_file" || exit 1
done
```

Expected: every TypeScript test exits with status 0.

- [ ] **Step 3: Compile in WeChat Developer Tools**

Open `/Users/mac/IdeaProjects/zhaopin/miniprogram/project.config.json`, keep Skyline disabled, and compile with base library `2.32.3`.

Expected: no WXML, Less, or TypeScript compilation errors.

- [ ] **Step 4: Visually verify representative pages**

Check `job-publish`, `company-select`, `company-register`, `company-membership`, and `job-manage` at a normal phone viewport and a narrow viewport. Confirm no overlapping labels, one job-details editor, readable 800-character counter, no gradient primary buttons, and no fixed-bar obstruction.

- [ ] **Step 5: Verify create/edit behavior against the local Docker gateway**

Use `http://localhost:28080` through the existing miniprogram request layer. Create a job with the three-section hint format, then edit a legacy job containing requirement fields. Confirm the resulting detail response has the unified text once and blank legacy requirements.

- [ ] **Step 6: Final diff review**

Run:

```bash
git diff --check
git status --short
```

Expected: no whitespace errors; unrelated existing worktree changes remain untouched.
