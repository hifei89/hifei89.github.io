# Implementation Plan: Vue + Supabase Resume — V1

Source spec: `spec/SPEC-vue-supabase-v1.md`

## Overview

把现有 Pillar 静态简历页替换为 Vue 3 + Vite + TypeScript 的静态站点，保留 GitHub Pages 托管。公开内容收口为 `content/resume.json`；主题系统提供经典、现代、极简三套布局及各自亮暗模式；Supabase 保存站点级设置与受保护的敏感字段，公开页面通过只读 Edge Function 获取经过服务端过滤的联系方式与薪资。V1 只交付阅读版，在线编辑与 GitHub 写入留到 V2。

## Architecture Decisions

- **公开与敏感数据分离**：公开正文只在 `content/resume.json`；邮箱、手机号、薪资只在 Supabase `resume_private.sensitive_content`。公开构建不需要、也不会获得可读取该表的密钥。
- **主题用布局组件 + 语义令牌实现**：数据模型保持一致，经典/现代/极简各自是独立布局 SFC，不通过复制整页 HTML 或互相覆盖全局 CSS 实现。
- **设置和敏感数据读取走两条通道**：公开设置直接由 `@supabase/supabase-js` 以 publishable key 读取；敏感数据只由 `public-sensitive` Edge Function 返回已过滤结果。
- **静态站点不引入 Pinia、Vue Router、SSR 或自建服务**：当前只有单页展示与少量全局 UI 状态，Vue 组合式状态和原生 `localStorage` 足够。
- **DOM 安全默认**：敏感字段在 `hide` 时不存在于响应和 DOM，`mask` 时没有原值、原值子串或可逆编码；不使用前端伪装来充当安全边界。
- **公开内容与敏感数据的编辑保持解耦**：V2 可让同一受信任后台分别更新 GitHub 文件和 Supabase 表；V1 不实现任何写接口，也不把两个系统的写入描述为天然原子。
- **仓库可见性不参与设计**：敏感数据不进入仓库；Pages 仍是公开站点。旧历史中的已公开联系方式不会由本次升级自动撤回。

## Task List

### Phase 1 — Vue 基础与首个可看的经典阅读版

- [ ] Task 1: 搭建 Vue 3 + Vite + TypeScript 构建基线
- [ ] Task 2: 加入 lint、格式与单元测试基线
- [ ] Task 3: 迁移并优化公开简历内容，建立 Zod 校验
- [ ] Task 4: 实现经典主题与共享简历组件

### Checkpoint A — 首个可用页面

- [ ] `pnpm dev`、`pnpm typecheck`、`pnpm build`、`pnpm test` 通过
- [ ] 经典主题可用真实简历内容渲染，无控制台错误
- [ ] 320–1440px 无横向溢出，基本键盘/语义检查通过

### Phase 2 — 主题体系

- [ ] Task 5: 实现主题/偏好纯逻辑与单元测试
- [ ] Task 6: 接入主题切换、亮暗切换、本地持久化与首屏启动
- [ ] Task 7: 实现现代主题（亮/暗）
- [ ] Task 8: 实现极简主题（亮/暗）并完成跨主题响应式与无障碍回归

### Checkpoint B — 三套风格可用

- [ ] 3 套风格 × 2 种明暗全部可渲染、可切换、可刷新保持
- [ ] axe-core 自动扫描无 serious/critical 问题，人工键盘与对比度检查通过
- [ ] 所有约定视口无横向溢出

### Phase 3 — Supabase 公开设置

- [ ] Task 9: 建立 `site_settings` migration、RLS 与种子
- [ ] Task 10: 前端读取 Supabase 设置并完成默认值/回退逻辑

### Checkpoint C — 设置生效

- [ ] 匿名可读设置、不可写；测试可用本地 Supabase 验证 RLS
- [ ] 修改默认主题、默认明暗或停用主题后，下一次页面加载生效且无需重建
- [ ] Supabase 不可用时使用安全内置默认值

### Phase 4 — 受保护敏感数据

- [ ] Task 11: 建立受保护的敏感数据 schema/表与权限
- [ ] Task 12: 实现 `public-sensitive` Edge Function 与三态测试
- [ ] Task 13: 前端接入联系人/薪资展示，完成 show/mask/hide 与失败关闭验证

### Checkpoint D — 敏感信息边界成立

- [ ] 匿名/普通登录角色不能读取受保护表
- [ ] Edge Function 只输出了配置允许的内容；`mask`/`hide` 下响应和 DOM 无原值
- [ ] `scan-dist` 通过，公开 bundle 不含真实敏感值和任何服务端密钥

### Phase 5 — 部署、清理与完成

- [ ] Task 14: 添加 GitHub Actions Pages 部署工作流与环境文档
- [ ] Task 15: 清理旧模板资产并完善 README/运维说明
- [ ] Task 16: 执行最终验证矩阵、记录未完成的外部配置并关闭 V1

### Checkpoint E — Complete

- [ ] 规格第 10 节的全部成功标准有可复核证据
- [ ] 真实线上/预览验证结果与未验证项被明确区分
- [ ] 工作区无未提交改动，V2 仍明确处于未实现边界

## Verification Matrix

| 层级 | 命令 | 主要覆盖 |
|---|---|---|
| 内容 | `pnpm validate:content` | 公开 JSON 结构、稳定 ID、无敏感字段 |
| 静态 | `pnpm typecheck`、`pnpm lint` | 类型与代码规范 |
| 单元 | `pnpm test` | 内容/设置解析、主题解析、偏好、过滤与打码纯逻辑 |
| 浏览器 | `pnpm test:e2e` | 3×2 主题、响应式、无障碍、设置回退、联系方式三态 |
| 构建 | `pnpm build` | 可部署静态产物 |
| 安全扫描 | `pnpm scan:dist` | 服务端密钥/敏感 canary 不进入公开产物 |
| 集成 | 本地 Supabase（Docker）+ 独立测试项目 | RLS、权限、Edge Function 输入输出 |
| 线上 | GitHub Pages 部署后浏览器检查 | HTTPS、资源加载、生产环境变量 |

## Risks and Mitigations

| 风险 | 影响 | 缓解 |
|---|---|---|
| 旧简历存在无法自行判定的事实冲突（尤其浪潮云结束时间） | 高：优化文案可能写错经历 | Task 3 开始前向站主核对；未确认前不猜测；明显错链与错位职责单独处理 |
| Supabase 真实项目尚未配置 | 中：真实 RLS/Edge Function 集成可能延后 | 先用本地 Supabase（Docker 已可用）与 mock 测试；真实环境由站主配置，未验证项明确记录 |
| Supabase Edge Function 本地运行需要 Supabase CLI/Deno 工具 | 中：环境搭建耗时 | Task 9/12 固定 CLI 版本并在 README 记录命令；纯逻辑用 Vitest，函数本体用本地函数运行时验证 |
| 三套主题造成 CSS 分叉和维护膨胀 | 中：视觉与可访问性回归成本 | 独立布局 SFC、共享组件与语义 token；每种主题设自动截图与对比度/溢出检查 |
| 首屏主题默认值异步加载造成闪烁 | 低：体验与无障碍 | 内联首屏脚本 + 内置 fallback；Task 6 专门测试 |
| 公开构建意外包含敏感值或密钥 | 高：直接泄露 | 敏感值不进仓库；构建环境不提供服务端凭据；`scan-dist` 与 canary 测试阻断 |
| V2 两次写入（GitHub 与 Supabase）可能部分成功 | 中：V2 一致性问题 | V1 明确不实现；V2 规格定义失败恢复、幂等和重试后再启用写入口 |
| 旧 Git 历史仍可读旧联系方式 | 中：隐私残余 | 记录为已知边界；是否重写历史需单独批准，不在本轮自动执行 |

## External Dependencies

- 站主提供真实 Supabase 项目的 URL 与 publishable key，写入本地 `.env.local` 或 GitHub Actions variables；**不要**把密钥发到对话中。
- 站主在 Supabase 控制台录入真实敏感字段；仓库 migration/seed 不含真实值。
- 最终上线需要把提交推送到 GitHub `main` 并启用 GitHub Pages Actions 部署；本地实现与自动化验证不依赖真实账户密钥。
- Edge Function 的部署使用站主登录的 Supabase CLI；CI 只构建静态前端，不部署函数。

## Parallelization

- 无必须并行项；按任务编号顺序执行最稳。
- Task 7 与 Task 8 在 Task 6 完成后可按主题目录隔离并行，但由同一代理顺序实现更容易保持视觉与测试一致。
- 数据库（Task 9、11）与主题（Task 7、8）技术独立，但为保持每次只推进一个小增量，仍按纵向切片顺序执行。

## Open Questions

1. **浪潮云（2015.05 开始）经历的结束时间是否应为 2020.08？** 原文为“至今”，并与之后的 2020.08、2022.02、2023.02 三段经历重叠。Task 3 前需确认；不会自行编造。
2. 真实 Supabase 项目与 GitHub Pages Actions 是否已准备好在 Task 9/14 时使用？若尚未配置，可先完成代码与本地验证，但最终在线验收需站主完成账户侧配置。

