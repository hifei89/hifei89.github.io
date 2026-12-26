export const THEME_IDS = ['classic', 'modern', 'minimal'] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const COLOR_MODES = ['light', 'dark'] as const
export type ColorMode = (typeof COLOR_MODES)[number]

export interface ThemeDefinition {
  id: ThemeId
  label: string
  description: string
}

export const THEME_DEFINITIONS: readonly ThemeDefinition[] = [
  {
    id: 'classic',
    label: '经典',
    description: '稳重清晰的双栏履历',
  },
  {
    id: 'modern',
    label: '现代',
    description: '侧栏导向的模块化布局',
  },
  {
    id: 'minimal',
    label: '极简',
    description: '以文字和留白为主的编辑式排版',
  },
]

export const DEFAULT_THEME: ThemeId = 'classic'
export const DEFAULT_COLOR_MODE: ColorMode = 'light'

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value)
}

export function isColorMode(value: unknown): value is ColorMode {
  return typeof value === 'string' && (COLOR_MODES as readonly string[]).includes(value)
}
