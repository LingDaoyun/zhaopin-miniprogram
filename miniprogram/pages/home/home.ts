import { jobList, getAvatarColor, filterOptions } from '../../utils/mock-data'

Page({
  data: {
    jobs: [] as any[],
    city: '北京',
    searchKeyword: '',
    activeFilter: -1,
    showFilter: false,
    filterType: '',
    filterOptions: filterOptions,
    selectedFilters: {
      experience: 0,
      education: 0,
      salary: 0,
      companySize: 0
    },
    filterLabels: ['经验', '学历', '薪资', '规模'],
    scrollTop: 0,
    showBackTop: false
  },

  onLoad() {
    this.setData({ jobs: jobList })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
  },

  onSearch() {
    wx.showToast({ title: '搜索功能开发中', icon: 'none' })
  },

  onChangeCity() {
    const cities = ['北京', '上海', '深圳', '杭州', '广州', '成都', '南京', '武汉']
    wx.showActionSheet({
      itemList: cities,
      success: (res) => {
        this.setData({ city: cities[res.tapIndex] })
      }
    })
  },

  onFilterTap(e: any) {
    const index = e.currentTarget.dataset.index
    const filterTypes = ['experience', 'education', 'salary', 'companySize']
    if (this.data.activeFilter === index) {
      this.setData({ activeFilter: -1, showFilter: false })
      return
    }
    this.setData({
      activeFilter: index,
      showFilter: true,
      filterType: filterTypes[index]
    })
  },

  onFilterSelect(e: any) {
    const { type, index } = e.currentTarget.dataset
    const selectedFilters = { ...this.data.selectedFilters, [type]: index }
    this.setData({ selectedFilters })
    this.applyFilters(selectedFilters)
    setTimeout(() => {
      this.setData({ activeFilter: -1, showFilter: false })
    }, 300)
  },

  applyFilters(filters: any) {
    let filtered = [...jobList]
    if (filters.experience > 0) {
      const exp = filterOptions.experience[filters.experience]
      filtered = filtered.filter(j => j.experience === exp)
    }
    if (filters.education > 0) {
      const edu = filterOptions.education[filters.education]
      filtered = filtered.filter(j => j.education === edu)
    }
    if (filters.salary > 0) {
      const sal = filterOptions.salary[filters.salary]
      filtered = filtered.filter(j => {
        const num = parseInt(j.salary)
        if (sal === '3K以下') return num < 3
        if (sal === '3-5K') return num >= 3 && num <= 5
        if (sal === '5-10K') return num >= 5 && num <= 10
        if (sal === '10-15K') return num >= 10 && num <= 15
        if (sal === '15-25K') return num >= 15 && num <= 25
        if (sal === '25-50K') return num >= 25 && num <= 50
        if (sal === '50K以上') return num >= 50
        return true
      })
    }
    this.setData({ jobs: filtered })
  },

  resetFilters() {
    const selectedFilters = { experience: 0, education: 0, salary: 0, companySize: 0 }
    this.setData({ selectedFilters, jobs: jobList, activeFilter: -1, showFilter: false })
  },

  onJobTap(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/job-detail/job-detail?id=${id}` })
  },

  getAvatarColor,

  onPageScroll(e: any) {
    this.setData({ showBackTop: e.scrollTop > 600 })
  },

  scrollToTop() {
    wx.pageScrollTo({ scrollTop: 0, duration: 300 })
  },

  onShareAppMessage() {
    return {
      title: '直聘 - 找好工作，上直聘',
      path: '/pages/home/home'
    }
  }
})
