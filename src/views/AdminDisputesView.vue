<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { api } from '../api'
import { useToast } from '../stores/toast'
import { money, dateVN } from '../format'
import StatusBadge from '../components/StatusBadge.vue'
import Pagination from '../components/Pagination.vue'

const toast = useToast()
const items = ref([])
const pagination = ref(null)
const loading = ref(true)
const error = ref('')
const status = ref('open')
const page = ref(1)

const selected = ref(null) // tranh chấp đang xử lý
const form = reactive({ resolution: '', adminNote: '' })
const busy = ref(false)
const formError = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/admin/disputes', { query: { status: status.value, page: page.value } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
function go(p) { page.value = p; load() }
watch(status, () => { page.value = 1; load() })
onMounted(load)

function pick(d) { selected.value = d; form.resolution = ''; form.adminNote = ''; formError.value = '' }

async function resolve() {
  formError.value = ''
  if (!form.resolution) { formError.value = 'Hãy chọn quyết định'; return }
  busy.value = true
  try {
    await api(`/api/admin/disputes/${selected.value.id}/resolve`, { method: 'PATCH', body: { resolution: form.resolution, adminNote: form.adminNote.trim() || undefined } })
    toast.success('Đã giải quyết tranh chấp')
    selected.value = null
    await load()
  } catch (e) {
    formError.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page-head">
    <div><span class="eyebrow">Quản trị</span><h1>Tranh chấp</h1></div>
    <div class="row-actions">
      <button class="btn btn-sm" :class="status === 'open' ? 'btn-dark' : 'btn-ghost'" @click="status = 'open'">Đang mở</button>
      <button class="btn btn-sm" :class="status === 'resolved' ? 'btn-dark' : 'btn-ghost'" @click="status = 'resolved'">Đã giải quyết</button>
    </div>
  </div>

  <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="!items.length" class="card empty"><h3>Không có tranh chấp nào</h3><p>{{ status === 'open' ? 'Hiện không có tranh chấp nào đang chờ xử lý.' : 'Chưa có tranh chấp nào được giải quyết.' }}</p></div>
  <div v-else class="stack">
    <article v-for="d in items" :key="d.id" class="card card-pad dispute">
      <div class="top">
        <div>
          <router-link :to="`/projects/${d.projectId}`"><b>{{ d.project?.title }}</b></router-link>
          <div class="meta"><StatusBadge :status="d.project?.status" /><span>Mở ngày {{ dateVN(d.createdAt) }} bởi <b>{{ d.openedBy?.name }}</b> ({{ d.openedBy?.role === 'employer' ? 'doanh nghiệp' : 'Freelancer' }})</span></div>
        </div>
        <b class="price">{{ money(d.project?.agreedPrice) }}</b>
      </div>
      <div class="meta">
        <span>Doanh nghiệp: <b>{{ d.project?.employer?.name }}</b></span>
        <span>Freelancer: <b>{{ d.project?.freelancer?.name }}</b></span>
      </div>
      <p class="dispute-reason">{{ d.reason }}</p>

      <template v-if="d.status === 'resolved'">
        <div class="alert" :class="d.resolution === 'release' ? 'alert-ok' : 'alert-info'" style="margin: 0">
          Quyết định ngày {{ dateVN(d.resolvedAt) }}: <b>{{ d.resolution === 'release' ? 'giải ngân cho Freelancer' : 'hoàn tiền cho doanh nghiệp' }}</b>.
          <span v-if="d.adminNote"> Ghi chú: {{ d.adminNote }}</span>
        </div>
      </template>
      <div v-else-if="selected?.id !== d.id" class="row-actions"><button class="btn btn-primary btn-sm" @click="pick(d)">Xử lý tranh chấp</button></div>
      <form v-else class="resolve" novalidate @submit.prevent="resolve">
        <div v-if="formError" class="alert alert-err">{{ formError }}</div>
        <div class="field">
          <label>Quyết định</label>
          <label class="radio"><input v-model="form.resolution" type="radio" value="release" /> Giải ngân {{ money(d.project?.agreedPrice) }} cho Freelancer</label>
          <label class="radio"><input v-model="form.resolution" type="radio" value="refund" /> Hoàn tiền {{ money(d.project?.agreedPrice) }} cho doanh nghiệp (dự án bị hủy)</label>
        </div>
        <div class="field">
          <label for="note">Ghi chú gửi hai bên (không bắt buộc)</label>
          <textarea id="note" v-model="form.adminNote" class="textarea" style="min-height: 80px" maxlength="2000"></textarea>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="selected = null">Hủy</button>
          <button class="btn btn-primary btn-sm" :disabled="busy">{{ busy ? 'Đang lưu…' : 'Xác nhận quyết định' }}</button>
        </div>
      </form>
    </article>
  </div>
  <Pagination :pagination="pagination" @change="go" />
</template>
