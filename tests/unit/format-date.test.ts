import { describe, expect, it } from 'vitest'
import { formatMonth, formatYearRange } from '../../src/lib/formatDate'

describe('date formatting', () => {
  it('formats a year-month value with dots', () => {
    expect(formatMonth('2023-02')).toBe('2023.02')
  })

  it('formats a single year without a range separator', () => {
    expect(formatYearRange(2024, 2024)).toBe('2024')
  })

  it('formats a multi-year range', () => {
    expect(formatYearRange(2017, 2020)).toBe('2017 — 2020')
  })
})
