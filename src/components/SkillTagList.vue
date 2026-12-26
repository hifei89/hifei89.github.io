<script setup lang="ts">
defineProps<{
  items: string[]
  label?: string
  tone?: 'default' | 'quiet'
}>()
</script>

<template>
  <ul
    class="tag-list"
    :class="tone ? `tag-list--${tone}` : undefined"
    :aria-label="label"
    role="list"
  >
    <li
      v-for="item in items"
      :key="item"
    >
      <span class="tag">{{ item }}</span>
    </li>
  </ul>
</template>

<style scoped>
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tag-list li {
  min-width: 0;
  max-width: 100%;
}

.tag {
  display: inline-block;
  max-width: 100%;
  padding: 0.24rem 0.58rem;
  border-radius: 4px;
  background: var(--tag-bg);
  color: var(--tag-text);
  font-size: 0.77rem;
  font-weight: 650;
  line-height: 1.55;
  letter-spacing: 0.01em;
  overflow-wrap: anywhere;
}

.tag-list--quiet {
  gap: 0.4rem;
}

.tag-list--quiet .tag {
  padding: 0.18rem 0.48rem;
  border: 1px solid var(--tag-border);
  background: transparent;
  color: var(--tag-text-quiet);
  font-weight: 550;
}
</style>
