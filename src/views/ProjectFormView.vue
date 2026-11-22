<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import { useToast } from '../stores/toast'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const editId = computed(() => route.params.id)
const categories = ref([])
const form = reactive({ title: '', description: '', categoryId: '', budget: '', deadline: '' })
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const locked = ref(false)

onMounted(async () => {
  try {
    categories.value = await api('/api/categories')
    if (editId.value) {
      const p = await api(`/api/projects/${editId.value}`)
      Object.assign(form, { title: p.title, description: p.description, categoryId: p.categoryId, budget: p.budget ?? '', deadline: p.deadline ?? '' })
      locked.value = p.status !== 'open'
    }
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

async function submit() {
  error.value = ''
  const body = { title: form.title.trim(), description: form.description.trim(), categoryId: form.categoryId ? Number(form.categoryId) : '' }
  body.budget = form.budget === '' ? null : Number(form.budget)
  body.deadline = form.deadline || null
  busy.value = true
  try {
    const res = editId.value
      ? await api(`/api/projects/${editId.value}`, { method: 'PUT', body })
      : await api('/api/projects', { method: 'POST', body })
    toast.success(res.message)
    router.push(`/projects/${res.project.id}`)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Doanh nghiệp</span>
      <h1>{{ editId ? 'Sửa dự án' : 'Đăng dự án mới' }}</h1>
      <p>Mô tả rõ phạm vi và yêu cầu để thu hút đúng ứng viên.</p>
    </div>
  </div>

  <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <form v-else class="card card-pad" style="max-width: 720px" @submit.prevent="submit" novalidate>
    <div v-if="locked" class="alert alert-warn">Dự án này không còn ở trạng thái mở nên không sửa được.</div>
    <div v-if="error" class="alert alert-err">{{ error }}</div>

    <div class="field">
      <label for="title">Tiêu đề</label>
      <input id="title" v-model="form.title" class="input" maxlength="255" :disabled="locked" placeholder="Ví dụ: Thiết kế bộ nhận diện thương hiệu quán cà phê" />
    </div>
    <div class="field">
      <label for="cat">Danh mục</label>
      <select id="cat" v-model="form.categoryId" class="select" :disabled="locked">
        <option value="">Chọn danh mục</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>
    <div class="field">
      <label for="desc">Mô tả công việc</label>
      <textarea id="desc" v-model="form.description" class="textarea" :disabled="locked" placeholder="Phạm vi công việc, yêu cầu kỹ năng, sản phẩm bàn giao…"></textarea>
    </div>
    <div class="grid-2">
      <div class="field">
        <label for="budget">Ngân sách (đ)</label>
        <input id="budget" v-model="form.budget" class="input" type="number" min="0" step="1000" :disabled="locked" placeholder="Để trống nếu thỏa thuận" />
        <div class="hint">Nếu để trống, freelancer phải tự đề xuất mức giá khi ứng tuyển.</div>
      </div>
      <div class="field">
        <label for="deadline">Hạn chót</label>
        <input id="deadline" v-model="form.deadline" class="input" type="date" :disabled="locked" />
      </div>
    </div>
    <div class="row-actions">
      <button class="btn btn-primary" :disabled="busy || locked">{{ busy ? 'Đang lưu…' : editId ? 'Lưu thay đổi' : 'Đăng dự án' }}</button>
      <router-link :to="editId ? `/projects/${editId}` : '/'" class="btn btn-ghost">Hủy</router-link>
    </div>
  </form>
</template>
