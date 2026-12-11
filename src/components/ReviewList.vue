<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from '../api'
import { dateVN } from '../format'
import Avatar from './Avatar.vue'
import Pagination from './Pagination.vue'

// Danh sách đánh giá nhận được của một người dùng, hiển thị trên hồ sơ công khai.
const props = defineProps({ userId: { type: Number, required: true } })
const items = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')

async function load(page = 1) {
  loading.value = true
  error.value = ''
  try {
    const res = await api(`/api/users/${props.userId}/reviews`, { query: { page, perPage: 5 } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
onMounted(() => load())
watch(() => props.userId, () => load())
</script>

<template>
  <section class="card card-pad pf-section">
    <h2>Đánh giá</h2>
    <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
    <p v-else-if="error" class="hint">{{ error }}</p>
    <p v-else-if="!items.length" class="hint">Chưa có đánh giá nào.</p>
    <div v-else class="stack">
      <article v-for="r in items" :key="r.id" class="review">
        <Avatar :src="r.reviewer?.avatarUrl" :name="r.reviewer?.name || '?'" :size="40" />
        <div>
          <div class="review-head"><b>{{ r.reviewer?.name }}</b><span class="stars" :aria-label="r.rating + ' sao'">{{ '★'.repeat(r.rating) }}<i>{{ '★'.repeat(5 - r.rating) }}</i></span></div>
          <small class="hint">Dự án “{{ r.projectTitle }}” · {{ dateVN(r.createdAt) }}</small>
          <p v-if="r.comment" class="review-text">{{ r.comment }}</p>
        </div>
      </article>
    </div>
    <Pagination :pagination="pagination" @change="load" />
  </section>
</template>
