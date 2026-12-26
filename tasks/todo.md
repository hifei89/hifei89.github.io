# V1 Task List

Source spec: `spec/SPEC-vue-supabase-v1.md`
Plan: `tasks/plan.md`

## Task 1: 搭建 Vue 3 + Vite + TypeScript 构建基线

**Description:** In the existing repository root, replace the legacy single-file entry with a minimal Vue 3 + Vite + TypeScript application shell, pin Node/pnpm expectations, and establish build/dev scripts. Preserve all old files until the new UI passes its later cleanup task.

**Acceptance criteria:**
- [x] `index.html` loads the Vue entry through Vite; the app mounts without console errors.
- [x] TypeScript checking and production build work with strict settings.
- [x] `pnpm-lock.yaml` is committed; `.gitignore` excludes dependencies, build output, local env files, and test artifacts.
- [x] No secret or real sensitive resume value is added.

**Verification:**
- [x] `pnpm install --frozen-lockfile`
- [x] `pnpm typecheck`
- [x] `pnpm build`
- [x] `pnpm preview` manual load

**Dependencies:** None

**Files likely touched:** `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/App.vue`, `.gitignore`

**Estimated scope:** M — configuration-heavy; each file is small

## Task 2: 加入 lint、格式与单元测试基线

**Description:** Add a minimal ESLint setup suitable for Vue + TypeScript, Vitest with one meaningful smoke test, and package scripts used by the rest of the plan. Avoid a large lint plugin matrix.

**Acceptance criteria:**
- [x] `pnpm lint` checks `.ts` and `.vue` files and passes.
- [x] `pnpm test` runs Vitest in non-watch mode with at least one passing test.
- [x] Scripts for `validate:content`, `test:e2e`, `scan:dist` are either implemented or fail clearly until their tasks add them; they are not silently no-ops.

**Verification:**
- [x] `pnpm lint`
- [x] `pnpm test`

**Dependencies:** Task 1

**Files likely touched:** `eslint.config.*`, `vitest.config.ts`, `tests/unit/smoke.test.ts`, `package.json`

**Estimated scope:** S

## Task 3: 迁移并优化公开简历内容，建立 Zod 校验

**Description:** Move the public resume content out of the legacy HTML into `content/resume.json`, restructure it for the three themes, and rewrite it around Python senior development / AI application work without inventing facts. Remove email, phone, and salary values entirely. Add a Zod schema and validation script, plus tests for invalid content. Confirm the conflicting Inspur Cloud end date with the owner before finalizing that field.

**Acceptance criteria:**
- [x] `content/resume.json` holds all public resume sections and stable experience IDs.
- [x] No phone number, email address, or salary amount is present in tracked public content.
- [x] Visible copy has a clear Python/AI focus, fixes unambiguous wrong links/terminology/copy-paste residue, and does not fabricate facts.
- [x] Zod rejects missing fields, invalid dates/URLs, unknown schema version, and duplicate experience IDs.
- [x] The real Inspur Cloud date is not guessed; owner-confirmed value is recorded in content or the task remains blocked on that question.

**Verification:**
- [x] `pnpm validate:content`
- [x] `pnpm test -- tests/unit/content-schema.test.ts`
- [x] Manual content review against the source page and owner confirmation

**Dependencies:** Task 1, Task 2

**Files likely touched:** `content/resume.json`, `src/content/resume.schema.ts`, `scripts/validate-content.ts`, `tests/unit/content-schema.test.ts`, `package.json`

**Estimated scope:** M

## Task 4: 实现经典主题与共享简历组件

**Description:** Build the first complete readable slice: load the public content, render a shared semantic resume structure, and present it through the Classic layout with its initial light tokens. Add Playwright smoke coverage for the real page. Sensitivity features and theme switching are not included yet.

**Acceptance criteria:**
- [x] All public sections from `content/resume.json` render in a clear hierarchy with one `<h1>` and sensible landmarks/headings.
- [x] Classic desktop and mobile layouts are readable, no horizontal overflow at 320–430px and 768/1440px.
- [x] No raw HTML injection is used for content; there are no console errors.
- [x] Basic keyboard focus and semantic list/heading structure are checked.

**Verification:**
- [x] `pnpm typecheck`, `pnpm test`, `pnpm build`
- [x] `pnpm test:e2e -- tests/e2e/classic.spec.ts`
- [x] Manual browser check at 320/390/768/1440

**Dependencies:** Task 3

**Files likely touched:** `src/App.vue`, `src/themes/classic/ClassicResume.vue`, `src/components/*`, `src/assets/styles/*`, `tests/e2e/classic.spec.ts`, `playwright.config.ts`

**Estimated scope:** M

## Checkpoint: After Tasks 1–4

- [x] Install, lint, unit tests, typecheck and build pass.
- [x] Classic public resume renders real content with no console errors.
- [x] Responsive smoke tests pass at 320, 390, 768 and 1440px.
- [x] Review the rendered Classic page before proceeding.

## Task 5: 实现主题/偏好纯逻辑与单元测试

**Description:** Add framework-light theme metadata, valid IDs, localStorage preference read/write with validation, and the resolver that chooses saved preference or allowed default. Keep layout components out of the pure resolver.

**Acceptance criteria:**
- [x] Supported IDs are exactly `classic`, `modern`, `minimal`, and color modes `light`, `dark`.
- [x] Saved theme/mode persist; corrupted or unknown storage values are ignored and cleared or overwritten safely.
- [x] Disabled saved theme falls back according to the spec; invalid settings fall back deterministically.
- [x] Tests cover default, saved, disabled, invalid, storage-error/failure cases.

**Verification:**
- [x] `pnpm test -- tests/unit/theme-resolver.test.ts tests/unit/preferences.test.ts`
- [x] `pnpm typecheck`

**Dependencies:** Task 4

**Files likely touched:** `src/themes/registry.ts`, `src/lib/preferences.ts`, `src/lib/themeResolver.ts`, `tests/unit/theme-resolver.test.ts`, `tests/unit/preferences.test.ts`

**Estimated scope:** M

## Task 6: 接入主题切换、亮暗切换、本地持久化与首屏启动

**Description:** Wire the resolver into the app, apply `data-theme`/`data-color-mode` and color-scheme, add accessible theme and color-mode buttons, complete Classic light/dark tokens, and install the pre-Vue inline boot script to avoid a visible theme flash. Use built-in defaults until Task 10 connects Supabase.

**Acceptance criteria:**
- [x] Classic renders both light and dark with AA text contrast.
- [x] Theme and mode buttons are real buttons, keyboard-operable, have accessible labels and pressed state; switching is immediate.
- [x] Refresh preserves visitor choice; stored choice is only localStorage.
- [x] No uncaught errors when localStorage is unavailable; initial theme applies before content appears.

**Verification:**
- [x] `pnpm test`
- [x] `pnpm test:e2e -- tests/e2e/theme-switching.spec.ts`
- [x] `pnpm build`
- [x] axe-core scan + manual keyboard pass on Classic both modes

**Dependencies:** Task 5

**Files likely touched:** `index.html`, `src/App.vue`, `src/components/ThemeSwitcher.vue`, `src/components/ColorModeToggle.vue`, `src/themes/tokens.css`, `tests/e2e/theme-switching.spec.ts`

**Estimated scope:** M

## Task 7: 实现现代主题（亮/暗）

**Description:** Add the Modern layout as an independent theme component using shared content types/components where sensible and its own semantic tokens/layout. Wire it through the registry without touching Classic’s visual logic.

**Acceptance criteria:**
- [x] Modern renders all resume sections in both light and dark.
- [x] Theme switching Classic ↔ Modern preserves mode; layout is responsive down to 320px with no overflow.
- [x] Text contrast, focus visibility and heading hierarchy pass automated and manual checks.

**Verification:**
- [x] `pnpm typecheck`, `pnpm test`, `pnpm build`
- [x] `pnpm test:e2e -- tests/e2e/themes.spec.ts`
- [x] axe-core scan for Modern light/dark

**Dependencies:** Task 6

**Files likely touched:** `src/themes/modern/ModernResume.vue`, `src/themes/modern/modern.css`, `src/themes/registry.ts`, `tests/e2e/themes.spec.ts`

**Estimated scope:** M

## Task 8: 实现极简主题（亮/暗）并完成跨主题响应式与无障碍回归

**Description:** Add the Minimal layout and tokens, then run the full theme matrix at the agreed viewports. Fix structural or styling issues inside the owning theme/shared foundation rather than stacking global overrides.

**Acceptance criteria:**
- [x] Minimal renders all sections in both modes and is visually distinct from Classic and Modern.
- [x] All 3×2 variants pass no-horizontal-overflow checks at 320, 360, 390, 414, 768, 1440px.
- [x] axe-core reports no serious/critical violations; manual Tab, Enter/Space and focus checks pass for switchers; large text zoom does not overlap controls.
- [x] One theme’s styles do not alter the other themes in screenshots/DOM.

**Verification:**
- [x] `pnpm test:e2e -- tests/e2e/themes.spec.ts tests/e2e/theme-switching.spec.ts`
- [x] `pnpm test`, `pnpm build`
- [x] Automated contrast/axe + manual keyboard/visual review

**Dependencies:** Task 7

**Files likely touched:** `src/themes/minimal/MinimalResume.vue`, `src/themes/minimal/minimal.css`, `src/themes/tokens.css`, `src/App.vue`, `tests/e2e/themes.spec.ts`

**Estimated scope:** M

## Checkpoint: After Tasks 5–8

- [x] Three visually distinct themes × two color modes all work.
- [x] Switchers are keyboard accessible, persist locally and have visible state.
- [x] Cross-viewport overflow and WCAG automated checks pass; manual checks recorded.

## Task 9: 建立 `site_settings` migration、RLS 与种子

**Description:** Add pinned Supabase tooling and a migration for `public.site_settings` with constraints, seed initial settings from the approved spec, and RLS policies that allow anonymous/authenticated SELECT only. Prepare local/test setup documentation without real secrets.

**Acceptance criteria:**
- [x] Migration applies on a fresh local/test Supabase database.
- [x] Seed inserts exactly one settings row with spec defaults: classic/light/all themes/email show/phone mask/salary hide.
- [x] `anon` and `authenticated` can SELECT settings, but INSERT/UPDATE/DELETE is denied or affects zero rows.
- [x] Migration contains no real personal sensitive data.

**Verification:**
- [x] Local Supabase start + `pnpm dlx supabase db reset` (pinned CLI)
- [x] SQL/API tests using publishable key for read and denied writes
- [x] `pnpm validate:content` and existing tests still pass

**Dependencies:** Task 1

**Files likely touched:** `supabase/config.toml`, `supabase/migrations/*_site_settings.sql`, `supabase/seed.sql`, `tests/integration/site-settings-rls.test.*`, docs

**Estimated scope:** M

## Task 10: 前端读取 Supabase 设置并完成默认值/回退逻辑

**Description:** Add the publishable-key-only client, load and validate `site_settings`, connect it to the theme resolver, and handle loading/error/invalid states with safe built-in defaults. Add `.env.example` with placeholders and mock tests plus an optional live local Supabase check.

**Acceptance criteria:**
- [x] Only VITE_SUPABASE_URL and publishable key are available to the client; no service/secret key name or value enters `src/` or `dist/`.
- [x] Valid Supabase settings determine default theme/mode and enabled theme controls without rebuilding; manual/local update then reload shows the effect.
- [x] If settings read fails, built-in safe defaults hold; saved visitor choice still has precedence when its theme is enabled.
- [x] Invalid settings are rejected/ignored according to resolver; disabled saved theme falls back.

**Verification:**
- [x] `pnpm test -- tests/unit/settings*.test.ts`
- [x] `pnpm test:e2e -- tests/e2e/settings.spec.ts`
- [x] Local Supabase integration test / manual browser reload after changing settings
- [x] `pnpm build`

**Dependencies:** Task 8, Task 9

**Files likely touched:** `src/lib/supabase.ts`, `src/lib/settings.ts`, `src/App.vue`, `.env.example`, `tests/e2e/settings.spec.ts`, `src/vite-env.d.ts`

**Estimated scope:** M

## Checkpoint: After Tasks 9–10

- [ ] Local Supabase settings RLS is verified.
- [ ] Changing settings in Supabase affects a reload without rebuilding.
- [ ] Anonymous writes are blocked; Supabase failure uses safe fallback.

## Task 11: 建立受保护的敏感数据 schema/表与权限

**Description:** Add a migration for `resume_private.sensitive_content` with a single row JSONB payload, updated_at, RLS/default-deny, explicit revoke from anon/authenticated, and only required grants for server-side access. Keep the schema out of PostgREST exposure. Document how the owner inserts real values in the dashboard; seed/tests use fake data only.

**Acceptance criteria:**
- [x] Migration applies on fresh local/test Supabase and creates the protected schema/table.
- [x] anon and authenticated cannot SELECT/INSERT/UPDATE/DELETE the table or schema via PostgREST/API.
- [x] Trusted server role/Edge runtime can read the payload; invalid-row handling is documented.
- [x] No real phone, email or salary appears in migration, seed, docs, or tests.

**Verification:**
- [x] Local Supabase reset + DB/API permission checks with publishable key
- [x] `pnpm test` and existing tests pass
- [x] Static grep of migration/seed for real sensitive values (none)

**Dependencies:** Task 9

**Files likely touched:** `supabase/migrations/*_sensitive_content.sql`, `supabase/seed.sql`, `tests/integration/sensitive-rls.test.*`, `docs/SECURITY.md`

**Estimated scope:** M

## Task 12: 实现 `public-sensitive` Edge Function 与三态测试

**Description:** Implement the public read-only function using server runtime credentials: read visibility settings and protected payload, validate their shapes, produce allowed `show`, masked `mask`, or omitted `hide` fields, reject non-allowlisted browser origins at the application layer, and fail closed without logging sensitive values. The Supabase gateway may still inject wildcard CORS headers; the spec records that CORS is not treated as authorization.

**Acceptance criteria:**
- [x] `show` returns full values; `mask` returns only masked forms; `hide` returns neither field nor value nor reversible encoding.
- [x] Client cannot override visibility or request arbitrary fields; policy is read server-side.
- [x] DB errors, missing/invalid payload, and invalid settings return generic failure with no plaintext.
- [x] Application rejects non-allowlisted Origin values; Supabase gateway CORS behavior is documented and not used as authorization; function has no GitHub PAT dependency; logs/error bodies contain no secret values.
- [x] Tests cover email/phone/salary × three states and fail-closed cases.

**Verification:**
- [x] Unit tests for pure filtering/masking policy
- [x] Local Supabase Edge runtime invocation for each state; or deploy to an independent test project if local runtime differs
- [x] Negative permission test with publishable key only
- [x] `pnpm test`

**Dependencies:** Task 11

**Files likely touched:** `supabase/functions/public-sensitive/index.ts`, `supabase/functions/public-sensitive/policy.ts`, `supabase/functions/public-sensitive/index.test.ts`, `supabase/config.toml`

**Estimated scope:** M

## Task 13: 前端接入联系人/薪资展示，完成 show/mask/hide 与失败关闭验证

**Description:** Add the Edge Function client and render contact channels and salary text in every theme strictly from sanitized function responses. Masked values are never links; hidden fields are absent. Add mocked E2E for all three states/failures and implement `scan-dist`.

**Acceptance criteria:**
- [x] In `show`, email/phone links appear and salary is rendered; in `mask`, masked text appears with no original value/attribute; in `hide`, those elements are absent in all themes.
- [x] If Edge Function fails/times out/invalid response, public resume still renders and no sensitive placeholder or plaintext is shown.
- [x] Public bundle, source maps and page assets contain no real sensitive values or server keys; `scan-dist` fails on injected secret-like patterns/canary.
- [x] Works in all 6 theme/mode variants and both mobile/desktop.

**Verification:**
- [x] `pnpm test -- tests/unit/sensitive-client.test.ts`
- [x] `pnpm test:e2e -- tests/e2e/sensitive.spec.ts`
- [x] `pnpm scan:dist`
- [x] `pnpm build`

**Dependencies:** Task 10, Task 12

**Files likely touched:** `src/lib/sensitive.ts`, `src/components/ContactChannel.vue`, `src/components/Compensation.vue` (if needed), theme components, `scripts/scan-dist.ts`, `tests/e2e/sensitive.spec.ts`

**Estimated scope:** M

## Checkpoint: After Tasks 11–13

- [x] Sensitive table is unreadable directly with anon/auth keys.
- [x] Edge Function three-state outputs are verified; failure is closed.
- [x] No original sensitive values in public response/DOM/bundle for mask/hide.
- [x] `scan-dist` passes.

## Task 14: 添加 GitHub Actions Pages 部署工作流与环境文档

**Description:** Add a minimal Pages workflow using built-in GitHub tokens and public Supabase build variables, ensure build/test/scan gates run, and document environment setup and local Supabase commands. Keep Edge Function deployment outside the static workflow.

**Acceptance criteria:**
- [x] Workflow triggers on main push/manual dispatch, installs locked deps, runs checks/build/scan, uploads Pages artifact, deploys with least permissions.
- [x] No secret key or GitHub PAT is in workflow, repo variables, or build environment.
- [x] README lists where public env vars are configured, where real sensitive values are entered, where server keys live, and how to roll back.
- [x] Workflow syntax/lint passes; if repository remote is available, a deployment is verified; otherwise the exact pending owner step is recorded.

**Verification:**
- [x] `pnpm build`, `pnpm validate:content`, `pnpm test`, `pnpm test:e2e`, `pnpm scan:dist`
- [x] Workflow syntax check (`actionlint` if available) or GitHub Actions parse
- [x] Live/preview smoke — production run 51897974519 succeeded; live URL verified with the new bundle on 2026-12-26

**Dependencies:** Task 13

**Files likely touched:** `.github/workflows/deploy.yml`, `README.md`, `.env.example`, `package.json`

**Estimated scope:** S/M

## Task 15: 清理旧模板资产并完善 README/运维说明

**Description:** After new UI, themes and security tests pass, remove obsolete Pillar CSS/SCSS, unused Bootstrap JS/tests/maps, old profile2 image and unused configuration files. Update documentation for content editing, settings, sensitive data entry, Supabase local/deploy, tests, and known V2 boundary.

**Acceptance criteria:**
- [x] No active reference to removed assets; only required files remain in publishable tree.
- [x] README is accurate for Vue/Supabase architecture and contains no real secrets or sensitive values.
- [x] Spec status history reflects implementation without changing approved V2 scope.
- [x] Git diff shows only intentional cleanup/docs changes.

**Verification:**
- [x] `pnpm build`, `pnpm test`, `pnpm test:e2e`, `pnpm scan:dist`
- [x] `git grep` for removed asset references
- [x] Manual check of README commands

**Dependencies:** Task 14

**Files likely touched:** legacy `static/` files, `README`, `docs/*`, `spec/SPEC-vue-supabase-v1.md`

**Estimated scope:** M — mostly deletions, low logic risk

## Task 16: 执行最终验证矩阵并关闭 V1

**Description:** Run the complete verified matrix against the final tree, inspect screenshots and security outputs, confirm definition of done, and record any real-account steps still pending. Do not implement V2 features.

**Acceptance criteria:**
- [x] All success criteria in spec Section 10 are marked verified with evidence, or an explicit unverified owner-side item is recorded.
- [x] Checkpoint outputs and final state recorded in task list and spec.
- [x] Working tree clean after final commit (or uncommitted files explicitly reported).
- [x] No V2 editing/authentication endpoint or UI exposed.

**Verification:**
- [x] `pnpm install --frozen-lockfile`
- [x] `pnpm validate:content`, `pnpm typecheck`, `pnpm lint`, `pnpm test` — 54 tests passed
- [x] `pnpm test:e2e` — 89 tests passed
- [x] `pnpm build`, `pnpm scan:dist` — passed; scan also rejected an injected forbidden canary
- [x] Local Supabase RLS/Edge tests — settings RLS, sensitive RLS, Edge Function integration all passed after clean `db reset`
- [x] Production/preview smoke — PR #1 merged (`b01158a`); run 51897974519 deployed successfully; live page verified against production Supabase settings and themes on 2026-12-26; synthetic sensitive fixture removed afterward. Real sensitive values are still for the owner to enter.

**Dependencies:** Task 15

**Files likely touched:** `tasks/todo.md`, `spec/SPEC-vue-supabase-v1.md`, `README.md` (verification checklist only)

**Estimated scope:** S

## Checkpoint: Complete

- [x] All checkboxes above are checked or explicitly marked blocked with reason.
- [x] Spec success criteria verified.
- [x] V1 deliverable reviewed before V2 planning starts.
