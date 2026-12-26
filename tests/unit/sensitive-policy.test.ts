import { describe, expect, it } from 'vitest'
import {
  buildPublicSensitiveResponse,
  maskEmail,
  maskPhone,
  maskSalary,
} from '../../supabase/functions/public-sensitive/policy'

const payload = {
  schemaVersion: 1,
  contacts: {
    email: 'fixture.person@example.test',
    phone: '+86 155 0000 1234',
  },
  compensation: {
    'fixture-role-2023': 'fixture-salary-value',
  },
}

const visibleSettings = {
  email_visibility: 'show',
  phone_visibility: 'show',
  salary_visibility: 'show',
}

describe('public-sensitive policy', () => {
  it('returns full contact and salary values only when each field is shown', () => {
    const result = buildPublicSensitiveResponse({ settings: visibleSettings, payload })

    expect(result).toEqual({
      ok: true,
      data: {
        contacts: {
          email: { value: 'fixture.person@example.test', masked: false },
          phone: { value: '+86 155 0000 1234', masked: false },
        },
        compensation: {
          'fixture-role-2023': { value: 'fixture-salary-value', masked: false },
        },
      },
    })
  })

  it('masks values without returning the original sensitive values', () => {
    const result = buildPublicSensitiveResponse({
      settings: {
        email_visibility: 'mask',
        phone_visibility: 'mask',
        salary_visibility: 'mask',
      },
      payload,
    })

    expect(result).toEqual({
      ok: true,
      data: {
        contacts: {
          email: { value: 'f***@example.test', masked: true },
          phone: { value: '+86 *** **** 1234', masked: true },
        },
        compensation: {
          'fixture-role-2023': { value: '•••', masked: true },
        },
      },
    })

    const serialized = JSON.stringify(result)
    expect(serialized).not.toContain('fixture.person@example.test')
    expect(serialized).not.toContain('155 0000')
    expect(serialized).not.toContain('fixture-salary-value')
  })

  it('omits hidden fields and hidden compensation entirely', () => {
    const result = buildPublicSensitiveResponse({
      settings: {
        email_visibility: 'hide',
        phone_visibility: 'hide',
        salary_visibility: 'hide',
      },
      payload,
    })

    expect(result).toEqual({
      ok: true,
      data: { contacts: {}, compensation: {} },
    })
    expect(JSON.stringify(result)).not.toContain('fixture.person@example.test')
    expect(JSON.stringify(result)).not.toContain('155 0000')
    expect(JSON.stringify(result)).not.toContain('fixture-salary-value')
  })

  it('supports mixed visibility settings independently', () => {
    const result = buildPublicSensitiveResponse({
      settings: {
        email_visibility: 'show',
        phone_visibility: 'hide',
        salary_visibility: 'mask',
      },
      payload,
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.contacts.email?.masked).toBe(false)
      expect(result.data.contacts.phone).toBeUndefined()
      expect(result.data.compensation['fixture-role-2023']).toEqual({ value: '•••', masked: true })
    }
  })

  it('treats an absent compensation map as an empty map', () => {
    const payloadWithoutCompensation = {
      schemaVersion: payload.schemaVersion,
      contacts: payload.contacts,
    }
    const result = buildPublicSensitiveResponse({
      settings: visibleSettings,
      payload: payloadWithoutCompensation,
    })

    expect(result).toEqual({
      ok: true,
      data: {
        contacts: {
          email: { value: 'fixture.person@example.test', masked: false },
          phone: { value: '+86 155 0000 1234', masked: false },
        },
        compensation: {},
      },
    })
  })

  it('fails closed for invalid visibility settings', () => {
    const result = buildPublicSensitiveResponse({
      settings: { ...visibleSettings, email_visibility: 'obscure' },
      payload,
    })

    expect(result).toEqual({ ok: false, reason: 'invalid_settings' })
  })

  it('fails closed for invalid or incomplete payloads', () => {
    const invalidPayloads: unknown[] = [
      null,
      { ...payload, schemaVersion: 2 },
      { ...payload, contacts: { ...payload.contacts, email: 'not-an-email' } },
      { ...payload, contacts: { ...payload.contacts, phone: '' } },
      { ...payload, compensation: { 'fixture-role-2023': '' } },
      { ...payload, compensation: { 'NOT A VALID ID': 'value' } },
      { ...payload, compensation: [] },
    ]

    for (const invalidPayload of invalidPayloads) {
      expect(buildPublicSensitiveResponse({
        settings: visibleSettings,
        payload: invalidPayload,
      })).toEqual({ ok: false, reason: 'invalid_payload' })
    }
  })

  it('composes masking helpers safely for short inputs', () => {
    expect(maskEmail('a@example.test')).toBe('***@example.test')
    expect(maskPhone('1234')).toBe('•••')
    expect(maskPhone('15500001234')).toBe('*** **** 1234')
    expect(maskSalary()).toBe('•••')
  })
})
