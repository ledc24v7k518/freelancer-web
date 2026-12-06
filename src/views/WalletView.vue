<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { money, dateVN } from '../format'
import Pagination from '../components/Pagination.vue'

const balance = ref(0)
const rows = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')

const TYPE = { release: 'Nhận giải ngân', refund: 'Hoàn tiền' }

async function load(page = 1) {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/wallet', { query: { page } })
    balance.value = res.balance
    rows.value = res.data
    pagination.value = res.pagination
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Tài chính</span>
      <h1>Ví của tôi</h1>
      <p>Tiền giải ngân từ các dự án đã hoàn thành và tiền hoàn lại được ghi vào ví.</p>
    </div>
  </div>

  <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="error" class="alert alert-err">{{ error }}</div>
  <template v-else>
    <section class="card card-pad wallet-balance">
      <span>Số dư hiện tại</span>
      <b>{{ money(balance) }}</b>
    </section>

    <h2>Lịch sử giao dịch</h2>
    <div v-if="!rows.length" class="card empty"><h3>Chưa có giao dịch</h3><p>Giao dịch sẽ xuất hiện khi dự án được xác nhận hoàn thành.</p></div>
    <div v-else class="card table-wrap">
      <table class="tbl">
        <thead><tr><th>Ngày</th><th>Loại</th><th>Dự án</th><th class="num">Số tiền</th><th class="num">Số dư sau</th></tr></thead>
        <tbody>
          <tr v-for="t in rows" :key="t.id">
            <td>{{ dateVN(t.createdAt) }}</td>
            <td><span class="badge" :class="t.type === 'release' ? 'ok' : 'info'">{{ TYPE[t.type] || t.type }}</span></td>
            <td><router-link v-if="t.projectId" :to="`/projects/${t.projectId}`">{{ t.projectTitle || `Dự án #${t.projectId}` }}</router-link></td>
            <td class="num price">+{{ money(t.amount) }}</td>
            <td class="num">{{ money(t.balanceAfter) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <Pagination :pagination="pagination" @change="load" />
  </template>
</template>
