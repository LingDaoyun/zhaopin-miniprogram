export interface Recruiter {
  name: string
  position: string
  avatar: string
  activeTime: string
}

export interface Job {
  id: number
  title: string
  salary: string
  salaryDesc: string
  company: string
  companyLogo: string
  companyStage: string
  companySize: string
  companyIndustry: string
  tags: string[]
  city: string
  district: string
  address: string
  recruiter: Recruiter
  description: string[]
  requirements: string[]
  benefits: string[]
  publishTime: string
  education: string
  experience: string
  type: string
}

export interface ChatMessage {
  id: number
  recruiterName: string
  recruiterAvatar: string
  companyName: string
  jobTitle: string
  lastMessage: string
  time: string
  unread: number
}

export interface NoticeItem {
  id: number
  title: string
  content: string
  time: string
  type: string
}

const avatarColors = ['#5B8FF9', '#5AD8A6', '#F6BD16', '#E86452', '#6DC8EC', '#945FB9', '#FF9845']

export function getAvatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return avatarColors[Math.abs(hash) % avatarColors.length]
}

export function getInitials(name: string): string {
  if (!name) return ''
  return name.charAt(0)
}

export const jobList: Job[] = [
  {
    id: 1,
    title: '前端开发工程师',
    salary: '18-30K',
    salaryDesc: '14薪',
    company: '字节跳动',
    companyLogo: '字节',
    companyStage: 'D轮及以上',
    companySize: '10000人以上',
    companyIndustry: '互联网',
    tags: ['React', 'TypeScript', '3-5年'],
    city: '北京',
    district: '海淀区',
    address: '北京市海淀区方恒时尚中心',
    recruiter: { name: '张女士', position: 'HRBP', avatar: '张', activeTime: '刚刚活跃' },
    description: [
      '负责公司核心产品的前端开发工作',
      '参与前端基础设施建设，推动前端工程化',
      '与产品、设计、后端紧密协作，推动项目落地',
      '持续优化产品性能和用户体验'
    ],
    requirements: [
      '本科及以上学历，计算机相关专业',
      '3-5年前端开发经验',
      '熟练掌握 React/Vue 等主流框架',
      '熟悉 TypeScript，有大型项目经验优先',
      '良好的沟通能力和团队协作精神'
    ],
    benefits: ['五险一金', '免费三餐', '弹性工作', '年终奖', '股票期权'],
    publishTime: '刚刚',
    education: '本科',
    experience: '3-5年',
    type: '全职'
  },
  {
    id: 2,
    title: 'Java高级工程师',
    salary: '25-45K',
    salaryDesc: '15薪',
    company: '阿里巴巴',
    companyLogo: '阿里',
    companyStage: '已上市',
    companySize: '10000人以上',
    companyIndustry: '电子商务',
    tags: ['Java', 'Spring Boot', '5-10年'],
    city: '北京',
    district: '朝阳区',
    address: '北京市朝阳区望京SOHO',
    recruiter: { name: '李先生', position: '技术总监', avatar: '李', activeTime: '3日内活跃' },
    description: [
      '负责核心电商系统后端架构设计与开发',
      '主导技术方案评审和系统优化',
      '解决线上疑难问题，保障系统稳定性',
      '参与技术选型和团队技术分享'
    ],
    requirements: [
      '本科及以上学历，5年以上Java开发经验',
      '精通Java技术栈，深入理解JVM原理',
      '熟悉分布式系统设计，有高并发经验',
      '有大型互联网公司工作经验优先'
    ],
    benefits: ['五险一金', '补充医疗', '年终奖', '股票期权', '免费健身房'],
    publishTime: '10分钟前',
    education: '本科',
    experience: '5-10年',
    type: '全职'
  },
  {
    id: 3,
    title: '产品经理',
    salary: '20-35K',
    salaryDesc: '13薪',
    company: '美团',
    companyLogo: '美团',
    companyStage: '已上市',
    companySize: '10000人以上',
    companyIndustry: '本地生活',
    tags: ['B端产品', '3-5年', '有管理经验'],
    city: '北京',
    district: '朝阳区',
    address: '北京市朝阳区望京东路6号',
    recruiter: { name: '王女士', position: '产品负责人', avatar: '王', activeTime: '今日活跃' },
    description: [
      '负责到店业务B端产品规划与迭代',
      '挖掘商家需求，制定产品策略和路线图',
      '协调设计、开发、测试团队推进项目',
      '通过数据分析和用户反馈持续优化产品'
    ],
    requirements: [
      '本科及以上学历，3年以上产品经验',
      '有B端产品或本地生活行业经验优先',
      '出色的数据分析能力和逻辑思维',
      '良好的沟通协调和项目管理能力'
    ],
    benefits: ['五险一金', '弹性工作', '年终奖', '股票期权', '餐饮补贴'],
    publishTime: '30分钟前',
    education: '本科',
    experience: '3-5年',
    type: '全职'
  },
  {
    id: 4,
    title: 'UI设计师',
    salary: '15-25K',
    salaryDesc: '14薪',
    company: '小红书',
    companyLogo: '红书',
    companyStage: 'D轮及以上',
    companySize: '5000-10000人',
    companyIndustry: '社交媒体',
    tags: ['UI设计', 'Figma', '3-5年'],
    city: '上海',
    district: '黄浦区',
    address: '上海市黄浦区新天地SOHO',
    recruiter: { name: '刘女士', position: '设计主管', avatar: '刘', activeTime: '刚刚活跃' },
    description: [
      '负责小红书App核心功能的UI设计',
      '参与设计规范的建立和维护',
      '与产品经理、前端工程师紧密协作',
      '关注设计趋势，持续提升产品视觉体验'
    ],
    requirements: [
      '本科及以上学历，设计相关专业',
      '3年以上UI设计经验，有成熟作品集',
      '精通Figma、Sketch等设计工具',
      '有社交类App设计经验优先'
    ],
    benefits: ['五险一金', '弹性工作', '年终奖', '员工内购', '下午茶'],
    publishTime: '1小时前',
    education: '本科',
    experience: '3-5年',
    type: '全职'
  },
  {
    id: 5,
    title: '算法工程师',
    salary: '35-60K',
    salaryDesc: '16薪',
    company: '百度',
    companyLogo: '百度',
    companyStage: '已上市',
    companySize: '10000人以上',
    companyIndustry: '人工智能',
    tags: ['NLP', '深度学习', '3-5年'],
    city: '北京',
    district: '海淀区',
    address: '北京市海淀区百度科技园',
    recruiter: { name: '陈先生', position: '算法团队负责人', avatar: '陈', activeTime: '今日活跃' },
    description: [
      '负责大语言模型相关算法研究与落地',
      '优化搜索、推荐等核心业务算法效果',
      '跟踪前沿论文，推动技术创新',
      '参与模型训练和推理优化'
    ],
    requirements: [
      '硕士及以上学历，计算机/数学相关专业',
      '3年以上算法开发经验',
      '熟悉深度学习框架（PyTorch/TensorFlow）',
      '有顶会论文发表经验优先'
    ],
    benefits: ['五险一金', '年终奖', '股票期权', '弹性工作', '技术分享'],
    publishTime: '2小时前',
    education: '硕士',
    experience: '3-5年',
    type: '全职'
  },
  {
    id: 6,
    title: '数据分析师',
    salary: '15-25K',
    salaryDesc: '13薪',
    company: '京东',
    companyLogo: '京东',
    companyStage: '已上市',
    companySize: '10000人以上',
    companyIndustry: '电子商务',
    tags: ['SQL', 'Python', '1-3年'],
    city: '北京',
    district: '亦庄区',
    address: '北京市亦庄经济开发区京东总部',
    recruiter: { name: '赵女士', position: '数据分析经理', avatar: '赵', activeTime: '本周活跃' },
    description: [
      '负责电商业务数据分析和报表建设',
      '建立业务指标体系，监控核心数据',
      '通过数据分析发现业务机会点',
      '支持业务决策，输出分析报告'
    ],
    requirements: [
      '本科及以上学历，统计/数学/计算机专业',
      '1-3年数据分析相关经验',
      '熟练使用SQL、Python等分析工具',
      '有电商行业经验优先'
    ],
    benefits: ['五险一金', '年终奖', '员工折扣', '带薪年假', '补充医疗'],
    publishTime: '3小时前',
    education: '本科',
    experience: '1-3年',
    type: '全职'
  },
  {
    id: 7,
    title: 'iOS开发工程师',
    salary: '20-35K',
    salaryDesc: '14薪',
    company: '腾讯',
    companyLogo: '腾讯',
    companyStage: '已上市',
    companySize: '10000人以上',
    companyIndustry: '互联网',
    tags: ['Swift', 'Objective-C', '3-5年'],
    city: '深圳',
    district: '南山区',
    address: '深圳市南山区腾讯大厦',
    recruiter: { name: '孙先生', position: 'iOS技术专家', avatar: '孙', activeTime: '刚刚活跃' },
    description: [
      '负责微信/iOS客户端核心功能开发',
      '优化App性能和稳定性',
      '参与技术方案设计和代码评审',
      '跟踪iOS新技术动向'
    ],
    requirements: [
      '本科及以上学历，计算机相关专业',
      '3年以上iOS开发经验',
      '精通Swift/Objective-C',
      '有大型App开发经验优先'
    ],
    benefits: ['五险一金', '年终奖', '股票期权', '免费三餐', '健身房'],
    publishTime: '5小时前',
    education: '本科',
    experience: '3-5年',
    type: '全职'
  },
  {
    id: 8,
    title: '运营经理',
    salary: '15-22K',
    salaryDesc: '12薪',
    company: '快手',
    companyLogo: '快手',
    companyStage: '已上市',
    companySize: '10000人以上',
    companyIndustry: '短视频',
    tags: ['内容运营', '3-5年', '短视频'],
    city: '北京',
    district: '海淀区',
    address: '北京市海淀区快手总部',
    recruiter: { name: '周女士', position: '运营总监', avatar: '周', activeTime: '今日活跃' },
    description: [
      '负责短视频内容的运营策略制定和执行',
      '策划并执行重点运营活动',
      '分析运营数据，优化运营策略',
      '管理运营团队，推动目标达成'
    ],
    requirements: [
      '本科及以上学历',
      '3年以上互联网运营经验',
      '熟悉短视频平台运营机制',
      '有团队管理经验优先'
    ],
    benefits: ['五险一金', '年终奖', '弹性工作', '餐饮补贴', '团建'],
    publishTime: '昨日',
    education: '本科',
    experience: '3-5年',
    type: '全职'
  }
]

export const chatMessages: ChatMessage[] = [
  {
    id: 1,
    recruiterName: '张女士',
    recruiterAvatar: '张',
    companyName: '字节跳动',
    jobTitle: '前端开发工程师',
    lastMessage: '您好，看到您的简历很匹配我们的岗位，方便聊聊吗？',
    time: '刚刚',
    unread: 2
  },
  {
    id: 2,
    recruiterName: '李先生',
    recruiterAvatar: '李',
    companyName: '阿里巴巴',
    jobTitle: 'Java高级工程师',
    lastMessage: '我们这边薪资可以再谈，什么时候方便面试？',
    time: '10:30',
    unread: 0
  },
  {
    id: 3,
    recruiterName: '王女士',
    recruiterAvatar: '王',
    companyName: '美团',
    jobTitle: '产品经理',
    lastMessage: '好的，期待您的回复~',
    time: '昨天',
    unread: 1
  },
  {
    id: 4,
    recruiterName: '刘女士',
    recruiterAvatar: '刘',
    companyName: '小红书',
    jobTitle: 'UI设计师',
    lastMessage: '作品集已经收到了，非常不错！',
    time: '昨天',
    unread: 0
  },
  {
    id: 5,
    recruiterName: '陈先生',
    recruiterAvatar: '陈',
    companyName: '百度',
    jobTitle: '算法工程师',
    lastMessage: '我们对您的NLP经验很感兴趣',
    time: '周一',
    unread: 0
  }
]

export const notices: NoticeItem[] = [
  { id: 1, title: '简历被查看', content: '字节跳动HR查看了您的简历', time: '刚刚', type: 'view' },
  { id: 2, title: '新职位推荐', content: '根据您的简历，为您推荐了3个新职位', time: '1小时前', type: 'recommend' },
  { id: 3, title: '面试邀请', content: '阿里巴巴邀请您参加Java工程师面试', time: '昨天', type: 'interview' },
  { id: 4, title: '系统通知', content: '您的在线简历已完成优化', time: '2天前', type: 'system' }
]

export const filterOptions = {
  experience: ['不限', '应届生', '1年以内', '1-3年', '3-5年', '5-10年', '10年以上'],
  education: ['不限', '初中及以下', '中专/中技', '高中', '大专', '本科', '硕士', '博士'],
  salary: ['不限', '3K以下', '3-5K', '5-10K', '10-15K', '15-25K', '25-50K', '50K以上'],
  companySize: ['不限', '0-20人', '20-99人', '100-499人', '500-999人', '1000-9999人', '10000人以上']
}
