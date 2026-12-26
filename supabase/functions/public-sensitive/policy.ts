export type Visibility = 'show' | 'mask' | 'hide'

export interface VisibilitySettings {
  email_visibility: Visibility
  phone_visibility: Visibility
  salary_visibility: Visibility
}

export interface SensitivePayload {
  schemaVersion: 1
  contacts: {
    email: string
    phone: string
  }
  compensation: Record<string, string>
}

export interface PublicSensitiveValue {
  value: string
  masked: boolean
}

export interface PublicSensitiveData {
  contacts: {
    email?: PublicSensitiveValue
    phone?: PublicSensitiveValue
  }
  compensation: Record<string, PublicSensitiveValue>
}

export type PublicSensitiveResult =
  | { ok: true; data: PublicSensitiveData }
  | { ok: false; reason: 'invalid_settings' | 'invalid_payload' }

const VISIBILITIES: readonly Visibility[] = ['show', 'mask', 'hide']
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ROLE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isVisibility(value: unknown): value is Visibility {
  return typeof value === 'string' && VISIBILITIES.includes(value as Visibility)
}

function isBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength
}

function parseSettings(input: unknown): VisibilitySettings | null {
  if (!isRecord(input)) {
    return null
  }
  if (
    !isVisibility(input.email_visibility)
    || !isVisibility(input.phone_visibility)
    || !isVisibility(input.salary_visibility)
  ) {
    return null
  }

  return {
    email_visibility: input.email_visibility,
    phone_visibility: input.phone_visibility,
    salary_visibility: input.salary_visibility,
  }
}

function parsePayload(input: unknown): SensitivePayload | null {
  if (!isRecord(input) || input.schemaVersion !== 1 || !isRecord(input.contacts)) {
    return null
  }

  const { email, phone } = input.contacts
  if (
    !isBoundedString(email, 254)
    || !EMAIL_PATTERN.test(email.trim())
    || !isBoundedString(phone, 40)
  ) {
    return null
  }

  const compensation: Record<string, string> = {}
  if (input.compensation !== undefined) {
    if (!isRecord(input.compensation)) {
      return null
    }
    for (const [roleId, value] of Object.entries(input.compensation)) {
      if (!ROLE_ID_PATTERN.test(roleId) || !isBoundedString(value, 80)) {
        return null
      }
      compensation[roleId] = value.trim()
    }
  }

  return {
    schemaVersion: 1,
    contacts: {
      email: email.trim(),
      phone: phone.trim(),
    },
    compensation,
  }
}

export function maskEmail(email: string): string {
  const atIndex = email.lastIndexOf('@')
  if (atIndex <= 0 || atIndex === email.length - 1) {
    return '•••'
  }
  const local = email.slice(0, atIndex)
  const domain = email.slice(atIndex + 1)
  return local.length > 1 ? `${local[0]}***@${domain}` : `***@${domain}`
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length <= 4) {
    return '•••'
  }

  const lastFour = digits.slice(-4)
  if (digits.startsWith('86') && digits.length > 11) {
    return `+86 *** **** ${lastFour}`
  }
  return `*** **** ${lastFour}`
}

export function maskSalary(): string {
  return '•••'
}

function toPublicValue(
  value: string,
  visibility: Visibility,
  mask: (value: string) => string,
): PublicSensitiveValue | undefined {
  if (visibility === 'hide') {
    return undefined
  }
  if (visibility === 'show') {
    return { value, masked: false }
  }
  return { value: mask(value), masked: true }
}

export function buildPublicSensitiveResponse(input: {
  settings: unknown
  payload: unknown
}): PublicSensitiveResult {
  const settings = parseSettings(input.settings)
  if (!settings) {
    return { ok: false, reason: 'invalid_settings' }
  }

  const payload = parsePayload(input.payload)
  if (!payload) {
    return { ok: false, reason: 'invalid_payload' }
  }

  const data: PublicSensitiveData = {
    contacts: {},
    compensation: {},
  }

  const email = toPublicValue(payload.contacts.email, settings.email_visibility, maskEmail)
  if (email) {
    data.contacts.email = email
  }

  const phone = toPublicValue(payload.contacts.phone, settings.phone_visibility, maskPhone)
  if (phone) {
    data.contacts.phone = phone
  }

  if (settings.salary_visibility !== 'hide') {
    for (const [roleId, value] of Object.entries(payload.compensation)) {
      const salary = toPublicValue(value, settings.salary_visibility, maskSalary)
      if (salary) {
        data.compensation[roleId] = salary
      }
    }
  }

  return { ok: true, data }
}
