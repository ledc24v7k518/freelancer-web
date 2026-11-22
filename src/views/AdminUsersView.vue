<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from '../api'
import { useToast } from '../stores/toast'
import { dateVN } from '../format'
import ConfirmModal from '../components/ConfirmModal.vue'
import Pagination from '../components/Pagination.vue'

const toast = useToast()
const items = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')
const q = ref('')
const role = ref('')
const page = ref(1)
const confirm = ref(null) // { kind: 'lock'|'delete', user }
const busy = ref(false)
const roleLabel = { freelancer: 'Freelancer', employer: 'Doanh nghiệp' }

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/admin/users', { query: { q: q.value.trim(), role: role.value, page: page.value } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
function search() { page.value = 1; load() }
function go(p) { page.value = p; load() }
watch(role, search)
onMounted(load)

async function run() {
  const { kind, user } = confirm.value
  busy.value = true
  try {
    const res = kind === 'lock'
      ? await api(`/api/admin/users/${user.id}/lock`, { method: 'PATCH' })
      : await api(`/api/admin/users/${user.id}`, { method: 'DELETE' })
    toast.success(res.message)
    await load()
  } catch (e) {
    toast.error(e.message) // ví dụ 409: tài khoản đã có dự án nên không xóa được
  } finally {
    busy.value = false
    confirm.value = null
  }
}
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Quản trị</span>
      <h1>Người dùng</h1>
      <p>Khóa, mở khóa hoặc xóa tài khoản Freelancer và Doanh nghiệp.</p>
    </div>
  </div>

  <form class="toolbar" @submit.prevent="search">
    <input v-model="q" class="input" type="search" placeholder="Tìm theo tên hoặc email…" aria-label="Từ khóa" />
    <select v-model="role" class="select" aria-label="Vai trò">
      <option value="">Mọi vai trò</option>
      <option value="freelancer">Freelancer</option>
      <option value="employer">Doanh nghiệp</option>
    </select>
    <button class="btn btn-dark">Tìm</button>
  </form>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="!items.length" class="card empty"><h3>Không có người dùng phù hợp</h3></div>
  <div v-else class="card table-wrap">
    <table class="tbl">
      <thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Ngày tạo</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>
        <tr v-for="u in items" :key="u.id">
          <td><b>{{ u.name }}</b></td>
          <td>{{ u.email }}</td>
          <td>{{ roleLabel[u.role] }}</td>
          <td>{{ dateVN(u.createdAt) }}</td>
          <td><span class="badge" :class="u.isLocked ? 'bad' : 'ok'">{{ u.isLocked ? 'Đã khóa' : 'Hoạt động' }}</span></td>
          <td class="num">
            <div class="row-actions" style="justify-content: flex-end">
              <button class="btn btn-ghost btn-sm" @click="confirm = { kind: 'lock', user: u }">{{ u.isLocked ? 'Mở khóa' : 'Khóa' }}</button>
              <button class="btn btn-danger-ghost btn-sm" @click="confirm = { kind: 'delete', user: u }">Xóa</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pagination :pagination="pagination" @change="go" />

  <ConfirmModal
    v-if="confirm"
    :title="confirm.kind === 'delete' ? 'Xóa tài khoản?' : confirm.user.isLocked ? 'Mở khóa tài khoản?' : 'Khóa tài khoản?'"
    :message="confirm.kind === 'delete'
      ? `Xóa vĩnh viễn ${confirm.user.name} (${confirm.user.email}). Tài khoản đã có dự án hoặc đơn ứng tuyển sẽ không xóa được.`
      : confirm.user.isLocked ? `${confirm.user.name} sẽ đăng nhập lại được.` : `${confirm.user.name} sẽ bị đăng xuất khỏi mọi thiết bị và không đăng nhập được.`"
    :confirm-text="confirm.kind === 'delete' ? 'Xóa' : confirm.user.isLocked ? 'Mở khóa' : 'Khóa'"
    :danger="confirm.kind === 'delete' || !confirm.user.isLocked"
    :busy="busy" @confirm="run" @cancel="confirm = null" />
</template>
