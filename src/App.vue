<script setup lang="ts">
import { resume } from './content/loadResume'
import ClassicResume from './themes/classic/ClassicResume.vue'
</script>

<template>
  <ClassicResume :resume="resume" />
</template>
