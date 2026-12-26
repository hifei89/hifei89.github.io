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
    class="appearance-bar"
    role="region"
    aria-label="外观设置"
  >
    <span
      class="appearance-bar__label"
      aria-hidden="true"
    >外观</span>
    <div class="appearance-bar__controls">
      <ThemeSwitcher
        :themes="themes"
        :model-value="theme"
        @update:model-value="emit('update:theme', $event)"
      />
      <span
        class="appearance-bar__divider"
        aria-hidden="true"
      />
      <ColorModeToggle
        :model-value="colorMode"
        @update:model-value="emit('update:color-mode', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
.appearance-bar {
  display: flex;
  align-items: center;
  gap: 0.75rem 1rem;
  width: min(calc(100% - 2.5rem), 70rem);
  margin: 1.25rem auto;
  padding: 0.42rem 0.5rem 0.42rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background: var(--color-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 5%);
}

.appearance-bar__label {
  color: var(--color-text-muted);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  line-height: 1;
}

.appearance-bar__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.75rem;
  margin-left: auto;
}

.appearance-bar__divider {
  width: 1px;
  height: 1.5rem;
  background: var(--color-border);
}

@media (max-width: 640px) {
  .appearance-bar {
    width: calc(100% - 2rem);
    padding: 0.42rem 0.45rem;
  }

  .appearance-bar__label {
    display: none;
  }

  .appearance-bar__controls {
    justify-content: space-between;
    width: 100%;
    gap: 0.4rem;
  }

  .appearance-bar__divider {
    display: none;
  }
}

@media print {
  .appearance-bar {
    display: none;
  }
}
</style>
