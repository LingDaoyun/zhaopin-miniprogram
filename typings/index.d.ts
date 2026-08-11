/// <reference path="./types/index.d.ts" />

interface IAppOption {
  globalData: {
    userInfo?: {
      id?: number
      name: string
      avatar: string
      avatarUrl?: string
      position: string
      experience: string
      education: string
      status: string
      phone: string
      email: string
    }
    userSession?: {
      entryMode: 'candidate' | 'recruiter' | 'visitor'
      authStage: 'visitor' | 'wechat_session' | 'account'
      role?: 'CANDIDATE' | 'COMPANY_OWNER' | 'HR'
      token?: string
      userId?: number
      openid?: string
      phone?: string
      nickname?: string
      avatarUrl?: string
      lastSelectedAt: number
    }
  }
  userInfoReadyCallback?: WechatMiniprogram.GetUserInfoSuccessCallback,
}
