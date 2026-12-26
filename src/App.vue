<script setup lang="ts">
import type { Component } from 'vue'
import { computed, ref, watch } from 'vue'
import AppearanceControls from './components/AppearanceControls.vue'
import { resume } from './content/loadResume'
import { getBrowserStorage, readColorModePreference, readThemePreference, writeColorModePreference, writeThemePreference } from './lib/preferences'
import { DEFAULT_SITE_SETTINGS, loadSiteSettings, type SiteSettings } from './lib/settings'
import { emptyPublicSensitiveData, loadPublicSensitiveData, type PublicSensitiveData } from './lib/sensitive'
import { createSupabasePublicClient } from './lib/supabase'
import { resolveAppearance } from './lib/themeResolver'
import ClassicResume from './themes/classic/ClassicResume.vue'
import MinimalResume from './themes/minimal/MinimalResume.vue'
import ModernResume from './themes/modern/ModernResume.vue'
import { THEME_DEFINITIONS, THEME_IDS, type ColorMode, type ThemeId } from './themes/registry'

const themeComponents: Partial<Record<ThemeId, Component>> = {
  classic: ClassicResume,
  modern: ModernResume,
  minimal: MinimalResume,
}

const storage = getBrowserStorage()
const siteSettings = ref<SiteSettings>(DEFAULT_SITE_SETTINGS)
const sensitive = ref<PublicSensitiveData>(emptyPublicSensitiveData())
const savedTheme = ref<ThemeId | null>(readThemePreference(storage))
const savedColorMode = ref<ColorMode | null>(readColorModePreference(storage))
const appearance = computed(() => resolveAppearance({
  savedTheme: savedTheme.value,
  savedColorMode: savedColorMode.value,
  settings: siteSettings.value,
}))
const availableThemes = computed(() => {
  const implemented = THEME_IDS.filter((themeId) => themeComponents[themeId] !== undefined)
  return THEME_DEFINITIONS.filter((theme) => (
    appearance.value.settings.enabledThemes.includes(theme.id)
    && implemented.includes(theme.id)
  ))
})
const activeThemeComponent = computed<Component>(
  () => themeComponents[appearance.value.theme] ?? ClassicResume,
)

const supabase = createSupabasePublicClient()
if (supabase) {
  void loadSiteSettings(supabase).then((settings) => {
    siteSettings.value = settings
  })
  void loadPublicSensitiveData(supabase).then((data) => {
    sensitive.value = data
  })
}

function setTheme(theme: ThemeId) {
  if (!availableThemes.value.some((item) => item.id === theme)) {
    return
  }
  savedTheme.value = theme
  writeThemePreference(theme, storage)
}

function setColorMode(colorMode: ColorMode) {
  savedColorMode.value = colorMode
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
      :sensitive="sensitive"
    />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}
</style>
