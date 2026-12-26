# Spec: 简历站升级为 Vue 静态前端 + Supabase 数据层 — V1

Status: Deployed — 2026-12-26 (production URL verified; real sensitive values remain for the owner to enter)
Date: 2026-12-26
Repository: `hifei89/hifei89.github.io`

Implementation and production deployment evidence are recorded in `tasks/todo.md` (Task 16).

## 1. Objective

把现有 Pillar 系简历模板页面升级为可维护的 Vue 静态站点，同时保持：

- 无自建、常驻后端服务器；前端是纯静态产物。
- 公开简历正文以文件为事实来源，保存在 Git 仓库。
- 上线后可即时调整的站点级设置，以及岗位薪资、手机号、邮箱等敏感简历数据，保存在 Supabase。
- 支持经典、现代、极简 3 套风格，每套都有独立的明暗配色，访客可随时切换。
- 敏感信息按配置显示、打码或隐藏；公开构建产物与仓库中不包含原始敏感值。
- 为第二阶段的管理员登录、在线编辑、提交仓库预留安全边界。

目标访客是招聘方和同行；目标管理员是站主本人。V1 不提供在线编辑界面。

## 2. Confirmed Decisions and Assumptions

- 仓库可见性不参与本设计：保持现有状态即可，不要求改为 private，也不要求升级 GitHub Pages 套餐。未授权保护由 Supabase 与 Edge Function 完成，而不是靠隐藏仓库。
- 继续使用 GitHub Pages，地址仍为 `https://hifei89.github.io/`。该站点是公开网站。
- 使用 **Supabase Edge Functions** 作为唯一的受信任数据出口；不维护自建服务器。
- Supabase 存储两类数据：
  - 站点级默认设置和开关：可被公开前端读取，但只有站主可改；
  - 敏感简历字段：存在不对外暴露的受保护表，只能由服务端 Edge Function 读取、过滤后返回。
- 敏感字段不存成仓库文件，也不进入任何公开构建产物。这是“简历内容文件化”的一个明确例外。
- Supabase 不持久化访客的个人主题偏好；访客选择的主题和明暗模式只存浏览器 `localStorage`。
- V1 提供 3 套不同布局风格：经典、现代、极简，每套各有一组亮色与暗色令牌。
- 本轮对现有简历做一轮面向 **Python 高级开发 / AI 应用** 的招聘文案优化；可以修正错字、错链、重复职责和不通顺表达，不编造任何经历、数字或技术事实。
- 薪资、手机号、邮箱采用按字段的 `show / mask / hide` 配置。
- V1 不引入 GitHub PAT，也不增加字段级加密。敏感数据的访问边界是“不对外暴露的 Supabase schema + RLS/权限 + 仅服务端可用的密钥 + Edge Function 过滤”。如以后需要额外的字段加密，另立增量规格。
- 不新增后端框架、账号系统、在线编辑器或访客账户。
- 现有公开 Git 历史里仍留有旧手机号、邮箱与薪资文本；本规格负责让新版本和新提交不再包含它们，不自动重写历史或追回已被复制的信息。

## 3. Architecture Overview

### 3.1 Trust boundaries and data flow

```text
公开访客浏览器
  ├─ 加载 GitHub Pages 的静态 HTML/CSS/JS
  ├─ 读取公开简历内容（构建时从 content/resume.json 打包）
  ├─ 用 publishable key 读取 public.site_settings（只能 SELECT）
  └─ 调用只读 public-sensitive Edge Function
       ├─ 在服务端读取当前 visibility 设置
       ├─ 用仅存在于服务端运行环境的密钥读取 resume_private.sensitive_content
       └─ 在服务端返回完整值 / 打码值 / 不返回

站主
  ├─ V1：在 Supabase 控制台维护 site_settings 与敏感字段表
  └─ V2：登录后通过 admin Edge Function 更新公开内容文件与敏感字段表
```

### 3.2 Files and data stores

| 位置 | 是否公开可读 | 内容 |
|---|---:|---|
| `content/resume.json` | 是 | 全部公开简历正文、稳定 ID、时间线、技能、教育等 |
| `public/images/...` | 是 | 头像等公开图片 |
| `src/`、`public/` 其余资源 | 是 | 前端代码、样式、本地字体、内联 SVG 图标 |
| `public.site_settings`（Supabase） | 是（SELECT） | 默认主题、启用主题、明暗默认值、三组 visibility 配置 |
| `resume_private.sensitive_content`（Supabase） | 否 | 邮箱、手机号、各经历薪资展示文本 |
| `supabase/`、`scripts/`、`spec/`、`.github/` | 按仓库设置 | 迁移、函数、验证脚本、文档和工作流；不得含真实敏感值 |

`content/resume.json` 不包含任何联系方式或薪资字段。真实敏感值不得写入仓库源码、迁移种子、测试夹具、构建日志或前端 bundle。Edge Function 只返回已经过服务端过滤的结果；公开构建过程不需要、也不应获得可读取敏感表的 Supabase 密钥。

### 3.3 Public content model

`content/resume.json` 使用 JSON，由 Zod schema 校验，包含：

- `schemaVersion`
- `profile`：姓名、英文名、主标题、简介
- `target`：目标方向与职业概述
- `experience[]`：每段经历有稳定 `id`、公司、职位、起止时间、`current`、链接（可选）、职责/成果、技能标签
- `education[]`
- `skills`：分组与条目；V1 不再使用无实际含义的百分比进度条
- `languages[]`、`interests[]`
- 可选 `closing`（附言）

对外展示的字段按目标岗位重排，但须保留完整的真实经历。薪资不进入公开内容文件。每段工作经历的稳定 `id` 用作 Supabase 私有薪资记录的关联键。

示例结构：

```json
{
  "schemaVersion": 1,
  "profile": {
    "name": "沈飞宏",
    "englishName": "Andre Shen",
    "headline": "Python 高级开发 / AI 应用工程"
  },
  "experience": [
    {
      "id": "inspur-hcm-2023",
      "company": "浪潮集团",
      "role": "高级开发工程师",
      "start": "2023-02",
      "current": true,
      "highlights": ["..."],
      "skills": ["Python", "AI Agent"]
    }
  ]
}
```

### 3.4 Protected sensitive content in Supabase

在未对外暴露的 schema 中建立 `resume_private.sensitive_content`，采用单行 JSONB 载荷，包含稳定结构：

```json
{
  "schemaVersion": 1,
  "contacts": {
    "email": "<email>",
    "phone": "<phone>"
  },
  "compensation": {
    "inspur-hcm-2023": "<salary>"
  }
}
```

表建议结构：

| 字段 | 类型/约束 |
|---|---|
| `id` | `smallint primary key`，固定为 `1` |
| `payload` | `jsonb not null`，由 Edge Function 用 Zod schema 校验 |
| `updated_at` | `timestamptz not null default now()` |

访问控制：

- `resume_private` 不加入 PostgREST 对外暴露的 schema 列表。
- 显式撤销 `anon`、`authenticated` 对 schema、表的全部权限；开启 RLS 并采用默认拒绝。只有服务端角色/Edge Function 需要的权限被授予。
- 前端 publishable key 即使被公开，也不能直接读取该表或将其作为 PostgREST 表查询。
- 真实值由站主通过 Supabase 控制台或受控的服务端操作录入；不得在 migration seed、仓库文档或自动化测试中写真实值。
- 测试使用专用假数据作为 canary，不依赖真实敏感值。

### 3.5 Supabase settings

V1 使用单行表 `public.site_settings`，只存站点级设置：

| 字段 | 类型/约束 | 初始值 |
|---|---|---|
| `id` | `smallint primary key`，固定为 `1` | `1` |
| `default_theme` | `classic | modern | minimal` | `classic` |
| `default_color_mode` | `light | dark` | `light` |
| `enabled_themes` | 非空主题 ID 数组或等价约束结构 | 三套全部启用 |
| `email_visibility` | `show | mask | hide` | `show` |
| `phone_visibility` | `show | mask | hide` | `mask` |
| `salary_visibility` | `show | mask | hide` | `hide` |
| `updated_at` | `timestamptz` | 当前时间 |

- RLS 开启；`anon`、`authenticated` 只允许 `SELECT`，没有客户端写策略。写入仅由站主经 Supabase 控制台或服务端密钥完成。
- 客户端只使用 Supabase publishable key；`secret key`、`service_role` 永不进入前端、Git 仓库变量构建出的公开 bundle 或公开日志。V1 的 Edge Function 使用 Supabase 服务端运行环境提供的密钥，不依赖外部 GitHub token。
- 读取失败或值不合法时，主题使用内置安全默认值；联系方式读取失败时 **fail closed**，不渲染任何敏感字段。

### 3.6 Theme system

- 主题不是重复的整站 CSS 或整页复制。使用一个内容模型、共享基础组件、3 个布局主题和各自的设计令牌。
- 主题注册表至少包含 `id`、中文标签、布局组件和可用明暗模式；渲染时只接受注册表内的固定 ID，不把设置值直接注入 HTML 或样式字符串。
- 根元素上应用 `data-theme` 与 `data-color-mode`，并提供 `color-scheme`。所有颜色、间距、字体等使用语义化 CSS 变量。
- 首次访问使用 Supabase 返回的已启用主题和默认模式；访客选择后写入 `localStorage`，刷新后保持。
- 本地保存的主题若已被停用，回退到当前默认主题；默认主题非法时按 `classic → modern → minimal` 选择第一个已启用主题；最后回退 `classic`。
- 切换控件必须是真实 `<button>`，可键盘操作、有可见焦点和选中状态（例如 `aria-pressed`）。明暗切换不改变已选风格，风格切换不改变已选明暗。
- V1 只有“亮/暗”两个明确选项，不增加“跟随系统”。
- 首屏避免明显闪烁：在 Vue 挂载前用内联启动脚本读取本地偏好并设置根属性；随后异步读取 Supabase 设置并解析默认值。

### 3.7 Visibility and Edge Function

新增公开只读 Edge Function `public-sensitive`：

- 输入不接受客户端指定的完整值、任意字段列表或 visibility 模式；服务端从 `site_settings` 读取策略，并用服务端凭据读取 `resume_private.sensitive_content`。
- 不依赖 GitHub API 或 GitHub PAT；读取的是 Supabase 内的受保护表。
- 按字段生成响应：
  - `show`：返回完整值，只有此时前端可创建 `mailto:` / `tel:` 链接；
  - `mask`：只返回打码结果，不返回原值、原值的子串、完整链接或可逆编码；
  - `hide`：字段完全不出现在响应与 DOM 中。
- 打码默认：邮箱保留首字符与域名（如 `a***@example.com`）；手机号保留国家码与末 4 位；薪资不返回原始数字。实际字符串可由实现固定，但测试必须证明原始敏感值不在响应或 DOM 中。
- 不在日志、错误响应、缓存键或监控中记录敏感值；数据库读取失败、payload 校验失败或设置异常时返回通用错误并 fail closed。
- 应用层拒绝白名单外 Origin（生产站点和明确的本地开发来源）；Supabase 托管/本地网关仍可能自行应答预检并附加通配 `Access-Control-Allow-Origin`，因此不把 CORS 当授权。机密性边界是受保护表加服务端过滤，匿名请求只会得到配置允许显示或打码的值。响应缓存不得让已设为 `hide` 的字段继续被旧缓存返回。
- 只做公开只读，不提供管理员写入接口；写接口留到 V2 并必须单独验证管理员身份。

### 3.8 Deployment

- 仓库保持当前可见性即可；GitHub Pages 使用 GitHub Actions 发布，来源为构建产物而非直接发布源码分支。
- `.github/workflows/deploy.yml` 在 `main` push 和手动触发时：
  1. 安装锁定版本的依赖；
  2. 校验内容、类型、单元测试与构建；
  3. 运行 `scan-dist`；
  4. 上传 `dist/` 并部署 Pages。
- 工作流权限最小化：`contents: read`、`pages: write`、`id-token: write`；使用 GitHub 内置部署令牌，不把 GitHub PAT 放入 Actions 构建环境。
- `VITE_SUPABASE_URL`、`VITE_SUPABASE_PUBLISHABLE_KEY` 是公开配置：可放仓库 Actions variables 或提交的公开配置；`.env.local` 和任何真实密钥文件加入 `.gitignore`。提交 `.env.example` 仅含占位符。
- 公开构建不需要任何 Supabase secret key；该密钥只由 Edge Function 的运行环境使用。
- 旧的 Pillar CSS/SCSS、无关 Bootstrap JS、测试与主题副本在新版本验收通过后移除，不继续随站点发布。
- Vite 使用站点根路径（用户站为 `/`），不需要后端路由 fallback；V1 是单页静态展示，不引入前端路由。

### 3.9 V2 boundary — online editing, deferred

V1 不实现登录或编辑界面，但未来路径确定为：

1. 管理员使用 Supabase Auth 登录，采用仅允许站主账户的访问策略；不开放公开注册。
2. 编辑请求进入独立 Edge Function；函数验证管理员 JWT 与明确用户 ID/角色，再校验内容 schema 与大小。
3. 该函数在服务端持有 GitHub 写 PAT，或改用 GitHub App 的短期安装令牌；凭据不返回浏览器，只用于把**公开内容**提交到仓库。
4. 使用 GitHub Contents API 或 Git Data API 更新公开内容；更新需要校验当前文件 SHA，冲突时拒绝并提示刷新。
5. **敏感字段**由同一受信任写入口更新到 `resume_private.sensitive_content`，使用服务端密钥，不接受浏览器直接写表。公开内容在 GitHub、敏感内容在 Supabase，属于两套持久化；V2 规格必须明确两步写入的失败恢复、顺序和可重试性，不能宣称天然原子。
6. 提交到 `main` 还是创建 PR 再合并，以及是否直接发布，留到 V2 规格决定；V1 不预设“无需审核直接上生产”。
7. 登录 token 的生命周期和存储方案在 V2 安全规格中确认；V1 不加入认证依赖。

## 4. Tech Stack

- Vue 3 + Vite + TypeScript
- `@supabase/supabase-js`：前端只读取公开设置；Edge Function 使用 Supabase 服务端 SDK 或 `fetch`
- Zod：公开内容与敏感载荷的运行时结构校验
- CSS 自定义属性 + Vue SFC 样式；不引入大型 UI 组件库
- 本地字体和本地 SVG 图标；移除 Google Fonts 与 Font Awesome JS CDN 依赖
- pnpm 11.21.0（由 Corepack 或固定版本管理）
- Vitest + Vue Test Utils、Playwright、axe-core
- GitHub Actions + GitHub Pages、Supabase migrations + Edge Functions

V1 不引入 Pinia、Vue Router、SSR、Nuxt 或自建 Node 服务。状态规模不足以证明这些抽象的收益。

## 5. Commands

以下为规格约定，实施时写入 `package.json` 的脚本并保持可用：

```text
安装：       pnpm install --frozen-lockfile
开发：       pnpm dev
内容校验：   pnpm validate:content
类型检查：   pnpm typecheck
Lint：       pnpm lint
单元测试：   pnpm test
端到端测试： pnpm test:e2e
构建：       pnpm build
产物扫描：   pnpm scan:dist
本地预览：   pnpm preview
```

`pnpm build` 必须依次执行内容校验、类型检查和 Vite 构建；`scan-dist` 单独可运行且由 CI 强制执行。Edge Function 的部署和本地运行方式在实施时以 Supabase CLI 固定，命令写进 README，不在前端构建中混入服务端密钥。

## 6. Project Structure

```text
content/
  resume.json                         公开简历事实来源
public/
  images/                             头像等公开图片
src/
  main.ts
  App.vue
  content/
    resume.schema.ts                  内容类型与 Zod schema
    loadResume.ts                     仅导入公开内容
  themes/
    registry.ts                       主题固定注册表
    classic/ClassicResume.vue
    modern/ModernResume.vue
    minimal/MinimalResume.vue
    tokens.css                        三套主题的明暗令牌
  components/
    ThemeSwitcher.vue
    ColorModeToggle.vue
    ContactChannel.vue
  lib/
    supabase.ts                       只用 publishable key
    settings.ts                       读取、校验、失败回退
    preferences.ts                    localStorage 读写
    themeResolver.ts                  默认值、停用与非法值解析
    sensitive.ts                     Edge Function 客户端，仅消费已过滤结果
  assets/fonts/                       自托管字体
supabase/
  migrations/*.sql                    site_settings、受保护 schema/表、RLS；无真实敏感值
  functions/public-sensitive/         V1 唯一新增 Edge Function
scripts/
  validate-content.ts
  scan-dist.ts
tests/
  unit/
  e2e/
.github/workflows/deploy.yml
.env.example
spec/SPEC-vue-supabase-v1.md
```

## 7. Code Style

- Vue 组件使用 `<script setup lang="ts">`；props/emits 明确类型，不用 `any` 绕过校验。
- 主题只通过注册表 ID 选择；不在模板里拼接未校验的 CSS 类名或样式。
- 简历文本用 Vue 插值渲染；禁止对内容使用 `v-html`。
- 外部数据先经过 schema/枚举校验，再进入 UI。
- 样式优先局部 scoped CSS 和语义化 token；不新增全局工具类覆盖来修补主题差异。

代表性代码形态：

```ts
export type ThemeId = 'classic' | 'modern' | 'minimal'
export type ColorMode = 'light' | 'dark'

export interface ThemeDefinition {
  id: ThemeId
  label: string
  component: Component
}
```

## 8. Testing Strategy

### Unit

- 公开内容 schema：缺字段、非法日期/链接、未知 `schemaVersion`、重复经历 ID 时失败。
- 敏感数据 schema：允许的字段集合、薪资关联的经历 ID、缺失/非法 payload；真实值不进入夹具。
- 主题解析：默认值、已保存值、主题被停用、非法设置、Supabase 读取失败。
- 本地偏好：合法值持久化，损坏/未知值被丢弃并回退。
- Edge Function 的过滤与打码纯函数：`show / mask / hide`，以及私密值不出现在 mask/hide 输出中的性质测试。

### Component and E2E

- 3 套主题 × 2 种明暗均能渲染；切换后根属性、实际样式和本地持久化均正确。
- 320、360、390、414、768、1440px 视口下无横向溢出（重点回归现网站长技能串问题）。
- 控件可 Tab 到达、Enter/Space 激活、焦点可见；无 JS 运行时错误；无第三方网络依赖。
- 规则集至少包含 WCAG 2.2 AA 的 axe-core 自动扫描；人工确认文本对比度、状态语义与移动端可读性，不把自动扫描当作完整认证。
- 模拟 Edge Function 的三种模式：`show` 有完整值；`mask` 的响应和 DOM 均无原值；`hide` 不产生该字段的 DOM；函数错误时不显示明文。

### Security and build verification

- `scan-dist`：扫描可疑密钥前缀、服务端环境变量名与禁止进入前端的模块标记，命中即失败；测试用 canary 只放在假 Edge 响应中，验证不会进入 bundle 或生产数据。
- 检查 Actions 日志和部署产物没有 `SUPABASE_SECRET_KEY`、`service_role` 或任何真实敏感值；V1 构建环境不配置能读取 `resume_private` 的凭据。
- Supabase 集成测试：
  - 匿名/发布密钥能 `SELECT public.site_settings`，但不能 INSERT/UPDATE/DELETE；
  - `anon`、`authenticated` 无法访问 `resume_private.sensitive_content`（schema 未暴露且权限被拒绝）；
  - Edge Function 在 `hide` 下不返回任何可用于恢复原值的字段，在 `mask` 下不返回原值；
  - 数据库错误或非法 payload 时 fail closed。
- 测试用本地或独立测试项目，不对生产设置或真实敏感数据做破坏性修改。真实值录入是部署后的人工步骤，不写入迁移或测试报告。

### Definition of Done

- 内容校验、类型检查、Lint、单元测试、E2E、构建、`scan-dist` 全通过。
- 关键用户路径在真实浏览器中验证：首次进入、接受 Supabase 默认值、手动切换主题与明暗、刷新保持、停用主题回退、联系方式三态。
- 线上或预览部署地址可访问，GitHub Pages 为 HTTPS，控制台无错误。
- README 说明本地启动、内容修改、Supabase 设置与敏感数据录入、Edge Function 部署、秘密配置位置和回滚方式；不写任何真实密钥或真实敏感值。

## 9. Boundaries

### Always

- 在提交前运行内容校验、相关测试、构建和 `scan-dist`。
- 所有外部输入（内容文件、API 响应、本地存储、未来编辑请求）先校验再使用。
- 由服务端决定敏感字段的可见性；前端只渲染服务端返回或当前允许展示的值。
- 所有外部请求使用 HTTPS；Edge Function 错误信息通用化，不记录秘密或敏感值。
- 公开可见内容的修改保持事实真实、可验证；不编造指标、技术栈或经历。

### Ask first

- 修改 Supabase 表结构、RLS、schema 暴露、认证流程、函数权限或环境变量管理方式。
- 新增需要仓库写权限的集成、第三方服务或跨域来源。
- 将任何目前归为敏感的字段变成公开内容或提交到公开构建产物。
- 对现有履历事实做超出文字优化的改动，或删除整段经历。
- 改写 Git 历史、强制推送或删除旧主题文件之外的既有资料。

### Never

- 把 GitHub PAT、Supabase secret/service_role key、密钥或其他凭证写入源码、公开变量、日志或前端 bundle。
- 让 Vue 前端持有 GitHub 写凭证或 Supabase 服务端密钥，或用前端打码/隐藏代替真正的访问边界。
- 让 `anon` 或普通登录用户直接写入 `site_settings`，或直接读取 `resume_private.sensitive_content`。
- 把真实薪资、手机号、邮箱写入仓库文件、migration、seed、测试快照、错误信息或公开日志。
- 为文案优化编造业绩数字、客户名称或技术经历。

## 10. Success Criteria

1. 主域名继续提供 HTTPS 静态站点；构建与部署全部由 GitHub Actions 完成，无自建常驻服务器。
2. 公开简历正文只来自 `content/resume.json`；头像和静态资源均来自仓库；旧的未使用模板资源不再发布。
3. Supabase `site_settings` 的合法修改无需重建即可影响下一次页面加载；其公开可读、匿名不可写。
4. 经典、现代、极简 3 套主题均支持亮/暗，按钮可切换、可键盘操作、刷新保持，并有符合要求的对比度与响应式布局。
5. 邮箱、手机、薪资可按字段配置为显示、打码、隐藏；在 `mask`/`hide` 下，公开 API 响应、DOM、HTML、JS bundle 和网络资源中都不含原始完整值。未授权时 `show` 也不会因客户端参数被强制开启。
6. 敏感原值只存 Supabase 受保护表；仓库内容与新提交、迁移种子、测试夹具、公开构建和 CI 日志都不含真实敏感值；公开构建没有读取原始值的凭据。
7. 可见文案以 Python 高级开发 / AI 应用为主线；明显错链、时间线冲突、错位职责与非技术性错误得到修正，修改稿保留真实事实。
8. 所有质量命令通过，并在桌面与移动端真实浏览器验证；仓库中没有任何真实密钥。
9. V2 的在线编辑边界在文档和结构中可识别，但 V1 不暴露未认证的写入端点或假编辑功能。

## 11. Out of Scope — Deferred

- 在线编辑表单、管理后台、管理员登录界面和 GitHub 提交按钮：V2。
- 访客主题偏好的跨设备持久化或匿名账户：需要单独隐私评估。
- 字段级加密与密钥轮换：当前依赖 Supabase 的访问控制与服务端边界；如需更强保护，另立增量规格。
- 清除旧 Git 历史中的手机号、邮箱和薪资文本；需要单独决定是否重写历史。
- 多于三套的主题、用户自定义主题、主题编辑器。
- 国际化/多语言切换、文章/博客、评论、访问统计、CMS。
- 自建服务器、SSR、动态路由、React/Vue 之外的框架迁移。

## 12. Open Questions for Approval

如无异议，以下作为初始值随规格一起确认：

1. 初始设置：`classic / light`，三套主题全部启用，`email = show`、`phone = mask`、`salary = hide`。
2. 打码格式采用上文默认（保留邮箱首字符与域名、手机号国家码与末四位、薪资不返回数字）。
3. V2 的登录方式、GitHub 写入用 PAT 还是 GitHub App、以及直接提交 `main` 还是生成 PR，留到 V2 规格再决定；V1 不实现。

## 13. References

- GitHub Docs — Creating a GitHub Pages site：https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- Supabase Docs — API keys（publishable 与 secret key 的使用位置）：https://supabase.com/docs/guides/getting-started/api-keys
- Supabase Docs — Environment variables / Edge Function secrets：https://supabase.com/docs/guides/functions/secrets
- Supabase Docs — Row Level Security：https://supabase.com/docs/guides/database/postgres/row-level-security
- GitHub Docs — REST API endpoints for repository contents（更新文件需要 SHA）：https://docs.github.com/rest/repos/contents

## 14. V1 Verification Record — 2026-12-26

All local checks below were run on branch `feature/vue-supabase-v1`; production checks were run after PR #1 was merged to `main`.

| Success criterion | Result | Evidence |
|---|---|---|
| 1. HTTPS static site / GitHub Actions / no server | Verified in production | PR #1 merged to `main` as `b01158a`; workflow run https://github.com/hifei89/hifei89.github.io/actions/runs/51897974519 completed successfully (Quality gates + Deploy GitHub Pages). `https://hifei89.github.io/` served the new bundle and production settings. |
| 2. Public text from `content/resume.json`; old assets gone | Verified | `pnpm validate:content`; legacy `static/` and duplicate root favicon removed; no remaining references. |
| 3. Supabase settings public-read / anon-write denied / no rebuild | Verified locally | `pnpm test:supabase:settings`: anon and authenticated read, all writes blocked; a real local settings update changed the browser theme on reload without rebuilding. |
| 4. Three themes × two modes, accessible and responsive | Verified | 89 Playwright tests passed, including 36 viewport combinations (3 themes × 2 modes × 6 widths), 6 public axe scans, 6 additional axe scans with shown sensitive fields, keyboard Enter/Space and 200% text-size checks. |
| 5. show / mask / hide at API, DOM and bundle boundaries | Verified | Pure policy unit tests, local Edge Function runtime test, Playwright mocked plus real local-stack integration; masked/hidden raw values absent; Edge Function missing/invalid data returns generic 503. |
| 6. Sensitive values only in protected Supabase storage | Verified | `resume_private.sensitive_content` not exposed through the API schema; only `service_role` can execute `get_sensitive_content`; seed/migrations/tests contain fixture data only; `scan-dist` passed, including a forbidden-value run with the legacy contact/salary canaries. |
| 7. CV copy refocused and fact-checked | Verified by previous explicit owner decisions | Owner confirmed the `2015.05–2020.08` Inspur Cloud range; copy rewritten around Python / AI application work; no salary, phone or email in public content. |
| 8. Quality commands pass; no real keys | Verified | `pnpm install --frozen-lockfile`, `validate:content`, `lint`, `typecheck`, `test` (54 tests), `build`, `scan:dist`, `pnpm audit --audit-level high` (no high/critical; 3 moderate reported), and all three local Supabase integration scripts passed. |
| 9. V2 boundary remains closed | Verified | Only the public read-only `public-sensitive` function exists; no admin UI, auth flow or repository write path was added. |

Production deployment completed: migrations applied to Supabase project `civykmbfghlzkqervkhk`; `public-sensitive` deployed with JWT verification disabled; GitHub Actions variables and Pages source configured; synthetic remote `show / mask / hide` checks passed and the synthetic row/settings were cleaned up; live browser checks confirmed Supabase default theme/mode application, theme switching, persistence, no horizontal overflow, and empty sensitive sections while the protected table is empty.

Remaining owner-side step: insert real email, phone and salary values into `resume_private.sensitive_content` through the Supabase dashboard using the template in `docs/SECURITY.md`. Until that is done, `public-sensitive` deliberately returns `503 unavailable` and the page shows no contact or compensation fields.
