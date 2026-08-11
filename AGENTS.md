# AGENTS.md

这是微信小程序工程的目录记忆。三工程的总览以 `../AGENTS.md` 为准。

重要：当前小程序路径是 `/Users/mac/IdeaProjects/zhaopin/miniprogram`。不要再采用旧路径 `/Users/mac/WeChatProjects/miniprogram-1`。

## Project Location

当前三块工程都在同一个工作区下：

- Backend: `/Users/mac/IdeaProjects/zhaopin/zhaopin-backend`
- Admin frontend: `/Users/mac/IdeaProjects/zhaopin/zhaopin-front`
- WeChat miniprogram: `/Users/mac/IdeaProjects/zhaopin/miniprogram`

根目录 `/Users/mac/IdeaProjects/zhaopin` 不是 Git 仓库，三个子目录分别是独立 Git 仓库。

## Miniprogram Structure

小程序配置：

- `project.config.json`
- `miniprogramRoot`: `miniprogram/`
- `compileType`: `miniprogram`
- TypeScript + Less
- `appid`: `wxbb9c788c5144beee`

当前页面：

- `miniprogram/pages/home/home`：小程序入口选择页，不算首页。
- `miniprogram/pages/jobs/jobs`：真正首页，按地区展示岗位列表，也是底栏“首页”指向的页面。
- `miniprogram/pages/job-detail/job-detail`
- `miniprogram/pages/messages/messages`
- `miniprogram/pages/profile/profile`
- `miniprogram/pages/company-register/company-register`：老板未绑定公司时的小程序企业注册页。

当前核心文件：

- `miniprogram/app.ts`：应用入口，当前只执行 `wx.login` 并维护全局 mock 用户信息。
- `miniprogram/utils/user-session.ts`：候选人、招聘方、游客入口状态。
- `miniprogram/utils/mock-data.ts`：职位、消息、通知等 mock 数据。
- `docs/miniprogram-user-architecture.md`：小程序用户体系和后端接入设计。

## Current State

小程序目前是可交互原型状态：

- 当前小程序早期实现来自能力较弱的 AI 原型，不要盲目迁就既有页面结构和交互。发现入口、角色、登录、企业注册、接口接入或样式系统有明显问题时，可以大胆重构。
- 入口页选择候选人、招聘方、游客入口。
- 岗位列表首页、职位详情、消息、个人中心已有页面骨架。
- 老板未绑定公司时进入企业注册页，页面路径为 `pages/company-register/company-register`。
- 数据仍主要来自本地 mock。
- `pages/home/home` 只用于选择“我要找工作 / 我要招人 / 先看看”；点击求职或先看看后进入 `pages/jobs/jobs`。
- 暂无统一 `wx.request` 请求封装。
- 暂未把 `wx.login` code 发送到后端换取业务会话。
- 后端用户库设计新增 `user_wechat_identity`，专门保存微信小程序来源信息，保持 `user` 基础表干净。
- 小程序后端接口必须统一以 `/miniprogram/**` 开头，方便后续限流、隔离和审计。
- 新增或调整小程序后端接口后，必须重新编译/install 并重启对应后端服务；如果走网关，还要重启 `zhaopin-gateway`，再用 curl 验证网关路径。
- 小程序不接入 AI 模块；微信审核对 AI 内容较严格，后续不要恢复 AI tab 或 AI 页面。
- 小程序名称是“家门口好工作”。面向县域用户，页面要简洁易懂、颜色鲜明轻快，避免沉稳城市白领工具风。
- 当前视觉方向：亮绿色主操作、橙色工资/重点提醒、暖黄色轻背景、白色卡片。

## Backend Integration Direction

后续建议：

- 新增统一请求层，例如 `miniprogram/utils/request.ts`。
- 后端小程序接口统一使用 `/miniprogram/**` 前缀。
- 第一阶段接入微信登录和会话同步。
- 第二阶段替换职位列表、职位详情、消息、个人中心 mock 数据。
- 游客、候选人、招聘方的身份模型沿用 `user-session.ts` 和 `docs/miniprogram-user-architecture.md` 中的设计。

相关后端模块：

- `zhaopin-gateway`：新增小程序路由和白名单策略。
- `zhaopin-auth`：微信登录、会话绑定、账号关联。
- `zhaopin-user`：小程序个人中心、招聘方身份、公司成员角色。
- `zhaopin-job`：职位列表、详情、投递、招聘工作台。
