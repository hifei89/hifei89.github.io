# ADR-002: 主题注册表、布局组件与语义令牌

## Status

Accepted — 2026-12-26

## Context

站点需要 3 套明显不同的风格，每套支持亮色与暗色模式；访客的选择保存在浏览器，站点默认值来自 Supabase。若继续复制整站 CSS，主题数量增长后会很难保持可访问性与一致性。

## Decision

- 使用一个强类型的主题注册表，只接受 `classic | modern | minimal` 和 `light | dark`。
- 每套主题拥有自己的 Vue 布局 SFC 与局部样式作用域；共享日期、技能标签、联系方式和薪资组件。
- 颜色通过 `data-theme`、`data-color-mode` 与语义 CSS 变量切换；不支持把外部字符串直接拼成 CSS 或 HTML。
- 访客偏好只存 `localStorage`；偏好解析器负责处理非法、停用和缺失主题的回退。
- 首屏在 Vue 挂载前由 `index.html` 内联脚本应用本地偏好，减少主题闪烁。
- 字体使用本地 npm 包（Manrope、Newsreader），不依赖第三方字体或图标 CDN。

## Alternatives Considered

### 保留 Pillar 的六套配色 CSS
Rejected. 它们主要是配色变量差异，不是六套不同风格，且整包 Bootstrap 与重复模板降低可维护性。

### 一个通用模板 + 大量条件 class
Rejected. Classic 的深色页眉、Modern 的侧栏、Minimal 的居中衬线报头差异大，条件模板会难以阅读。

### 引入 UI 组件库或主题框架
Rejected. 单页展示的交互只有几个按钮，依赖成本大于收益。

## Consequences

- 主题选择、回退和持久化有纯函数单元测试，布局由浏览器矩阵回归。
- 每套主题的样式独立演化，但要共享数据模型与语义 token，避免重复业务逻辑。
- 新增主题需要同时扩展注册表、布局、亮暗 token、无障碍与响应式测试。
