import type { ApplyJobPayload } from '../miniprogram/utils/recruitment-api'

type PublicJobDetailId = Parameters<typeof import('../miniprogram/utils/jobs-api').fetchMiniprogramPublicJobDetail>[0]
type SecureJobDetailId = Parameters<typeof import('../miniprogram/utils/jobs-api').fetchMiniprogramSecureJobDetail>[0]
type ContactJobDetailId = Parameters<typeof import('../miniprogram/utils/jobs-api').revealMiniprogramJobContact>[0]
type JobContact = import('../miniprogram/utils/jobs-api').JobContact

const validApplyPayload: ApplyJobPayload = {
  jobId: '2068614079119626243',
  applyMessage: '您好，我想应聘这个岗位。',
  contactConsent: true
}

const invalidApplyPayload: ApplyJobPayload = {
  // @ts-expect-error Snowflake business IDs must remain strings.
  jobId: 2068614079119626243
}

// @ts-expect-error Delivery consent must be explicitly accepted.
const missingConsent: ApplyJobPayload = { jobId: '2068614079119626243' }
// @ts-expect-error Delivery consent accepts only the literal true value.
const rejectedConsent: ApplyJobPayload = { jobId: '2068614079119626243', contactConsent: false }

const validPublicJobDetailId: PublicJobDetailId = '2068614079119626243'
const validSecureJobDetailId: SecureJobDetailId = '2068614079119626243'
const validContactJobDetailId: ContactJobDetailId = '2068614079119626243'
const validJobContact: JobContact = {
  jobId: '2068614079119626243',
  companyId: '2068614079119626244',
  contactName: '张店长',
  contactPhone: '13800138000'
}

// @ts-expect-error Snowflake business IDs must remain strings.
const invalidPublicJobDetailId: PublicJobDetailId = 2068614079119626243
// @ts-expect-error Snowflake business IDs must remain strings.
const invalidSecureJobDetailId: SecureJobDetailId = 2068614079119626243
// @ts-expect-error Snowflake business IDs must remain strings.
const invalidContactJobDetailId: ContactJobDetailId = 2068614079119626243

void validApplyPayload
void invalidApplyPayload
void missingConsent
void rejectedConsent
void validPublicJobDetailId
void validSecureJobDetailId
void validContactJobDetailId
void validJobContact
void invalidPublicJobDetailId
void invalidSecureJobDetailId
void invalidContactJobDetailId
