import { createClient } from 'npm:@supabase/supabase-js@2.121.0'
import { buildPublicSensitiveResponse } from './policy.ts'

const ALLOWED_ORIGINS = new Set([
  'https://hifei89.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
])

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
  }
  return headers
}

function jsonResponse(
  body: unknown,
  status: number,
  origin: string | null,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  })
}

const supabaseUrl = Deno.env.get('SUPABASE_URL')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const adminClient = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null

Deno.serve(async (request) => {
  const origin = request.headers.get('origin')

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return new Response(null, { status: 403, headers: { Vary: 'Origin' } })
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) })
  }

  if (request.method !== 'GET') {
    return jsonResponse(
      { error: 'method_not_allowed' },
      405,
      origin,
      { Allow: 'GET, OPTIONS' },
    )
  }

  if (!adminClient) {
    console.error('public-sensitive is not configured')
    return jsonResponse({ error: 'unavailable' }, 503, origin)
  }

  try {
    const [settingsResult, sensitiveResult] = await Promise.all([
      adminClient
        .from('site_settings')
        .select('email_visibility, phone_visibility, salary_visibility')
        .eq('id', 1)
        .maybeSingle(),
      adminClient.rpc('get_sensitive_content'),
    ])

    if (
      settingsResult.error
      || !settingsResult.data
      || sensitiveResult.error
      || sensitiveResult.data == null
    ) {
      console.error('public-sensitive read failed', {
        settingsCode: settingsResult.error?.code ?? null,
        sensitiveCode: sensitiveResult.error?.code ?? null,
      })
      return jsonResponse({ error: 'unavailable' }, 503, origin)
    }

    const result = buildPublicSensitiveResponse({
      settings: settingsResult.data,
      payload: sensitiveResult.data,
    })
    if (!result.ok) {
      console.error('public-sensitive rejected invalid data', { reason: result.reason })
      return jsonResponse({ error: 'unavailable' }, 503, origin)
    }

    return jsonResponse(result.data, 200, origin)
  } catch (error) {
    console.error('public-sensitive request failed', {
      name: error instanceof Error ? error.name : 'unknown',
    })
    return jsonResponse({ error: 'unavailable' }, 503, origin)
  }
})
