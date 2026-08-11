import { request } from './request'
import { MiniprogramWechatLoginResult, UserRole, saveAccountSession } from './user-session'

interface WechatProfile {
  nickname?: string
  avatarUrl?: string
}

export interface MiniprogramWechatSessionResult {
  loggedIn: boolean
  appid?: string
  openid?: string
  unionid?: string
  login?: MiniprogramWechatLoginResult
}

export async function loginWithWechatPhone(
  phoneCode: string,
  userType: UserRole = 'CANDIDATE'
): Promise<MiniprogramWechatLoginResult> {
  const loginCode = await getLoginCode()
  const result = await request<MiniprogramWechatLoginResult>({
    url: '/miniprogram/auth/wechat-login',
    method: 'POST',
    auth: false,
    data: {
      loginCode,
      phoneCode,
      userType
    }
  })
  saveAccountSession(result)
  return result
}

export function loginCandidateWithWechatPhone(phoneCode: string): Promise<MiniprogramWechatLoginResult> {
  return loginWithWechatPhone(phoneCode, 'CANDIDATE')
}

export async function restoreWechatSession(): Promise<MiniprogramWechatSessionResult> {
  const loginCode = await getLoginCode()
  const result = await request<MiniprogramWechatSessionResult>({
    url: '/miniprogram/auth/wechat-session',
    method: 'POST',
    auth: false,
    handleUnauthorized: false,
    data: {
      loginCode
    }
  })
  if (result.loggedIn && result.login) {
    saveAccountSession(result.login)
  }
  return result
}

function getLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        if (res.code) {
          resolve(res.code)
          return
        }
        reject(new Error('微信登录失败，未获取到code'))
      },
      fail: (err) => reject(new Error(err.errMsg || '微信登录失败'))
    })
  })
}

export function getWechatProfile(): Promise<WechatProfile> {
  if (!wx.getUserProfile) {
    return Promise.resolve({})
  }
  return new Promise((resolve) => {
    wx.getUserProfile({
      desc: '用于完善求职账号资料',
      success: (res) => {
        const userInfo = res.userInfo as any
        resolve({
          nickname: userInfo?.nickName,
          avatarUrl: userInfo?.avatarUrl
        })
      },
      fail: () => resolve({})
    })
  })
}
