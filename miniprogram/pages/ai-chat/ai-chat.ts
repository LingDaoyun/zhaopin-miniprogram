Page({
  data: {
    statusBarHeight: 44,
    messages: [] as any[],
    inputText: '',
    isTyping: false,
    scrollToView: '',
    suggestions: [
      { icon: '💼', text: '推荐适合我的职位' },
      { icon: '📝', text: '帮我优化简历' },
      { icon: '🎯', text: '面试技巧指导' },
      { icon: '💰', text: '如何谈薪资' },
      { icon: '📊', text: '行业薪资分析' },
      { icon: '🏢', text: '公司背景调查' }
    ],
    showSuggestions: true,
    welcomeShowed: false
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync()
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 })

    setTimeout(() => {
      this.addAIMessage('你好！我是你的AI求职助手 🤖')
      setTimeout(() => {
        this.addAIMessage('我可以帮你找工作、优化简历、准备面试，或者分析行业薪资趋势。有什么我能帮你的吗？')
        this.setData({ welcomeShowed: true })
      }, 600)
    }, 400)
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
  },

  onInput(e: any) {
    this.setData({ inputText: e.detail.value })
  },

  onSend() {
    const text = this.data.inputText.trim()
    if (!text) return
    this.addUserMessage(text)
    this.setData({ inputText: '', showSuggestions: false })
    this.simulateAIReply(text)
  },

  onSuggestionTap(e: any) {
    const text = e.currentTarget.dataset.text
    this.addUserMessage(text)
    this.setData({ showSuggestions: false })
    this.simulateAIReply(text)
  },

  onJobCardTap(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/job-detail/job-detail?id=${id}` })
  },

  addUserMessage(text: string) {
    const messages = this.data.messages.concat({
      id: Date.now(),
      type: 'user',
      content: text,
      time: this.formatTime()
    })
    this.setData({ messages })
    this.scrollToBottom()
  },

  addAIMessage(text: string, jobs?: any[]) {
    const messages = this.data.messages.concat({
      id: Date.now() + 1,
      type: 'ai',
      content: text,
      lines: text.split('\n'),
      jobs: jobs || null,
      time: this.formatTime()
    })
    this.setData({ messages })
    this.scrollToBottom()
  },

  simulateAIReply(question: string) {
    this.setData({ isTyping: true })
    this.scrollToBottom()

    const jobCards = [
      { id: 1, title: '前端开发工程师', company: '字节跳动', salary: '18-30K', tags: ['React', '3-5年'], color: '#5B8FF9', logo: '字节' },
      { id: 2, title: 'Java高级工程师', company: '阿里巴巴', salary: '25-45K', tags: ['Java', '5-10年'], color: '#FF8C3A', logo: '阿里' },
      { id: 3, title: '产品经理', company: '美团', salary: '20-35K', tags: ['B端产品', '3-5年'], color: '#FFD700', logo: '美团' }
    ]

    const replyMap: Record<string, { text: string; jobs?: any[] }> = {
      '推荐适合我的职位': {
        text: '根据你的前端开发背景和5年经验，我为你推荐以下职位：',
        jobs: jobCards
      },
      '帮我优化简历': {
        text: '好的！我来帮你分析简历中可以优化的部分：\n\n✅ 简历亮点：\n• 5年前端经验，技术栈全面\n• 有React/TypeScript项目经验\n\n📝 优化建议：\n1. 项目描述增加量化数据（如：性能提升30%）\n2. 补充团队管理/跨部门协作经验\n3. 突出解决复杂技术问题的案例\n4. 添加GitHub/技术博客链接\n\n需要我帮你具体改写某个模块吗？'
      },
      '面试技巧指导': {
        text: '面试准备指南来啦！🎯\n\n📋 面试前准备：\n• 研究公司业务和技术栈\n• 准备3-5个项目的STAR讲述\n• 刷高频算法题（LeetCode Hot 100）\n\n💬 面试中技巧：\n1. 先思考再回答，不要急\n2. 用具体案例展示能力\n3. 展现学习能力和技术热情\n4. 准备2-3个高质量问题反问面试官\n\n⚠️ 常见陷阱：\n• 不要贬低前公司\n• 谈薪资要基于市场行情\n\n需要我模拟面试吗？'
      },
      '如何谈薪资': {
        text: '薪资谈判策略 💰\n\n📊 当前市场参考：\n• 前端5年经验，北京地区：20-35K\n• 一线大厂：25-45K + 股票\n\n🎯 谈判技巧：\n1. 先让对方出价（掌握主动权）\n2. 给出合理范围，不报底线\n3. 用Offer互推（"我目前有另一个Offer..."）\n4. 关注总包：base + 年终奖 + 股票 + 福利\n5. 签字费、试用期薪资都可谈\n\n💡 黄金法则：薪资涨幅20-30%是合理区间\n\n要我帮你评估具体的Offer吗？'
      },
      '行业薪资分析': {
        text: '2024年前端薪资分析 📊\n\n🏆 薪资梯队（北京/上海/深圳）：\n\n初级（1-3年）：10-18K\n中级（3-5年）：18-30K\n高级（5-8年）：25-45K\n专家（8年+）：40-80K\n\n🔥 高薪方向：\n1. AI + 前端：薪资溢价 30%+\n2. 跨端开发（RN/Flutter）：需求旺盛\n3. 可视化/3D（WebGL/Three.js）：稀缺人才\n4. 基础架构（组件库/工具链）：大厂刚需\n\n📈 趋势预测：\n• AI赋能前端开发是大趋势\n• 全栈化要求越来越高\n• 远程办公推动薪资透明化'
      },
      '公司背景调查': {
        text: '公司背景分析指南 🏢\n\n调查维度：\n\n1️⃣ 公司基本面：\n• 融资轮次与估值\n• 营收增长趋势\n• 是否有上市计划\n\n2️⃣ 团队文化：\n• 脉脉/看准网看员工评价\n• 加班强度（WLB指数）\n• 技术团队规模和氛围\n\n3️⃣ 稳定性：\n• 近期是否有裁员消息\n• 业务线是否核心\n• 部门成立时间\n\n4️⃣ 发展空间：\n• 晋升通道是否清晰\n• 技术成长环境\n• 内部转岗机会\n\n告诉我你想了解哪家公司，我帮你分析！'
      }
    }

    const delay = 1000 + Math.random() * 1500
    setTimeout(() => {
      const reply = replyMap[question]
      if (reply) {
        this.setData({ isTyping: false })
        this.addAIMessage(reply.text, reply.jobs)
      } else {
        this.setData({ isTyping: false })
        this.addAIMessage(this.generateSmartReply(question))
      }
      setTimeout(() => {
        this.setData({ showSuggestions: true })
      }, 500)
    }, delay)
  },

  generateSmartReply(question: string): string {
    if (question.includes('简历') || question.includes('CV')) {
      return '关于简历优化，我建议你：\n\n1. 使用STAR法则描述项目经历\n2. 量化你的成果和贡献\n3. 针对目标岗位定制简历\n4. 控制在1-2页以内\n\n你可以把简历内容发给我，我帮你具体分析！'
    }
    if (question.includes('面试') || question.includes('interview')) {
      return '面试准备建议：\n\n🎯 技术面试重点：\n• JavaScript核心原理（闭包、原型链、事件循环）\n• React/Vue框架原理\n• 手写常见算法题\n• 系统设计题\n\n需要我给你出一套模拟题吗？'
    }
    if (question.includes('薪资') || question.includes('工资') || question.includes('钱')) {
      return '薪资方面的问题，我可以帮你：\n\n1. 分析你的市场价值\n2. 制定谈判策略\n3. 对比不同公司的薪资包\n4. 评估Offer的性价比\n\n告诉我你的具体情况，我帮你分析！'
    }
    if (question.includes('前端') || question.includes('react') || question.includes('vue')) {
      return '前端开发求职建议：\n\n🔥 当前热门技术栈：\n• React 18 + TypeScript\n• Next.js / Nuxt.js\n• Tailwind CSS\n• 微前端架构\n\n💡 建议：\n1. 深入一个框架，广度了解其他\n2. 关注性能优化和工程化\n3. 有开源贡献是大加分项\n\n需要我推荐具体的学习路径吗？'
    }
    return `收到你的问题：「${question}」\n\n这是一个很好的问题！让我从以下几个角度来分析：\n\n1. 根据当前市场环境，建议你先明确求职方向和优先级\n2. 结合你的经验背景，可以多关注大厂的核心业务团队\n3. 建议同时准备多手方案，不要把鸡蛋放在一个篮子里\n\n你可以进一步告诉我你的具体情况，我给出更有针对性的建议！`
  },

  scrollToBottom() {
    setTimeout(() => {
      this.setData({ scrollToView: `msg-${this.data.messages.length - 1}` })
    }, 100)
  },

  formatTime(): string {
    const now = new Date()
    const h = now.getHours().toString().padStart(2, '0')
    const m = now.getMinutes().toString().padStart(2, '0')
    return `${h}:${m}`
  }
})
