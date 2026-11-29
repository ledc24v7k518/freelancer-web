<script setup>
defineProps({
  avg: { type: Number, default: 0 },
  count: { type: Number, default: 0 },
})
</script>

<template>
  <span class="rating" :class="{ none: !count }">
    <template v-if="count"><span class="star">★</span><b>{{ avg.toFixed(1) }}</b> <small>({{ count }} đánh giá)</small></template>
    <small v-else>Chưa có đánh giá</small>
  </span>
</template>
