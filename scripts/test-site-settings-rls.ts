import { execFileSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

interface LocalSupabaseEnvironment {
  url: string
  publishableKey: string
  jwtSecret: string
}

function readStatusEnvironment(): Record<string, string> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const cli = resolve(
    root,
    'node_modules',
    'supabase',
    'dist',
    'supabase.js',
  )

  if (!existsSync(cli)) {
    throw new Error('未找到本地 Supabase CLI，请先运行 pnpm install')
  }

  const output = execFileSync(process.execPath, [cli, 'status', '--output', 'env'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  return Object.fromEntries(
    output
      .split(/\r?\n/)
      .map((line) => /^([A-Z0-9_]+)="([^"]*)"$/.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => [match[1], match[2]]),
  )
}

function resolveLocalEnvironment(): LocalSupabaseEnvironment {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY) {
    return {
      url: process.env.SUPABASE_URL,
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
      jwtSecret: process.env.SUPABASE_JWT_SECRET ?? '',
    }
  }

  const status = readStatusEnvironment()
  const url = status.API_URL
  const publishableKey = status.PUBLISHABLE_KEY ?? status.ANON_KEY
  if (!url || !publishableKey) {
    throw new Error('无法从 supabase status 读取本地 API URL 或 publishable key')
  }
  return { url, publishableKey, jwtSecret: status.JWT_SECRET ?? '' }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

function createRoleJwt(role: 'authenticated', secret: string): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const header = encode({ alg: 'HS256', typ: 'JWT' })
  const payload = encode({
    aud: 'authenticated',
    exp: Math.floor(Date.now() / 1000) + 3600,
    iss: 'supabase-demo',
    role,
  })
  const signature = createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url')
  return `${header}.${payload}.${signature}`
}

const { url, publishableKey, jwtSecret } = resolveLocalEnvironment()
assert(
  url.startsWith('http://127.0.0.1:') || process.env.SUPABASE_ALLOW_REMOTE_TEST === 'true',
  'RLS 测试默认只允许连接本地 Supabase，远程测试需显式设置 SUPABASE_ALLOW_REMOTE_TEST=true',
)

const supabase = createClient(url, publishableKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
})

const readInitial = await supabase.from('site_settings').select('*')
assert(!readInitial.error, `匿名用户应能读取 site_settings：${readInitial.error?.message ?? 'unknown error'}`)
assert(readInitial.data?.length === 1, `site_settings 应恰好有一行，实际为 ${readInitial.data?.length ?? 0}`)

const initial = readInitial.data[0]
assert(initial.id === 1, 'site_settings 主键应为 1')
assert(initial.default_theme === 'classic', '默认主题应为 classic')
assert(initial.default_color_mode === 'light', '默认明暗模式应为 light')
assert(
  JSON.stringify(initial.enabled_themes) === JSON.stringify(['classic', 'modern', 'minimal']),
  '初始应启用三套主题',
)
assert(initial.email_visibility === 'show', '邮箱初始策略应为 show')
assert(initial.phone_visibility === 'mask', '手机号初始策略应为 mask')
assert(initial.salary_visibility === 'hide', '薪资初始策略应为 hide')

const insertAttempt = await supabase
  .from('site_settings')
  .insert({ id: 2, default_theme: 'modern' })
  .select()
assert(
  insertAttempt.error !== null || (insertAttempt.data?.length ?? 0) === 0,
  '匿名用户不应能 INSERT site_settings',
)

const updateAttempt = await supabase
  .from('site_settings')
  .update({ default_theme: 'modern', email_visibility: 'hide' })
  .eq('id', 1)
  .select()
assert(
  updateAttempt.error !== null || (updateAttempt.data?.length ?? 0) === 0,
  '匿名用户不应能 UPDATE site_settings',
)

const deleteAttempt = await supabase
  .from('site_settings')
  .delete()
  .eq('id', 1)
  .select()
assert(
  deleteAttempt.error !== null || (deleteAttempt.data?.length ?? 0) === 0,
  '匿名用户不应能 DELETE site_settings',
)

const readAfter = await supabase.from('site_settings').select('*')
assert(!readAfter.error, '匿名读取应仍然可用')
assert(readAfter.data?.length === 1, '匿名写尝试后仍应只有一行')
assert(readAfter.data[0].default_theme === 'classic', '匿名写尝试不得修改默认主题')
assert(readAfter.data[0].email_visibility === 'show', '匿名写尝试不得修改可见性设置')

if (jwtSecret) {
  const authenticated = createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { Authorization: `Bearer ${createRoleJwt('authenticated', jwtSecret)}` },
    },
  })

  const authenticatedRead = await authenticated.from('site_settings').select('*')
  assert(!authenticatedRead.error, 'authenticated 应能读取 site_settings')
  assert(authenticatedRead.data?.length === 1, 'authenticated 应看到一行设置')

  const authenticatedWrite = await authenticated
    .from('site_settings')
    .update({ default_theme: 'minimal' })
    .eq('id', 1)
    .select()
  assert(
    authenticatedWrite.error !== null || (authenticatedWrite.data?.length ?? 0) === 0,
    'authenticated 不应能 UPDATE site_settings',
  )
  console.log('RLS 验证通过：anon 与 authenticated 可读，写操作均被阻止，设置未被改变。')
} else {
  console.log('RLS 验证通过：匿名可读，INSERT / UPDATE / DELETE 均被阻止，设置未被改变。')
}
