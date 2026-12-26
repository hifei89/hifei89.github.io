<script setup lang="ts">
import type { Component } from 'vue'
import { computed, ref, watch } from 'vue'
import AppearanceControls from './components/AppearanceControls.vue'
import { resume } from './content/loadResume'
import { getBrowserStorage, readColorModePreference, readThemePreference, writeColorModePreference, writeThemePreference } from './lib/preferences'
import { BUILT_IN_APPEARANCE_SETTINGS, normalizeAppearanceSettings, resolveAppearance } from './lib/themeResolver'
import ClassicResume from './themes/classic/ClassicResume.vue'
import MinimalResume from './themes/minimal/MinimalResume.vue'
import ModernResume from './themes/modern/ModernResume.vue'
import { THEME_DEFINITIONS, THEME_IDS, type ColorMode, type ThemeId } from './themes/registry'

const themeComponents: Partial<Record<ThemeId, Component>> = {
  classic: ClassicResume,
  modern: ModernResume,
  minimal: MinimalResume,
}

const implementedThemeIds = THEME_IDS.filter((themeId) => themeComponents[themeId] !== undefined)
const storage = getBrowserStorage()
const initialSettings = normalizeAppearanceSettings({
  ...BUILT_IN_APPEARANCE_SETTINGS,
  enabledThemes: implementedThemeIds,
})
const initialAppearance = resolveAppearance({
  savedTheme: readThemePreference(storage),
  savedColorMode: readColorModePreference(storage),
  settings: initialSettings,
})

const selectedTheme = ref<ThemeId>(initialAppearance.theme)
const selectedColorMode = ref<ColorMode>(initialAppearance.colorMode)
const appearance = computed(() => resolveAppearance({
  savedTheme: selectedTheme.value,
  savedColorMode: selectedColorMode.value,
  settings: initialSettings,
}))
const availableThemes = computed(() => THEME_DEFINITIONS.filter(
  (theme) => appearance.value.settings.enabledThemes.includes(theme.id),
))
const activeThemeComponent = computed<Component>(
  () => themeComponents[appearance.value.theme] ?? ClassicResume,
)

function setTheme(theme: ThemeId) {
  if (!availableThemes.value.some((item) => item.id === theme)) {
    return
  }
  selectedTheme.value = theme
  writeThemePreference(theme, storage)
}

function setColorMode(colorMode: ColorMode) {
  selectedColorMode.value = colorMode
  writeColorModePreference(colorMode, storage)
}

watch(
  appearance,
  ({ theme, colorMode }) => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.colorMode = colorMode
  },
  { immediate: true },
)
</script>

<template>
  <div class="app-shell">
    <AppearanceControls
      :themes="availableThemes"
      :theme="appearance.theme"
      :color-mode="appearance.colorMode"
      @update:theme="setTheme"
      @update:color-mode="setColorMode"
    />
    <component
      :is="activeThemeComponent"
      :resume="resume"
    />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}
</style>
