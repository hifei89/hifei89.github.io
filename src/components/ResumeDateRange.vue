<script setup lang="ts">
import { computed } from 'vue'
import { formatMonth } from '../lib/formatDate'

const props = defineProps<{
  start: string
  end: string | null
  current?: boolean
}>()

const startLabel = computed(() => formatMonth(props.start))
const endLabel = computed(() => (props.end ? formatMonth(props.end) : ''))
</script>

<template>
  <span class="date-range">
    <time :datetime="start">{{ startLabel }}</time>
    <span
      class="date-range__separator"
      aria-hidden="true"
    >—</span>
    <time
      v-if="!current && end"
      :datetime="end"
    >{{ endLabel }}</time>
    <span v-else>至今</span>
  </span>
</template>
