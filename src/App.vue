<script setup lang="ts">
const name = '沈飞宏'
const headline = 'Python 高级开发 / AI 应用工程'
</script>

<template>
  <main class="shell">
    <p class="eyebrow">
      个人简历
    </p>
    <h1>{{ name }}</h1>
    <p class="headline">
      {{ headline }}
    </p>
  </main>
</template>

<style scoped>
.shell {
  max-width: 72rem;
  margin: 0 auto;
  padding: clamp(2rem, 8vw, 6rem) 1.5rem;
}

.eyebrow {
  margin: 0 0 0.75rem;
  color: #58677c;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.12em;
}

h1 {
  margin: 0;
  color: #1f2937;
  font-size: clamp(2.5rem, 8vw, 5rem);
  line-height: 1.05;
  letter-spacing: 0.02em;
}

.headline {
  margin: 1.25rem 0 0;
  color: #475569;
  font-size: clamp(1.125rem, 3vw, 1.5rem);
}
</style>
