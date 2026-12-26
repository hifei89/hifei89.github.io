import {
  isColorMode,
  isThemeId,
  type ColorMode,
  type ThemeId,
} from '../themes/registry'

export const THEME_STORAGE_KEY = 'resume.theme'
export const COLOR_MODE_STORAGE_KEY = 'resume.color-mode'

export interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function getBrowserStorage(): PreferenceStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function readThemePreference(storage: PreferenceStorage | null = getBrowserStorage()): ThemeId | null {
  if (!storage) {
    return null
  }

  try {
    const value = storage.getItem(THEME_STORAGE_KEY)
    if (isThemeId(value)) {
      return value
    }
    if (value !== null) {
      storage.removeItem(THEME_STORAGE_KEY)
    }
  } catch {
    return null
  }

  return null
}

export function readColorModePreference(
  storage: PreferenceStorage | null = getBrowserStorage(),
): ColorMode | null {
  if (!storage) {
    return null
  }

  try {
    const value = storage.getItem(COLOR_MODE_STORAGE_KEY)
    if (isColorMode(value)) {
      return value
    }
    if (value !== null) {
      storage.removeItem(COLOR_MODE_STORAGE_KEY)
    }
  } catch {
    return null
  }

  return null
}

export function writeThemePreference(
  theme: ThemeId,
  storage: PreferenceStorage | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false
  }

  try {
    storage.setItem(THEME_STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}

export function writeColorModePreference(
  colorMode: ColorMode,
  storage: PreferenceStorage | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false
  }

  try {
    storage.setItem(COLOR_MODE_STORAGE_KEY, colorMode)
    return true
  } catch {
    return false
  }
}
