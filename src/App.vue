<script setup lang="ts">
import type { Component } from 'vue'
import { computed, nextTick, ref, watch } from 'vue'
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

// Keeps focus on the option that was just chosen without drawing the focus cue.
// The cue returns once focus moves to another element, so Tab navigation stays visible.
function focusQuietly(option: HTMLElement | null) {
  if (!option) {
    return
  }
  option.dataset.quietFocus = ''
  option.addEventListener('blur', () => {
    // Leaving the window also fires blur, but the option stays the active element
    // and the browser focuses it again on return.
    if (document.activeElement !== option) {
      delete option.dataset.quietFocus
    }
  })
  option.focus({ preventScroll: true })
}

async function setTheme(theme: ThemeId) {
  if (!availableThemes.value.some((item) => item.id === theme)) {
    return
  }
  savedTheme.value = theme
  writeThemePreference(theme, storage)

  // The controls live inside each theme's header, so switching remounts them.
  await nextTick()
  focusQuietly(document.querySelector<HTMLElement>('.theme-switcher [aria-pressed="true"]'))
}

function setColorMode(colorMode: ColorMode) {
  savedColorMode.value = colorMode
  writeColorModePreference(colorMode, storage)
  focusQuietly(document.activeElement?.closest<HTMLElement>('.appearance-option') ?? null)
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
    <component
      :is="activeThemeComponent"
      :resume="resume"
      :sensitive="sensitive"
    >
      <template #appearance>
        <AppearanceControls
          :themes="availableThemes"
          :theme="appearance.theme"
          :color-mode="appearance.colorMode"
          @update:theme="setTheme"
          @update:color-mode="setColorMode"
        />
      </template>
    </component>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}
</style>
