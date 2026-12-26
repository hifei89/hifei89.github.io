import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const publicSensitiveValueSchema = z.strictObject({
  value: z.string().min(1).max(300),
  masked: z.boolean(),
})

export const publicSensitiveDataSchema = z.strictObject({
  contacts: z.strictObject({
    email: publicSensitiveValueSchema.optional(),
    phone: publicSensitiveValueSchema.optional(),
  }),
  compensation: z.record(z.string(), publicSensitiveValueSchema),
})

export type PublicSensitiveValue = z.infer<typeof publicSensitiveValueSchema>
export type PublicSensitiveData = z.infer<typeof publicSensitiveDataSchema>

export function emptyPublicSensitiveData(): PublicSensitiveData {
  return { contacts: {}, compensation: {} }
}

export async function loadPublicSensitiveData(
  client: SupabaseClient | null,
  timeoutMs = 4000,
): Promise<PublicSensitiveData> {
  if (!client) {
    return emptyPublicSensitiveData()
  }

  try {
    const { data, error } = await client.functions.invoke('public-sensitive', {
      method: 'GET',
      timeout: timeoutMs,
    })
    if (error || data == null) {
      return emptyPublicSensitiveData()
    }

    const parsed = publicSensitiveDataSchema.safeParse(data)
    return parsed.success ? parsed.data : emptyPublicSensitiveData()
  } catch {
    return emptyPublicSensitiveData()
  }
}
