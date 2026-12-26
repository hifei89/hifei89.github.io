<script setup lang="ts">
import type { ThemeDefinition, ThemeId } from '../themes/registry'

defineProps<{
  themes: readonly ThemeDefinition[]
  modelValue: ThemeId
}>()

const emit = defineEmits<{
  'update:modelValue': [theme: ThemeId]
}>()
</script>

<template>
  <div
    class="appearance-options theme-switcher"
    role="group"
    aria-label="风格主题"
  >
    <button
      v-for="theme in themes"
      :key="theme.id"
      type="button"
      class="appearance-option"
      :aria-pressed="theme.id === modelValue"
      :title="`${theme.label}：${theme.description}`"
      @click="emit('update:modelValue', theme.id)"
    >
      {{ theme.label }}
    </button>
  </div>
</template>
