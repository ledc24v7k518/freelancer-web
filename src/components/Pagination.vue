<script setup>
defineProps({ pagination: { type: Object, default: null } })
defineEmits(['change'])
</script>

<template>
  <div v-if="pagination && pagination.lastPage > 1" class="pagination">
    <button class="btn btn-ghost btn-sm" :disabled="pagination.page <= 1" @click="$emit('change', pagination.page - 1)">‹ Trước</button>
    <span>Trang <b>{{ pagination.page }}</b> / {{ pagination.lastPage }} · {{ pagination.total }} kết quả</span>
    <button class="btn btn-ghost btn-sm" :disabled="pagination.page >= pagination.lastPage" @click="$emit('change', pagination.page + 1)">Sau ›</button>
  </div>
</template>
