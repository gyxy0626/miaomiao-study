# 喵喵督学 🐾

每一点进步，都有喵陪伴。手机优先、响应式学习督学网页应用。

## 快速开始（本地演示）

无需构建，直接用任意静态服务器运行：

```bash
# 方式一：Python
cd miaomiao-study
python -m http.server 8080

# 方式二：Node.js
npx serve miaomiao-study -p 8080
```

浏览器打开 `http://localhost:8080` 即可。

**默认演示邀请码**：`MM001` ~ `MM005`（本地模式下预置，注册时使用）。

## 功能范围（V1.0 交付）

| 编号 | 页面 | 路由 | 状态 |
|------|------|------|------|
| 01 | 欢迎界面 | `#/` | ✅ |
| 02 | 登录 | `#/login` | ✅ |
| 03 | 注册（邀请码） | `#/register` | ✅ |
| 04 | 学习主页 | `#/home` | ✅ |
| 05 | 每日待办日历 | `#/calendar` | ✅ |
| 06 | 每日待办任务 | `#/tasks?date=YYYY-MM-DD` | ✅ |
| 07 | 新增任务弹窗 | 06 页弹窗 | ✅ |
| 08 | 计时器 | `#/timer` | ✅ |
| 09 | 背景设置 | — | ⏸ 暂缓（入口保留） |
| 10 | 纯音乐 | — | ⏸ 暂缓（入口保留） |
| 11 | 专注模式设置 | `#/focus/setup` | ✅ |
| 12 | 专注进行中 | `#/focus/run` | ✅ |
| 13 | 专注结束总结 | `#/focus/summary` | ✅ |

## 数据存储：两阶段计划

### 第一阶段：飞书多维表格（当前预留）

数据层已封装为统一接口（`js/store.js`），配置飞书凭证后自动启用：

1. 打开 [飞书开放平台](https://open.feishu.cn) 创建企业自建应用
2. 获取 `App ID` / `App Secret`
3. 开通权限：多维表格读写（`bitable:app`）
4. 创建一个多维表格，在 `config.js` 填入 `appToken` 和各数据表 `tableId`
5. 按下表创建数据表和字段：

| 数据表 | 字段 |
|--------|------|
| 用户表 | phone(Text) nickname(Text) password(Text) inviteCode(Text) createdAt(Text) |
| 邀请码表 | code(Text) status(Text: 未使用/已使用) usedBy(Text) usedAt(Text) |
| 任务表 | userId(Text) name(Text) startDate(Text) dueDate(Text) priority(Text) category(Text) completed(Checkbox) completedAt(Text) createdAt(Text) |
| 分类表 | userId(Text) name(Text) builtin(Checkbox) createdAt(Text) |
| 喵币流水表 | userId(Text) delta(Number) reason(Text) taskId(Text) createdAt(Text) |
| 计时记录表 | userId(Text) mode(Text) configuredDuration(Number) elapsedSeconds(Number) endedAt(Text) result(Text) |
| 专注会话表 | userId(Text) focusSeconds(Number) restSeconds(Number) startedAt(Text) endedAt(Text) status(Text) completedRounds(Number) countedFocusSeconds(Number) |
| 偏好表 | userId(Text) data(Text) |

6. **邀请码**：在邀请码表中预存记录（code 填 `MM001` 等，status 填 `未使用`）。注册时自动校验并标记已用。

> ⚠️ **安全提示**：前端直连飞书会暴露 App Secret，仅适合内部演示。
> 正式使用请将 `js/feishu.js` 中的请求改指向自己的后端代理（如 Cloudflare Workers / Vercel Functions），凭证存服务端。

### 第二阶段：云端部署（后续）

- 手机号注册 + 短信验证码（替代邀请码）
- 后端账户体系与数据库（跨设备同步）
- 正式安全认证、密码找回

当前代码已将认证逻辑集中在 `js/auth.js`，届时只需替换该模块与数据层实现，页面无需改动。

## 未配置飞书时

自动降级为 **localStorage 演示模式**：
- 数据存浏览器本地（仅本机可见，清缓存即清空）
- 预置演示邀请码 `MM001` ~ `MM005`
- 页面标注"演示环境：非生产级认证"

## 技术栈

- 原生 HTML / CSS / JavaScript（ES Modules 风格，无框架依赖）
- Hash 路由单页应用（刷新/直接访问安全）
- 响应式：手机 320–767px 依原图布局；768px+ 调整网格，同 URL 同功能
- 布丁喵角色：内嵌 SVG（遵循《布丁喵IP角色设计规范 V1.0》六色标准）
  - 可替换：将 `js/cat.js` 中各姿态函数返回值换成 `<img>` 引用即可接入 PNG/WebP 素材

## 设计规范速查

- 主色：焦糖棕 `#A75B35`｜背景：奶油白 `#FFF8EE`｜文字：深可可 `#43372F`
- 专注橙 `#FFAA32`｜休息绿 `#A3AE65`｜完成绿 `#99AE47`｜金币金 `#D6A64C`
- 布丁喵：奶油毛 `#F6DFBD`｜焦糖耳斑 `#D4A17B`｜围巾绿 `#708A70`
- 13 页总结页所有容器直角（border-radius: 0），其余页面卡片 16–20px 圆角

## 目录结构

```
miaomiao-study/
├── index.html          # SPA 入口
├── config.js           # 飞书凭证配置（留空=本地演示）
├── css/                # 设计系统
└── js/
    ├── app.js          # 路由注册
    ├── router.js       # Hash 路由
    ├── store.js        # 数据抽象层（飞书/本地）
    ├── feishu.js       # 飞书 API 封装
    ├── auth.js         # 邀请码注册/登录
    ├── cat.js          # 布丁喵 SVG
    ├── utils.js        # 工具函数
    └── pages/          # 10 个页面模块
```
