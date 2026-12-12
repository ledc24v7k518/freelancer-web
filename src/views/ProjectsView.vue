<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import { money, dateVN } from '../format'
import StatusBadge from '../components/StatusBadge.vue'
import Pagination from '../components/Pagination.vue'

const auth = useAuth()
const toast = useToast()

const categories = ref([])
const items = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')

const q = ref('')
const categoryId = ref('')
const status = ref('')
const minBudget = ref('')
const maxBudget = ref('')
const page = ref(1)

const STATUSES = [
  ['open', 'Đang mở'], ['closed', 'Đã đóng'], ['awaiting_deposit', 'Chờ nạp ký quỹ'], ['in_progress', 'Đang thực hiện'],
  ['awaiting_confirmation', 'Chờ xác nhận'], ['disputed', 'Tranh chấp'], ['completed', 'Hoàn thành'], ['cancelled', 'Đã hủy'],
]

const title = computed(() => (auth.isFreelancer ? 'Việc làm đang mở' : auth.isEmployer ? 'Dự án của tôi' : 'Tất cả dự án'))
const subtitle = computed(() =>
  auth.isFreelancer ? 'Tìm dự án phù hợp với năng lực của bạn và gửi đơn ứng tuyển.'
  : auth.isEmployer ? 'Quản lý các dự án bạn đã đăng và duyệt ứng viên.'
  : 'Giám sát toàn bộ dự án trên hệ thống.')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/projects', { query: { q: q.value.trim(), categoryId: categoryId.value, status: auth.isFreelancer ? '' : status.value, minBudget: minBudget.value, maxBudget: maxBudget.value, page: page.value } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function search() { page.value = 1; load() }
function go(p) { page.value = p; load(); window.scrollTo({ top: 0, behavior: 'smooth' }) }

watch([categoryId, status], search)

onMounted(async () => {
  try { categories.value = await api('/api/categories') } catch (e) { toast.error(e.message) }
  load()
})
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">{{ auth.isAdmin ? 'Quản trị' : 'Dự án' }}</span>
      <h1>{{ title }}</h1>
      <p>{{ subtitle }}</p>
    </div>
    <router-link v-if="auth.isEmployer" to="/projects/new" class="btn btn-primary">+ Đăng dự án mới</router-link>
  </div>

  <form class="toolbar" @submit.prevent="search">
    <input v-model="q" class="input" type="search" placeholder="Tìm theo tiêu đề hoặc mô tả…" aria-label="Từ khóa" />
    <select v-model="categoryId" class="select" aria-label="Danh mục">
      <option value="">Tất cả danh mục</option>
      <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <select v-if="!auth.isFreelancer" v-model="status" class="select" aria-label="Trạng thái">
      <option value="">Mọi trạng thái</option>
      <option v-for="s in STATUSES" :key="s[0]" :value="s[0]">{{ s[1] }}</option>
    </select>
    <input v-model="minBudget" class="input input-budget" type="number" min="0" step="100000" placeholder="Ngân sách từ" aria-label="Ngân sách tối thiểu" />
    <input v-model="maxBudget" class="input input-budget" type="number" min="0" step="100000" placeholder="đến" aria-label="Ngân sách tối đa" />
    <button class="btn btn-dark">Tìm</button>
  </form>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>

  <div v-else-if="!items.length" class="card empty">
    <h3>Chưa có dự án nào</h3>
    <p v-if="auth.isEmployer">Hãy đăng dự án đầu tiên để bắt đầu nhận ứng viên.</p>
    <p v-else>Không có dự án phù hợp với bộ lọc hiện tại.</p>
    <router-link v-if="auth.isEmployer" to="/projects/new" class="btn btn-primary">Đăng dự án</router-link>
  </div>

  <div v-else class="project-list">
    <router-link v-for="p in items" :key="p.id" :to="`${auth.isAdmin ? '/admin' : ''}/projects/${p.id}`" class="card project-card">
      <div style="display: flex; justify-content: space-between; gap: 12px; align-items: flex-start">
        <h3>{{ p.title }}</h3>
        <span v-if="p.category" class="chip">{{ p.category.name }}</span>
      </div>
      <p class="desc">{{ p.description }}</p>
      <div class="meta">
        <span v-if="!auth.isEmployer && p.employer">Đăng bởi <b>{{ p.employer.name }}</b></span>
        <span>Ngân sách <b class="price">{{ p.budget !== null ? money(p.budget) : 'Thỏa thuận' }}</b></span>
        <span v-if="p.deadline">Hạn chót <b>{{ dateVN(p.deadline) }}</b></span>
        <span>Đăng ngày {{ dateVN(p.createdAt) }}</span>
        <StatusBadge v-if="!auth.isFreelancer" :status="p.status" />
      </div>
    </router-link>
  </div>

  <Pagination :pagination="pagination" @change="go" />
</template>
