import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export interface SupabasePublicConfig {
  url: string
  publishableKey: string
}

export interface SupabasePublicEnvironment {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

export function readSupabasePublicConfig(
  environment: SupabasePublicEnvironment = import.meta.env,
): SupabasePublicConfig | null {
  const rawUrl = environment.VITE_SUPABASE_URL?.trim()
  const publishableKey = environment.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!rawUrl || !publishableKey) {
    return null
  }

  try {
    const url = new URL(rawUrl)
    const localHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    const allowedProtocol = url.protocol === 'https:' || (url.protocol === 'http:' && localHost)
    if (!allowedProtocol) {
      return null
    }
  } catch {
    return null
  }

  return {
    url: rawUrl.replace(/\/+$/, ''),
    publishableKey,
  }
}

export function createSupabasePublicClient(
  environment: SupabasePublicEnvironment = import.meta.env,
): SupabaseClient | null {
  const config = readSupabasePublicConfig(environment)
  if (!config) {
    return null
  }

  return createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
