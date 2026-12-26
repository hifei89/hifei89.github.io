import {
  DEFAULT_COLOR_MODE,
  DEFAULT_THEME,
  THEME_IDS,
  isColorMode,
  isThemeId,
  type ColorMode,
  type ThemeId,
} from '../themes/registry'

export interface AppearanceSettings {
  defaultTheme: ThemeId
  defaultColorMode: ColorMode
  enabledThemes: ThemeId[]
}

export interface AppearanceSettingsInput {
  defaultTheme?: unknown
  defaultColorMode?: unknown
  enabledThemes?: unknown
}

export const BUILT_IN_APPEARANCE_SETTINGS: Readonly<AppearanceSettings> = Object.freeze({
  defaultTheme: DEFAULT_THEME,
  defaultColorMode: DEFAULT_COLOR_MODE,
  enabledThemes: [...THEME_IDS],
})

export function normalizeAppearanceSettings(
  settings?: AppearanceSettingsInput | null,
): AppearanceSettings {
  const requested = Array.isArray(settings?.enabledThemes) ? settings.enabledThemes : []
  const enabledThemes = THEME_IDS.filter(
    (theme) => requested.includes(theme),
  )
  const effectiveEnabled = enabledThemes.length > 0 ? enabledThemes : [...THEME_IDS]

  const requestedDefault = settings?.defaultTheme
  let defaultTheme: ThemeId
  if (isThemeId(requestedDefault) && effectiveEnabled.includes(requestedDefault)) {
    defaultTheme = requestedDefault
  } else if (effectiveEnabled.includes(DEFAULT_THEME)) {
    defaultTheme = DEFAULT_THEME
  } else {
    defaultTheme = effectiveEnabled[0] ?? DEFAULT_THEME
  }

  return {
    defaultTheme,
    defaultColorMode: isColorMode(settings?.defaultColorMode)
      ? settings.defaultColorMode
      : DEFAULT_COLOR_MODE,
    enabledThemes: [...effectiveEnabled],
  }
}

export interface AppearanceInput {
  savedTheme?: unknown
  savedColorMode?: unknown
  settings?: AppearanceSettingsInput | null
}

export interface ResolvedAppearance {
  theme: ThemeId
  colorMode: ColorMode
  settings: AppearanceSettings
}

export function resolveAppearance(input: AppearanceInput = {}): ResolvedAppearance {
  const settings = normalizeAppearanceSettings(input.settings)

  const theme = isThemeId(input.savedTheme) && settings.enabledThemes.includes(input.savedTheme)
    ? input.savedTheme
    : settings.defaultTheme
  const colorMode = isColorMode(input.savedColorMode)
    ? input.savedColorMode
    : settings.defaultColorMode

  return { theme, colorMode, settings }
}
