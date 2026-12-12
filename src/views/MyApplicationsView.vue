<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useToast } from '../stores/toast'
import ConfirmModal from '../components/ConfirmModal.vue'
import { money, dateVN } from '../format'
import StatusBadge from '../components/StatusBadge.vue'
import Pagination from '../components/Pagination.vue'

const toast = useToast()
const withdrawing = ref(null)
const busy = ref(false)
const items = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')

async function load(page = 1) {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/applications/me', { query: { page } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
async function withdraw() {
  busy.value = true
  try {
    await api(`/api/applications/${withdrawing.value.id}/withdraw`, { method: 'PATCH' })
    toast.success('Đã rút đơn ứng tuyển')
    withdrawing.value = null
    await load(pagination.value?.page || 1)
  } catch (e) {
    toast.error(e.message)
    withdrawing.value = null
  } finally {
    busy.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Freelancer</span>
      <h1>Đơn ứng tuyển của tôi</h1>
      <p>Theo dõi trạng thái các đơn bạn đã gửi.</p>
    </div>
  </div>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="!items.length" class="card empty">
    <h3>Bạn chưa ứng tuyển dự án nào</h3>
    <p>Xem các dự án đang mở và gửi đơn đầu tiên.</p>
    <router-link to="/" class="btn btn-primary">Xem việc làm</router-link>
  </div>
  <div v-else class="card table-wrap">
    <table class="tbl">
      <thead><tr><th>Dự án</th><th>Doanh nghiệp</th><th class="num">Giá đề xuất</th><th>Ngày gửi</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>
        <tr v-for="a in items" :key="a.id">
          <td><router-link :to="`/projects/${a.projectId}`"><b>{{ a.project?.title }}</b></router-link></td>
          <td>{{ a.project?.employer?.name }}</td>
          <td class="num price">{{ money(a.price) }}</td>
          <td>{{ dateVN(a.appliedAt) }}</td>
          <td><StatusBadge :status="a.status" kind="application" /></td>
          <td><button v-if="a.status === 'pending'" class="btn btn-danger-ghost btn-sm" @click="withdrawing = a">Rút đơn</button></td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pagination :pagination="pagination" @change="load" />
  <ConfirmModal v-if="withdrawing" title="Rút đơn ứng tuyển?" message="Đơn sẽ chuyển sang “Đã rút” và bạn không thể ứng tuyển lại dự án này." confirm-text="Rút đơn" danger :busy="busy" @confirm="withdraw" @cancel="withdrawing = null" />
</template>
