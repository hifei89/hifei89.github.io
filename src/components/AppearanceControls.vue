<script setup lang="ts">
import type { ColorMode, ThemeDefinition, ThemeId } from '../themes/registry'
import ColorModeToggle from './ColorModeToggle.vue'
import ThemeSwitcher from './ThemeSwitcher.vue'

defineProps<{
  themes: readonly ThemeDefinition[]
  theme: ThemeId
  colorMode: ColorMode
}>()

const emit = defineEmits<{
  'update:theme': [theme: ThemeId]
  'update:color-mode': [mode: ColorMode]
}>()
</script>

<template>
  <div
    class="appearance-controls"
    role="region"
    aria-label="外观设置"
  >
    <ThemeSwitcher
      :themes="themes"
      :model-value="theme"
      @update:model-value="emit('update:theme', $event)"
    />
    <span
      class="appearance-controls__divider"
      aria-hidden="true"
    />
    <ColorModeToggle
      :model-value="colorMode"
      @update:model-value="emit('update:color-mode', $event)"
    />
  </div>
</template>

<style scoped>
.appearance-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.75rem;
}

.appearance-controls__divider {
  width: 1px;
  height: 1.5rem;
  background: color-mix(in srgb, var(--control-ink, var(--color-text-strong)) 12%, transparent);
}

@media (max-width: 640px) {
  .appearance-controls {
    gap: 0.4rem;
  }

  .appearance-controls__divider {
    display: none;
  }
}

@media print {
  .appearance-controls {
    display: none;
  }
}
</style>
