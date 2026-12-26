<script setup lang="ts">
import type { ColorMode } from '../themes/registry'

defineProps<{
  modelValue: ColorMode
}>()

const emit = defineEmits<{
  'update:modelValue': [mode: ColorMode]
}>()
</script>

<template>
  <div
    class="appearance-options"
    role="group"
    aria-label="明暗模式"
  >
    <button
      type="button"
      class="appearance-option"
      :aria-pressed="modelValue === 'light'"
      @click="emit('update:modelValue', 'light')"
    >
      <svg
        class="appearance-option__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="12"
          cy="12"
          r="4"
        />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
      <span>浅色</span>
    </button>
    <button
      type="button"
      class="appearance-option"
      :aria-pressed="modelValue === 'dark'"
      @click="emit('update:modelValue', 'dark')"
    >
      <svg
        class="appearance-option__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M20.5 14.1A8.5 8.5 0 0 1 9.9 3.5 8.5 8.5 0 1 0 20.5 14.1Z" />
      </svg>
      <span>深色</span>
    </button>
  </div>
</template>
