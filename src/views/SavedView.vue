<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import { dateVN } from '../format'
import Avatar from '../components/Avatar.vue'
import RatingStars from '../components/RatingStars.vue'
import Pagination from '../components/Pagination.vue'

const auth = useAuth()
const toast = useToast()
const items = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')
const editing = ref(null)
const draft = ref('')
const heading = computed(() => (auth.isEmployer ? 'Freelancer đã lưu' : 'Doanh nghiệp đã lưu'))

async function load(page = 1) {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/saved-profiles', { query: { page } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) { error.value = e.message } finally { loading.value = false }
}
onMounted(() => load())

async function remove(s) {
  try {
    await api(`/api/saved-profiles/${s.id}`, { method: 'DELETE' })
    toast.success('Đã bỏ lưu hồ sơ')
    await load(items.value.length === 1 && pagination.value.page > 1 ? pagination.value.page - 1 : pagination.value.page)
  } catch (e) { toast.error(e.message) }
}

function edit(s) { editing.value = s.id; draft.value = s.note || '' }
async function saveNote(s) {
  try {
    const res = await api(`/api/saved-profiles/${s.id}`, { method: 'PUT', body: { note: draft.value } })
    s.note = res.saved.note
    editing.value = null
    toast.success('Đã cập nhật ghi chú')
  } catch (e) { toast.error(e.message) }
}

const link = (t) => (t.role === 'freelancer' ? `/freelancers/${t.id}` : `/companies/${t.id}`)
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Hồ sơ đã lưu</span>
      <h1>{{ heading }}</h1>
      <p>Những hồ sơ bạn đã đánh dấu để liên hệ sau.</p>
    </div>
  </div>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="!items.length" class="card empty">
    <h3>Bạn chưa lưu hồ sơ nào</h3>
    <p>{{ auth.isEmployer ? 'Tìm Freelancer và bấm “Lưu hồ sơ” để lưu lại.' : 'Mở hồ sơ doanh nghiệp và bấm “Lưu hồ sơ” để lưu lại.' }}</p>
    <router-link :to="auth.isEmployer ? '/freelancers' : '/'" class="btn btn-primary">{{ auth.isEmployer ? 'Tìm Freelancer' : 'Xem việc làm' }}</router-link>
  </div>
  <div v-else class="dir-list">
    <article v-for="s in items" :key="s.id" class="card dir-card">
      <Avatar v-if="s.target.role === 'freelancer'" :src="s.target.avatarUrl" :name="s.target.name" :size="60" />
      <div v-else class="logo-box" style="width:60px;height:60px"><img v-if="s.target.logoUrl" :src="s.target.logoUrl" alt="" /><b v-else style="color:var(--muted)">{{ s.target.companyName[0] }}</b></div>
      <div class="body">
        <h3><router-link :to="link(s.target)">{{ s.target.role === 'freelancer' ? s.target.name : s.target.companyName }}</router-link></h3>
        <p class="headline">{{ s.target.role === 'freelancer' ? (s.target.headline || 'Freelancer') : (s.target.industry || 'Doanh nghiệp') }}</p>
        <div class="meta"><span>Đã lưu {{ dateVN(s.savedAt) }}</span><span v-if="s.note && editing !== s.id">Ghi chú: {{ s.note }}</span></div>
        <form v-if="editing === s.id" class="note-edit" @submit.prevent="saveNote(s)">
          <input v-model="draft" class="input" maxlength="500" placeholder="Ghi chú (tối đa 500 ký tự)" aria-label="Ghi chú" />
          <button class="btn btn-primary btn-sm">Lưu</button>
          <button type="button" class="btn btn-ghost btn-sm" @click="editing = null">Hủy</button>
        </form>
      </div>
      <div class="side">
        <RatingStars :avg="s.target.ratingAvg" :count="s.target.ratingCount" />
        <button class="btn btn-ghost btn-sm" @click="edit(s)">{{ s.note ? 'Sửa ghi chú' : 'Thêm ghi chú' }}</button>
        <button class="btn btn-danger-ghost btn-sm" @click="remove(s)">Bỏ lưu</button>
      </div>
    </article>
  </div>
  <Pagination :pagination="pagination" @change="load" />
</template>
