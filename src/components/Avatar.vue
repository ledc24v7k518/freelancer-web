<script setup>
import { computed } from 'vue'

const props = defineProps({
  src: { type: String, default: null },
  name: { type: String, default: '' },
  size: { type: Number, default: 48 },
})

const initials = computed(() => {
  const parts = (props.name || '?').trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
})
</script>

<template>
  <span class="avatar" :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.38 + 'px' }">
    <img v-if="src" :src="src" :alt="name" />
    <template v-else>{{ initials }}</template>
  </span>
</template>
