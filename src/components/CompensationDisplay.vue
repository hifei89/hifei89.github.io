<script setup lang="ts">
import type { PublicSensitiveValue } from '../lib/sensitive'

defineProps<{
  entry?: PublicSensitiveValue
}>()
</script>

<template>
  <span
    v-if="entry"
    class="compensation"
    :class="{ 'compensation--masked': entry.masked }"
  >
    <span class="compensation__label">薪资</span>
    <span class="compensation__value">{{ entry.value }}</span>
  </span>
</template>
