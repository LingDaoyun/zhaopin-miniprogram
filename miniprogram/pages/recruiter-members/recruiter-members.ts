import { RecruiterMember, addRecruiterHrMember, fetchRecruiterMembers } from '../../utils/recruiter-api'
import { getEntrySession, hasRecruiterAccess } from '../../utils/user-session'

interface MemberItem {
  userId: number
  name: string
  avatar: string
  phone: string
  role: string
  roleText: string
  joinedAt: string
}

Page({
  data: {
    loading: false,
    adding: false,
    companyId: '',
    companyName: '',
    canAdd: false,
    phone: '',
    members: [] as MemberItem[]
  },

  onLoad() {
    this.syncCompany()
  },

  onShow() {
    if (!this.syncCompany()) return
    this.loadMembers()
  },

  syncCompany(): boolean {
    const session = getEntrySession()
    if (!hasRecruiterAccess(session) || !session.activeCompanyId) {
      wx.showModal({
        title: '先选择公司',
        content: '招聘员管理需要先登录招聘身份并选择公司。',
        confirmText: '去选择',
        cancelText: '返回',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/company-select/company-select' })
          } else {
            wx.navigateBack()
          }
        }
      })
      return false
    }
    this.setData({
      companyId: session.activeCompanyId,
      companyName: session.activeCompanyName || '当前公司',
      canAdd: session.activeCompanyRole === 'COMPANY_OWNER'
    })
    return true
  },

  async loadMembers() {
    if (this.data.loading || !this.data.companyId) return
    this.setData({ loading: true })
    try {
      const members = await fetchRecruiterMembers(this.data.companyId)
      this.setData({ members: members.map(mapMember) })
    } catch (error: any) {
      this.setData({ members: [] })
      wx.showToast({ title: error?.message || '成员加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onPhoneInput(e: any) {
    this.setData({ phone: e.detail.value })
  },

  async onAddTap() {
    if (!this.data.canAdd || this.data.adding) return
    const phone = this.data.phone.trim()
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: '请输入11位手机号', icon: 'none' })
      return
    }
    this.setData({ adding: true })
    try {
      await addRecruiterHrMember(this.data.companyId, phone)
      wx.showToast({ title: '已添加招聘员', icon: 'success' })
      this.setData({ phone: '' })
      this.loadMembers()
    } catch (error: any) {
      wx.showToast({ title: error?.message || '添加失败', icon: 'none' })
    } finally {
      this.setData({ adding: false })
    }
  }
})

function mapMember(member: RecruiterMember): MemberItem {
  return {
    userId: member.userId,
    name: member.name || '未填写姓名',
    avatar: (member.name || '招').slice(0, 1),
    phone: member.phone || '',
    role: member.role,
    roleText: member.role === 'COMPANY_OWNER' ? '老板' : '招聘员',
    joinedAt: member.joinedAt ? member.joinedAt.slice(0, 10) : ''
  }
}
