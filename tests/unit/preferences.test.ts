import { describe, expect, it } from 'vitest'
import {
  COLOR_MODE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  readColorModePreference,
  readThemePreference,
  writeColorModePreference,
  writeThemePreference,
  type PreferenceStorage,
} from '../../src/lib/preferences'

function createStorage(initial: Record<string, string> = {}): PreferenceStorage & { values: Map<string, string> } {
  const values = new Map(Object.entries(initial))
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
  }
}

describe('browser theme preferences', () => {
  it('returns null when no preference has been stored', () => {
    const storage = createStorage()

    expect(readThemePreference(storage)).toBeNull()
    expect(readColorModePreference(storage)).toBeNull()
  })

  it('reads valid theme and color mode preferences', () => {
    const storage = createStorage({
      [THEME_STORAGE_KEY]: 'modern',
      [COLOR_MODE_STORAGE_KEY]: 'dark',
    })

    expect(readThemePreference(storage)).toBe('modern')
    expect(readColorModePreference(storage)).toBe('dark')
  })

  it('removes corrupted stored values and returns null', () => {
    const storage = createStorage({
      [THEME_STORAGE_KEY]: 'neon',
      [COLOR_MODE_STORAGE_KEY]: 'sepia',
    })

    expect(readThemePreference(storage)).toBeNull()
    expect(readColorModePreference(storage)).toBeNull()
    expect(storage.values.has(THEME_STORAGE_KEY)).toBe(false)
    expect(storage.values.has(COLOR_MODE_STORAGE_KEY)).toBe(false)
  })

  it('writes valid preferences as plain strings', () => {
    const storage = createStorage()

    expect(writeThemePreference('minimal', storage)).toBe(true)
    expect(writeColorModePreference('light', storage)).toBe(true)
    expect(storage.values.get(THEME_STORAGE_KEY)).toBe('minimal')
    expect(storage.values.get(COLOR_MODE_STORAGE_KEY)).toBe('light')
  })

  it('handles missing storage and storage read failures safely', () => {
    const broken: PreferenceStorage = {
      getItem: () => {
        throw new Error('storage unavailable')
      },
      setItem: () => {
        throw new Error('storage unavailable')
      },
      removeItem: () => undefined,
    }

    expect(readThemePreference(null)).toBeNull()
    expect(readColorModePreference(null)).toBeNull()
    expect(readThemePreference(broken)).toBeNull()
    expect(readColorModePreference(broken)).toBeNull()
    expect(writeThemePreference('classic', null)).toBe(false)
    expect(writeColorModePreference('dark', broken)).toBe(false)
  })
})
