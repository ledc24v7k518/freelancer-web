<script setup>
import { ref, reactive, onMounted } from 'vue'
import { api } from '../api'
import { useToast } from '../stores/toast'
import { dateVN } from '../format'
import StarInput from './StarInput.vue'

// Đánh giá hai chiều trên trang dự án đã hoàn thành: mỗi bên đánh giá bên kia một lần.
const props = defineProps({ projectId: { type: Number, required: true }, meId: { type: Number, required: true } })
const toast = useToast()
const reviews = ref([])
const canReview = ref(false)
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const form = reactive({ rating: 0, comment: '' })

async function load() {
  try {
    const res = await api(`/api/projects/${props.projectId}/reviews`)
    reviews.value = res.data
    canReview.value = res.canReview
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function submit() {
  error.value = ''
  if (!form.rating) { error.value = 'Vui lòng chọn số sao'; return }
  busy.value = true
  try {
    await api(`/api/projects/${props.projectId}/reviews`, { method: 'POST', body: { rating: form.rating, comment: form.comment.trim() || undefined } })
    toast.success('Đã gửi đánh giá')
    form.rating = 0
    form.comment = ''
    await load()
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="card card-pad">
    <h3>Đánh giá dự án</h3>
    <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
    <template v-else>
      <div class="stack">
        <article v-for="r in reviews" :key="r.id" class="review">
          <div>
            <div class="review-head"><b>{{ r.reviewer?.id === meId ? 'Bạn' : r.reviewer?.name }}</b> đánh giá <span class="stars" :aria-label="r.rating + ' sao'">{{ '★'.repeat(r.rating) }}<i>{{ '★'.repeat(5 - r.rating) }}</i></span></div>
            <small class="hint">{{ dateVN(r.createdAt) }}</small>
            <p v-if="r.comment" class="review-text">{{ r.comment }}</p>
          </div>
        </article>
      </div>

      <form v-if="canReview" :class="{ 'mt-form': reviews.length }" novalidate @submit.prevent="submit">
        <p class="hint" style="margin-top: 0">Hãy đánh giá bên còn lại của dự án. Bạn chỉ đánh giá được một lần.</p>
        <div v-if="error" class="alert alert-err">{{ error }}</div>
        <div class="field"><StarInput v-model="form.rating" /></div>
        <div class="field">
          <label for="rv-comment">Nhận xét (không bắt buộc)</label>
          <textarea id="rv-comment" v-model="form.comment" class="textarea" style="min-height: 90px" maxlength="1000" placeholder="Chia sẻ trải nghiệm làm việc của bạn…"></textarea>
        </div>
        <button class="btn btn-primary" :disabled="busy">{{ busy ? 'Đang gửi…' : 'Gửi đánh giá' }}</button>
      </form>
      <p v-else-if="!reviews.length" class="hint" style="margin: 0">Chưa có đánh giá nào.</p>
      <p v-else-if="reviews.length === 1" class="hint" style="margin: 12px 0 0">Đang chờ bên còn lại đánh giá.</p>
    </template>
  </section>
</template>
