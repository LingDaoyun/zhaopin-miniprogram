# 小程序用户体系设计

## 结论

当前小程序叫“家门口好工作”，面向县域招聘场景。用户体系按“基础用户干净、来源信息隔离、小程序接口独立”来设计：

- 小程序接口统一使用 `/miniprogram/**` 前缀，便于后续在网关层单独做限流、鉴权、审计、灰度和日志隔离。
- `zhaopin_user.user` 只保存业务用户基础信息，例如手机号、用户类型、姓名、头像等，不再混入公司归属或审核状态。
- 微信小程序来源信息放到 `user_wechat_identity`，包括 openid、unionid、appid、微信手机号、微信头像昵称等。
- 用户未注册时，用微信授权手机号自动注册业务用户；已注册时，把微信身份绑定到已有业务用户。
- 招聘入口拆成 `COMPANY_OWNER` 和 `HR`。老板负责企业注册、企业认证、HR 管理；HR 只能在已绑定公司下处理岗位和简历。
- 老板登录后必须检查是否已绑定公司；没有绑定时进入小程序端企业注册页。
- 小程序继续支持游客浏览，只有投递、沟通、发布岗位、企业注册/认证等动作才触发登录。

## 页面入口

`pages/home/home` 是小程序入口选择页，不算首页。

入口页展示顺序：

1. `我要招人`
2. `我要找工作`
3. `先看看`

虽然找工作的用户更多，但触屏黄金区域更靠近下方，所以“我要找工作”放在第二张主卡。

`pages/jobs/jobs` 才是真正首页：按地区展示岗位列表，也是底栏“首页”指向的页面。

## 角色边界

### CANDIDATE

求职者角色。可维护个人资料、简历、求职意向，执行收藏、投递、沟通等动作。

### COMPANY_OWNER

老板或企业主账号。拥有企业注册、企业认证、公司资料维护、发布岗位、添加/停用 HR、查看招聘效果等权限。

老板首次进入招聘工作台时：

1. 后端检查 `user.user_type = COMPANY_OWNER`。
2. 查询 `company_member` 中当前用户作为 `COMPANY_OWNER` 且 `status = APPROVED` 的成员关系。
3. 如果没有绑定公司，返回 `companyStatus = NONE`。
4. 小程序跳转到 `pages/company-register/company-register`。

### HR

公司下属招聘账号。必须归属某个公司，由老板邀请、后台创建，或通过公司邀请码/手机号匹配加入。HR 可以发布和管理岗位、处理简历，但不能默认管理企业认证和 HR 成员。

HR/老板与公司的关系统一保存在 `company_member.status`：

- `PENDING`：待审核/待生效
- `APPROVED`：已加入公司
- `REJECTED`：已拒绝

## 登录和自动注册流程

### 1. 游客态

游客可以访问：

- 岗位列表
- 岗位详情
- 公开公司信息

游客不能访问：

- 投递
- 沟通
- 发布岗位
- 企业注册/认证
- HR 管理

### 2. 微信会话

小程序调用 `wx.login` 后，请求：

```text
POST /miniprogram/auth/wx-session
```

后端用 code 换取 `openid/session_key/unionid`，写入或更新 `user_wechat_identity`。

此时如果没有手机号，允许返回临时态：

```json
{
  "authStage": "wechat_session",
  "bound": false,
  "needPhone": true
}
```

### 3. 微信手机号自动注册

需要登录的动作触发 `wx.getPhoneNumber`，小程序拿到 `phoneCode` 后请求：

```text
POST /miniprogram/auth/phone-login
```

请求核心字段：

```json
{
  "wxCode": "wx.login 返回的 code",
  "phoneCode": "wx.getPhoneNumber 返回的 code",
  "entryMode": "candidate | recruiter",
  "recruiterRole": "owner | hr"
}
```

后端处理顺序：

1. 用 `wxCode` 换 `openid/unionid/session_key`。
2. 用 `phoneCode` 换微信手机号。
3. 按 `(appid, openid)` 查 `user_wechat_identity`。
4. 如果 `user_wechat_identity.user_id` 已绑定业务用户，直接签发 token。
5. 如果未绑定，按手机号查 `zhaopin_user.user.phone`。
6. 如果手机号已有业务用户，把微信身份绑定到该用户。
7. 如果手机号不存在，自动创建：
   - `zhaopin_auth.user_credential`
   - `zhaopin_user.user`
   - `zhaopin_user.user_wechat_identity`
8. 签发 JWT，返回用户、角色、公司绑定状态。

自动注册建议：

- `user.phone` 写微信手机号。
- `user.username` 使用稳定生成值，例如 `wxmp_${appid}_${openidHash}`，不要直接依赖昵称。
- `user.user_type` 根据入口确定：
  - 求职入口：`CANDIDATE`
  - 招聘老板：`COMPANY_OWNER`
  - 招聘 HR：`HR`
- `user_wechat_identity.pure_phone_number` 保存微信返回的不含区号手机号。
- `user_wechat_identity.phone_number` 保存微信完整手机号。

## 数据表设计

现有后端已经有：

- `zhaopin_auth.user_credential`：登录凭证和用户类型
- `zhaopin_user.user`：业务用户基础信息
- `zhaopin_user.candidate_profile`：求职者资料
- `zhaopin_user.company`、`company_member`、`company_verification`、`company_audit_log`：企业、成员关系和认证

新增 `zhaopin_user.user_wechat_identity`：

```sql
CREATE TABLE user_wechat_identity (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT COMMENT '绑定的业务用户ID，未自动注册前可为空',
    appid VARCHAR(64) NOT NULL COMMENT '小程序 appid',
    openid VARCHAR(128) NOT NULL COMMENT '微信小程序 openid',
    unionid VARCHAR(128) COMMENT '开放平台 unionid',
    phone_country_code VARCHAR(10) COMMENT '微信手机号区号',
    phone_number VARCHAR(32) COMMENT '微信授权手机号',
    pure_phone_number VARCHAR(32) COMMENT '不含区号手机号',
    nickname VARCHAR(100) COMMENT '微信昵称，用户授权后保存',
    avatar_url VARCHAR(500) COMMENT '微信头像，用户授权后保存',
    session_key_hash VARCHAR(255) COMMENT 'session_key 摘要或加密值，不保存明文',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '1-正常 0-解绑/禁用',
    last_login_at DATETIME COMMENT '最近登录时间',
    bound_at DATETIME COMMENT '绑定业务用户时间',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_app_openid (appid, openid),
    KEY idx_user_id (user_id),
    KEY idx_unionid (unionid),
    KEY idx_phone (pure_phone_number)
) COMMENT='微信小程序用户扩展身份表';
```

设计原则：

- 不把 openid、unionid、appid 放入 `user`。
- 不保存明文 `session_key`。
- `user_id` 在游客微信会话阶段可为空，手机号注册或绑定后再写入。
- 一个微信 openid 只能绑定一个业务用户。
- 一个业务用户可以预留绑定多个微信身份，但当前小程序阶段先按一个主身份处理。

## 小程序接口设计

所有小程序接口必须以 `/miniprogram` 开头。

### 公开接口

```text
GET  /miniprogram/jobs
GET  /miniprogram/jobs/{id}
GET  /miniprogram/companies/{id}
POST /miniprogram/auth/wx-session
POST /miniprogram/auth/phone-login
```

### 当前用户

```text
GET  /miniprogram/me
PUT  /miniprogram/me/profile
POST /miniprogram/me/entry-role
```

`GET /miniprogram/me` 建议返回：

```json
{
  "userId": 1001,
  "phone": "13800000000",
  "userType": "COMPANY_OWNER",
  "entryMode": "recruiter",
  "company": {
    "id": 2001,
    "name": "太康县好味食品厂",
    "role": "COMPANY_OWNER",
    "memberStatus": "APPROVED",
    "verificationStatus": "PENDING"
  },
  "nextAction": "COMPANY_REGISTER | COMPANY_VERIFY | NONE"
}
```

### 求职者接口

```text
GET  /miniprogram/candidate/profile
PUT  /miniprogram/candidate/profile
POST /miniprogram/candidate/applications
GET  /miniprogram/candidate/applications
```

### 招聘老板接口

```text
GET  /miniprogram/recruiter/company/status
GET  /miniprogram/recruiter/company
POST /miniprogram/recruiter/company
PUT  /miniprogram/recruiter/company
POST /miniprogram/recruiter/company/verification
GET  /miniprogram/recruiter/hr
POST /miniprogram/recruiter/hr
```

老板进入招聘工作台时先调：

```text
GET /miniprogram/recruiter/company/status
```

返回建议：

```json
{
  "bound": false,
  "company": null,
  "verificationStatus": null,
  "nextAction": "COMPANY_REGISTER"
}
```

### 招聘 HR 接口

```text
GET  /miniprogram/hr/company
POST /miniprogram/hr/join
GET  /miniprogram/hr/jobs
POST /miniprogram/hr/jobs
PUT  /miniprogram/hr/jobs/{id}
GET  /miniprogram/hr/applications
```

HR 加入公司建议先走简单版本：

- 老板后台或小程序生成邀请码。
- HR 输入邀请码加入公司。
- 老板审核通过后，保留 `company_member` 成员关系，`company_verification.status = APPROVED`。

## 小程序企业注册页设计

页面：`pages/company-register/company-register`

使用场景：

- 用户选择“我要招人”。
- 用户选择老板身份。
- 后端返回未绑定公司。
- 小程序跳转企业注册页。

当前页面字段：

- 公司名称
- 所在地区
- 详细地址
- 联系人
- 联系电话
- 统一社会信用代码
- 营业执照图片

提交后调用：

```text
POST /miniprogram/recruiter/company
```

后端动作：

1. 创建 `company`。
2. 创建老板成员关系 `company_member`，写入 `role = COMPANY_OWNER`、`status = APPROVED`。
3. `company.created_type = SELF`。
4. 如带营业执照信息，同时创建或更新 `company_verification`，状态为 `PENDING`。

## 网关设计

网关新增小程序路由：

```yaml
- id: miniprogram-auth
  uri: lb://zhaopin-auth
  predicates:
    - Path=/miniprogram/auth/**
- id: miniprogram-user
  uri: lb://zhaopin-user
  predicates:
    - Path=/miniprogram/me/**,/miniprogram/recruiter/**,/miniprogram/hr/**,/miniprogram/companies/**
- id: miniprogram-job
  uri: lb://zhaopin-job
  predicates:
    - Path=/miniprogram/jobs,/miniprogram/jobs/**
```

网关白名单：

```text
GET  /miniprogram/jobs
GET  /miniprogram/jobs/**
GET  /miniprogram/companies/**
POST /miniprogram/auth/wx-session
POST /miniprogram/auth/phone-login
```

其余 `/miniprogram/**` 统一要求 JWT。

后续可按 `/miniprogram/**` 单独做：

- IP/设备限流
- 用户限流
- 风控日志
- 小程序版本灰度
- 与管理后台接口隔离

## 后端落地顺序

1. SQL 增加 `user_wechat_identity`。
2. user-service 增加微信身份实体、mapper、repository。
3. auth-service 增加微信 code 和 phone code 处理能力。
4. auth-service 通过内部接口调用 user-service 完成手机号查找、自动注册、微信身份绑定。
5. gateway 新增 `/miniprogram/**` 路由和白名单。
6. user-service 增加 `/miniprogram/me`、`/miniprogram/recruiter/company/status`、`/miniprogram/recruiter/company`。
7. 小程序使用正式微信授权登录状态，接入 `/miniprogram/me`。

## 当前小程序落地状态

- `pages/home/home` 是入口选择页，不算首页。
- `pages/jobs/jobs` 是岗位列表首页，底栏首页指向这里。
- 入口页当前顺序为“我要招人 / 我要找工作 / 先看看”，让找工作入口落在更顺手的位置。
- `pages/profile/profile` 会按入口模式展示求职者工作台、招聘者工作台或游客提示。
- `pages/company-register/company-register` 已有企业注册页骨架，等待接入 `/miniprogram/recruiter/company`。
- 本地入口状态存储在 `miniprogram/utils/user-session.ts`，进入个人中心时通过 `/miniprogram/me` 同步后端真实状态。
