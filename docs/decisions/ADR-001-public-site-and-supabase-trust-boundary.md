# ADR-001: 公开静态站点与 Supabase 信任边界

## Status

Accepted — 2026-12-26

## Context

简历站需要继续使用 GitHub Pages，不维护自建服务器。公开简历正文适合放进 Git 文件；站点外观默认值需要上线后可调；手机号、邮箱和薪资需要按配置显示、打码或隐藏，而且不能因前端代码、公开构建产物或浏览器配置而泄露。

## Decision

- 公开简历正文放在 `content/resume.json`，构建为静态资源。
- 可即时调整的站点外观与可见性设置放在 `public.site_settings`，允许匿名 `SELECT`，不授予客户端写权限。
- 敏感字段放在不对外暴露的 `resume_private.sensitive_content`。客户端不能直接通过 PostgREST 访问它。
- `public.get_sensitive_content()` 是唯一读取桥接，使用固定空 `search_path` 的 `security definer` SQL 函数，只向 `service_role` 授予执行权。
- `public-sensitive` Edge Function 在服务端读取设置和受保护载荷，执行 `show / mask / hide` 过滤后，仅返回过滤结果。
- 前端只使用 Supabase publishable key；secret/service-role key 只存在服务端运行环境。V1 不需要 GitHub PAT。

## Alternatives Considered

### 在 Vue 前端持有 GitHub 写凭证
Rejected. 任何进入 Vite bundle 的 token 都可被访客读取。

### 把敏感字段放进仓库并按字段加密，密钥放前端
Rejected. 前端必须能解密，等于没有对访客保密。

### 把敏感字段放进受保护表但仍让前端直接读库并打码
Rejected. 原始值仍可被浏览器拿到，打码只是显示效果。

### 自建后端代理
Rejected. 超出“无服务器、低维护”的目标；Supabase Edge Function 已提供受信任的服务端执行点。

## Consequences

- V1 静态部署不需要秘密环境变量或 GitHub PAT；V2 的写路径必须另立规格。
- Supabase 网关可能为 Edge Function 附加通配 CORS 头，因此不能把 CORS 当授权。数据保密依赖受保护表、权限、只执行于服务端的读桥以及服务端可见性过滤。
- 设置配置为 `show` 后信息就是公开的；之后改为 `hide` 不能撤回已被复制的内容。
- 旧的 Git 提交历史仍有早期公开的联系方式和薪资文本，本决定不自动重写历史。

## References

- `spec/SPEC-vue-supabase-v1.md`
- `docs/SECURITY.md`
