/// <reference path="./types/index.d.ts" />

interface IAppOption {
  globalData: {
    userInfo?: {
      name: string
      avatar: string
      position: string
      experience: string
      education: string
      status: string
      phone: string
      email: string
    }
  }
  userInfoReadyCallback?: WechatMiniprogram.GetUserInfoSuccessCallback,
}
