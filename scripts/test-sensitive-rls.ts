import { execFileSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

interface LocalSupabaseEnvironment {
  url: string
  publishableKey: string
  serviceRoleKey: string
  jwtSecret: string
  databaseContainer: string
}

interface FixturePayload {
  schemaVersion: number
  contacts: { email: string; phone: string }
  compensation: Record<string, string>
}

const fixturePayload: FixturePayload = {
  schemaVersion: 1,
  contacts: {
    email: 'fixture.person@example.test',
    phone: '+86 155 0000 1234',
  },
  compensation: {
    'fixture-role-2023': 'fixture-salary-value',
  },
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

function parseStatusEnvironment(root: string): Record<string, string> {
  const cli = resolve(root, 'node_modules', 'supabase', 'dist', 'supabase.js')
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

function resolveEnvironment(): LocalSupabaseEnvironment {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

  if (process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY) {
    return {
      url: process.env.SUPABASE_URL,
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
      serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
      jwtSecret: process.env.SUPABASE_JWT_SECRET ?? '',
      databaseContainer: process.env.SUPABASE_DB_CONTAINER ?? '',
    }
  }

  const status = parseStatusEnvironment(root)
  const url = status.API_URL
  const publishableKey = status.PUBLISHABLE_KEY ?? status.ANON_KEY
  const serviceRoleKey = status.SERVICE_ROLE_KEY
  const jwtSecret = status.JWT_SECRET
  assert(url && publishableKey && serviceRoleKey && jwtSecret, '无法读取本地 Supabase 状态')

  const containerNames = execFileSync('docker', ['ps', '--format', '{{.Names}}'], {
    encoding: 'utf8',
  }).split(/\r?\n/)
  const databaseContainer = containerNames.find((name) => name.startsWith('supabase_db_'))
  assert(databaseContainer, '未找到本地 Supabase 数据库容器，请先运行 pnpm exec supabase start')

  return { url, publishableKey, serviceRoleKey, jwtSecret, databaseContainer }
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

function runSql(container: string, sql: string): string {
  return execFileSync('docker', [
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
  }).trim()
}

function jsonbLiteral(value: unknown): string {
  return `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`
}

async function readWithAdmin(admin: SupabaseClient): Promise<unknown> {
  const result = await admin.rpc('get_sensitive_content')
  assert(!result.error, `service_role 应能读取敏感内容：${result.error?.message ?? 'unknown error'}`)
  return result.data
}

const environment = resolveEnvironment()
assert(
  environment.url.startsWith('http://127.0.0.1:') || process.env.SUPABASE_ALLOW_REMOTE_TEST === 'true',
  '敏感数据测试默认只允许连接本地 Supabase',
)
assert(environment.serviceRoleKey, '需要 SUPABASE_SERVICE_ROLE_KEY 才能在本地准备测试夹具')
assert(environment.jwtSecret, '需要本地 JWT secret 才能验证 authenticated 角色')
assert(environment.databaseContainer, '需要 SUPABASE_DB_CONTAINER 才能准备本地测试夹具')

const admin = createClient(environment.url, environment.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const anon = createClient(environment.url, environment.publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const authenticated = createClient(environment.url, environment.publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: {
    headers: { Authorization: `Bearer ${createRoleJwt('authenticated', environment.jwtSecret)}` },
  },
})

const previousResult = await admin.rpc('get_sensitive_content')
const previousPayload = previousResult.error ? null : previousResult.data

try {
  runSql(
    environment.databaseContainer,
    `insert into resume_private.sensitive_content (id, payload)
     values (1, ${jsonbLiteral(fixturePayload)})
     on conflict (id) do update set payload = excluded.payload;`,
  )

  const serviceRead = await readWithAdmin(admin)
  assert(
    isDeepStrictEqual(serviceRead, fixturePayload),
    'service_role 通过受控函数读到的测试夹具不匹配',
  )

  const anonRpc = await anon.rpc('get_sensitive_content')
  assert(anonRpc.error !== null && anonRpc.data == null, 'anon 不应能执行 get_sensitive_content')

  const authenticatedRpc = await authenticated.rpc('get_sensitive_content')
  assert(
    authenticatedRpc.error !== null && authenticatedRpc.data == null,
    'authenticated 不应能执行 get_sensitive_content',
  )

  const anonDirect = await anon.schema('resume_private').from('sensitive_content').select('*')
  assert(anonDirect.error !== null && anonDirect.data == null, 'anon 不应能访问私有 schema')

  const authenticatedDirect = await authenticated
    .schema('resume_private')
    .from('sensitive_content')
    .select('*')
  assert(
    authenticatedDirect.error !== null && authenticatedDirect.data == null,
    'authenticated 不应能访问私有 schema',
  )

  console.log('敏感数据 RLS 验证通过：仅 service_role 的受控读取函数可读，anon 与 authenticated 均被拒绝。')
} finally {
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
