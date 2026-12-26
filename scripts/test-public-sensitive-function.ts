import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

interface LocalEnvironment {
  url: string
  publishableKey: string
  serviceRoleKey: string
  databaseContainer: string
}

interface SettingsRow {
  email_visibility: string
  phone_visibility: string
  salary_visibility: string
}

const fixturePayload = {
  schemaVersion: 1,
  contacts: {
    email: 'fixture.person@example.test',
    phone: '+86 155 0000 1234',
  },
  compensation: {
    'fixture-role-2023': 'fixture-salary-value',
  },
}

const allowedOrigin = 'https://hifei89.github.io'

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

function readStatus(root: string): Record<string, string> {
  const cli = resolve(root, 'node_modules', 'supabase', 'dist', 'supabase.js')
  assert(existsSync(cli), '未找到本地 Supabase CLI，请先运行 pnpm install')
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

function resolveEnvironment(): LocalEnvironment {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const status = readStatus(root)
  const url = status.API_URL
  const publishableKey = status.PUBLISHABLE_KEY ?? status.ANON_KEY
  const serviceRoleKey = status.SERVICE_ROLE_KEY
  assert(url && publishableKey && serviceRoleKey, '无法读取本地 Supabase 状态')

  const containers = execFileSync('docker', ['ps', '--format', '{{.Names}}'], {
    encoding: 'utf8',
  }).split(/\r?\n/)
  const databaseContainer = containers.find((name) => name.startsWith('supabase_db_'))
  assert(databaseContainer, '未找到本地 Supabase 数据库容器，请先运行 pnpm exec supabase start')
  return { url, publishableKey, serviceRoleKey, databaseContainer }
}

function runSql(container: string, sql: string): void {
  execFileSync('docker', [
    'exec',
    '-i',
    container,
    'psql',
    '-U',
    'postgres',
    '-d',
    'postgres',
    '-v',
    'ON_ERROR_STOP=1',
    '-qAt',
  ], {
    input: sql,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  })
}

function jsonbLiteral(value: unknown): string {
  return `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`
}

const environment = resolveEnvironment()
assert(
  environment.url.startsWith('http://127.0.0.1:') || process.env.SUPABASE_ALLOW_REMOTE_TEST === 'true',
  'Edge Function 集成测试默认只允许连接本地 Supabase',
)

const admin = createClient(environment.url, environment.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const functionUrl = `${environment.url}/functions/v1/public-sensitive`

function requestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: environment.publishableKey,
    Authorization: `Bearer ${environment.publishableKey}`,
    ...extra,
  }
}

async function setVisibility(
  email: 'show' | 'mask' | 'hide',
  phone: 'show' | 'mask' | 'hide',
  salary: 'show' | 'mask' | 'hide',
): Promise<void> {
  const result = await admin.from('site_settings').update({
    email_visibility: email,
    phone_visibility: phone,
    salary_visibility: salary,
  }).eq('id', 1)
  assert(!result.error, '无法更新本地测试可见性设置')
}

async function invokeFunction(origin?: string) {
  const response = await fetch(functionUrl, {
    method: 'GET',
    headers: requestHeaders(origin ? { Origin: origin } : {}),
  })
  const text = await response.text()
  let body: unknown = null
  try {
    body = JSON.parse(text)
  } catch {
    body = null
  }
  return { response, text, body }
}

const initialSettings = await admin
  .from('site_settings')
  .select('email_visibility, phone_visibility, salary_visibility')
  .eq('id', 1)
  .single()
assert(!initialSettings.error && initialSettings.data, '无法读取本地 site_settings')
const originalSettings = initialSettings.data as SettingsRow

const previousResult = await admin.rpc('get_sensitive_content')
const previousPayload = previousResult.error ? null : previousResult.data

try {
  runSql(
    environment.databaseContainer,
    `insert into resume_private.sensitive_content (id, payload)
     values (1, ${jsonbLiteral(fixturePayload)})
     on conflict (id) do update set payload = excluded.payload;`,
  )

  await setVisibility('show', 'show', 'show')
  const shown = await invokeFunction()
  assert(shown.response.status === 200, `show 应返回 200，实际为 ${shown.response.status}`)
  assert(shown.text.includes('fixture.person@example.test'), 'show 应返回完整邮箱')
  assert(shown.text.includes('+86 155 0000 1234'), 'show 应返回完整手机号')
  assert(shown.text.includes('fixture-salary-value'), 'show 应返回完整薪资')
  assert(
    (shown.body as { contacts?: { email?: { masked?: boolean } } }).contacts?.email?.masked === false,
    'show 应标记 masked=false',
  )

  const allowedCors = await invokeFunction(allowedOrigin)
  const allowedCorsHeader = allowedCors.response.headers.get('access-control-allow-origin')
  assert(
    allowedCorsHeader === allowedOrigin || allowedCorsHeader === '*',
    '生产来源应能读取响应（Supabase 网关可能使用通配 CORS）',
  )
  const preflight = await fetch(functionUrl, {
    method: 'OPTIONS',
    headers: {
      Origin: allowedOrigin,
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'apikey, authorization',
    },
  })
  assert([200, 204].includes(preflight.status), `OPTIONS 应成功，实际为 ${preflight.status}`)
  assert(
    ['*', allowedOrigin].includes(preflight.headers.get('access-control-allow-origin') ?? ''),
    'OPTIONS 应允许生产来源',
  )
  assert(
    preflight.headers.get('access-control-allow-methods')?.includes('GET') ?? false,
    'OPTIONS 应允许 GET 方法',
  )

  const blockedOrigin = await invokeFunction('https://untrusted.example')
  assert(blockedOrigin.response.status === 403, '非允许来源应返回 403')
  assert(!blockedOrigin.text.includes('fixture'), '非允许来源的 403 响应不得包含夹具值')

  await setVisibility('mask', 'mask', 'mask')
  const masked = await invokeFunction()
  assert(masked.response.status === 200, `mask 应返回 200，实际为 ${masked.response.status}`)
  assert(masked.text.includes('f***@example.test'), 'mask 应返回打码邮箱')
  assert(masked.text.includes('+86 *** **** 1234'), 'mask 应返回打码手机号')
  assert(masked.text.includes('"value":"•••"'), 'mask 应隐藏薪资原值')
  assert(!masked.text.includes('fixture.person@example.test'), 'mask 不得包含完整邮箱')
  assert(!masked.text.includes('+86 155 0000 1234'), 'mask 不得包含完整手机号')
  assert(!masked.text.includes('fixture-salary-value'), 'mask 不得包含完整薪资')

  await setVisibility('hide', 'hide', 'hide')
  const hidden = await invokeFunction()
  assert(hidden.response.status === 200, `hide 应返回 200，实际为 ${hidden.response.status}`)
  assert(JSON.stringify(hidden.body) === JSON.stringify({ contacts: {}, compensation: {} }), 'hide 应省略全部敏感字段')
  assert(!hidden.text.includes('fixture'), 'hide 响应不得包含任何夹具值')
  const overrideAttempt = await fetch(
    `${functionUrl}?email_visibility=show&phone_visibility=show&salary_visibility=show`,
    { headers: requestHeaders() },
  )
  const overrideText = await overrideAttempt.text()
  assert(overrideAttempt.status === 200, '带覆盖参数的匿名请求应正常返回过滤结果')
  assert(
    overrideText === JSON.stringify({ contacts: {}, compensation: {} }),
    '客户端查询参数不得覆盖服务端可见性配置',
  )

  await setVisibility('show', 'mask', 'hide')
  const mixed = await invokeFunction()
  assert(mixed.response.status === 200, 'mixed 应返回 200')
  assert(mixed.text.includes('fixture.person@example.test'), 'mixed 应显示邮箱')
  assert(mixed.text.includes('+86 *** **** 1234'), 'mixed 应打码手机号')
  assert(!mixed.text.includes('fixture-salary-value'), 'mixed 应隐藏薪资')

  const postAttempt = await fetch(functionUrl, {
    method: 'POST',
    headers: requestHeaders(),
  })
  assert(postAttempt.status === 405, `非 GET 方法应返回 405，实际为 ${postAttempt.status}`)

  runSql(
    environment.databaseContainer,
    `update resume_private.sensitive_content
     set payload = '{"schemaVersion": 2}'::jsonb
     where id = 1;`,
  )
  const invalidPayload = await invokeFunction()
  assert(invalidPayload.response.status === 503, '非法 payload 应返回 503')
  assert(JSON.stringify(invalidPayload.body) === JSON.stringify({ error: 'unavailable' }), '非法 payload 不应泄露细节')

  runSql(environment.databaseContainer, 'delete from resume_private.sensitive_content where id = 1;')
  const missingPayload = await invokeFunction()
  assert(missingPayload.response.status === 503, '缺失 payload 应返回 503')
  assert(JSON.stringify(missingPayload.body) === JSON.stringify({ error: 'unavailable' }), '缺失 payload 不应泄露细节')

  console.log('Edge Function 验证通过：show / mask / hide 正确，应用层 Origin 校验生效，非法与缺失数据均 fail closed。')
} finally {
  await admin.from('site_settings').update({
    email_visibility: originalSettings.email_visibility,
    phone_visibility: originalSettings.phone_visibility,
    salary_visibility: originalSettings.salary_visibility,
  }).eq('id', 1)

  if (previousPayload == null) {
    runSql(environment.databaseContainer, 'delete from resume_private.sensitive_content where id = 1;')
  } else {
    runSql(
      environment.databaseContainer,
      `insert into resume_private.sensitive_content (id, payload)
       values (1, ${jsonbLiteral(previousPayload)})
       on conflict (id) do update set payload = excluded.payload;`,
    )
  }
}
