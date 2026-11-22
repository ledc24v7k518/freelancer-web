<script setup>
import { ref, reactive, onMounted } from 'vue'
import { api } from '../api'
import { useToast } from '../stores/toast'
import ConfirmModal from '../components/ConfirmModal.vue'

const toast = useToast()
const items = ref([])
const loading = ref(true)
const error = ref('')
const form = reactive({ name: '', description: '' })
const formError = ref('')
const editing = ref(null) // { id, name, description }
const editError = ref('')
const confirmDel = ref(null)
const busy = ref(false)

async function load() {
  try { items.value = await api('/api/categories') } catch (e) { error.value = e.message } finally { loading.value = false }
}
onMounted(load)

async function add() {
  formError.value = ''
  busy.value = true
  try {
    const res = await api('/api/categories', { method: 'POST', body: { name: form.name.trim(), description: form.description.trim() || null } })
    toast.success(res.message)
    form.name = ''; form.description = ''
    await load()
  } catch (e) { formError.value = e.message } finally { busy.value = false }
}

async function save() {
  editError.value = ''
  busy.value = true
  try {
    const res = await api(`/api/categories/${editing.value.id}`, { method: 'PUT', body: { name: editing.value.name.trim(), description: editing.value.description?.trim() || null } })
    toast.success(res.message)
    editing.value = null
    await load()
  } catch (e) { editError.value = e.message } finally { busy.value = false }
}

async function remove() {
  busy.value = true
  try {
    const res = await api(`/api/categories/${confirmDel.value.id}`, { method: 'DELETE' })
    toast.success(res.message)
    await load()
  } catch (e) {
    toast.error(e.message) // 409: danh mục đang có dự án
  } finally { busy.value = false; confirmDel.value = null }
}
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Quản trị</span>
      <h1>Danh mục</h1>
      <p>Các ngành nghề dùng để phân loại dự án.</p>
    </div>
  </div>

  <div class="detail">
    <div>
      <div v-if="error" class="alert alert-err">{{ error }}</div>
      <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
      <div v-else-if="!items.length" class="card empty"><h3>Chưa có danh mục</h3></div>
      <div v-else class="card table-wrap">
        <table class="tbl">
          <thead><tr><th>Tên danh mục</th><th>Mô tả</th><th></th></tr></thead>
          <tbody>
            <tr v-for="c in items" :key="c.id">
              <template v-if="editing && editing.id === c.id">
                <td><input v-model="editing.name" class="input" aria-label="Tên danh mục" /></td>
                <td><input v-model="editing.description" class="input" aria-label="Mô tả" /></td>
                <td class="num">
                  <div class="row-actions" style="justify-content: flex-end">
                    <button class="btn btn-primary btn-sm" :disabled="busy" @click="save">Lưu</button>
                    <button class="btn btn-ghost btn-sm" @click="editing = null">Hủy</button>
                  </div>
                </td>
              </template>
              <template v-else>
                <td><b>{{ c.name }}</b></td>
                <td style="color: var(--muted)">{{ c.description || '—' }}</td>
                <td class="num">
                  <div class="row-actions" style="justify-content: flex-end">
                    <button class="btn btn-ghost btn-sm" @click="editing = { ...c }; editError = ''">Sửa</button>
                    <button class="btn btn-danger-ghost btn-sm" @click="confirmDel = c">Xóa</button>
                  </div>
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="editError" class="alert alert-err" style="margin-top: 12px">{{ editError }}</div>
    </div>

    <form class="card card-pad" @submit.prevent="add" novalidate>
      <h3>Thêm danh mục</h3>
      <div v-if="formError" class="alert alert-err">{{ formError }}</div>
      <div class="field"><label for="n">Tên</label><input id="n" v-model="form.name" class="input" maxlength="100" /></div>
      <div class="field"><label for="d">Mô tả (tùy chọn)</label><input id="d" v-model="form.description" class="input" maxlength="255" /></div>
      <button class="btn btn-primary btn-block" :disabled="busy">Thêm</button>
    </form>
  </div>

  <ConfirmModal v-if="confirmDel" title="Xóa danh mục?" :message="`Xóa danh mục “${confirmDel.name}”. Danh mục đang có dự án sẽ không xóa được.`" confirm-text="Xóa" danger :busy="busy" @confirm="remove" @cancel="confirmDel = null" />
</template>
