<script setup>
import { ref, reactive, onMounted } from 'vue'
import { api, upload } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import Avatar from '../components/Avatar.vue'
import ConfirmModal from '../components/ConfirmModal.vue'

const auth = useAuth()
const toast = useToast()

const loading = ref(true)
const error = ref('')
const saving = ref(false)
const profile = ref(null)
const categories = ref([])
const avatarUrl = ref(null)

const form = reactive({
  name: '', headline: '', categoryId: '', location: '', experienceYears: 0, portfolioUrl: '', bio: '',
  skills: [], experience: [],
})
const skillInput = ref('')
const skillHints = ref([])

// Sản phẩm portfolio
const itemForm = reactive({ id: null, title: '', description: '', projectUrl: '' })
const itemOpen = ref(false)
const itemBusy = ref(false)
const confirmItem = ref(null)

function fill(p) {
  profile.value = p
  Object.assign(form, {
    name: p.name || '', headline: p.headline || '', categoryId: p.categoryId || '', location: p.location || '',
    experienceYears: p.experienceYears || 0, portfolioUrl: p.portfolioUrl || '', bio: p.bio || '',
    skills: [...p.skills], experience: (p.experience || []).map((e) => ({ ...e })),
  })
}

async function load() {
  try {
    const [p, cats] = await Promise.all([api('/api/profiles/me'), api('/api/categories')])
    categories.value = cats
    fill(p)
    // Ảnh đại diện nằm trong hồ sơ công khai của chính mình
    avatarUrl.value = p.avatarUrl
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function save() {
  saving.value = true
  try {
    const res = await api('/api/profiles/me', {
      method: 'PUT',
      body: {
        name: form.name,
        headline: form.headline,
        categoryId: form.categoryId || null,
        location: form.location,
        experienceYears: Number(form.experienceYears) || 0,
        portfolioUrl: form.portfolioUrl,
        bio: form.bio,
        skills: form.skills,
        experience: form.experience,
      },
    })
    fill(res.profile)
    auth.user.name = res.profile.name
    toast.success(res.message)
  } catch (e) {
    toast.error(e.message)
  } finally {
    saving.value = false
  }
}

// Kỹ năng
let hintTimer
function onSkillInput() {
  clearTimeout(hintTimer)
  const q = skillInput.value.trim()
  if (!q) { skillHints.value = []; return }
  hintTimer = setTimeout(async () => {
    try { skillHints.value = (await api('/api/skills', { query: { q } })).map((s) => s.name) } catch { skillHints.value = [] }
  }, 200)
}
function addSkill(name = skillInput.value) {
  const v = name.trim().replace(/\s+/g, ' ')
  if (!v) return
  if (form.skills.length >= 30) { toast.error('Tối đa 30 kỹ năng'); return }
  if (!form.skills.some((s) => s.toLowerCase() === v.toLowerCase())) form.skills.push(v)
  skillInput.value = ''
  skillHints.value = []
}
const removeSkill = (i) => form.skills.splice(i, 1)

const addExp = () => form.experience.push({ company: '', position: '', from: '', to: '', description: '' })
const removeExp = (i) => form.experience.splice(i, 1)

// Ảnh đại diện
async function onAvatar(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    const res = await upload('/api/me/avatar', file)
    avatarUrl.value = res.avatarUrl
    toast.success(res.message)
  } catch (err) { toast.error(err.message) }
}
async function removeAvatar() {
  try {
    toast.success((await api('/api/me/avatar', { method: 'DELETE' })).message)
    avatarUrl.value = null
  } catch (err) { toast.error(err.message) }
}

// CV
async function onCv(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    const res = await upload('/api/profiles/me/cv', file)
    profile.value.cv = res.cv
    toast.success(res.message)
  } catch (err) { toast.error(err.message) }
}
async function removeCv() {
  try {
    toast.success((await api('/api/profiles/me/cv', { method: 'DELETE' })).message)
    profile.value.cv = null
  } catch (err) { toast.error(err.message) }
}

// Portfolio
function openItem(item) {
  Object.assign(itemForm, item ? { id: item.id, title: item.title, description: item.description || '', projectUrl: item.projectUrl || '' }
    : { id: null, title: '', description: '', projectUrl: '' })
  itemOpen.value = true
}
async function saveItem() {
  itemBusy.value = true
  try {
    const body = { title: itemForm.title, description: itemForm.description, projectUrl: itemForm.projectUrl }
    const res = itemForm.id
      ? await api(`/api/profiles/me/portfolio/${itemForm.id}`, { method: 'PUT', body })
      : await api('/api/profiles/me/portfolio', { method: 'POST', body })
    const list = profile.value.portfolio
    const at = list.findIndex((x) => x.id === res.item.id)
    if (at >= 0) list[at] = res.item
    else list.push(res.item)
    itemOpen.value = false
    toast.success(res.message)
  } catch (err) { toast.error(err.message) } finally { itemBusy.value = false }
}
async function deleteItem() {
  const item = confirmItem.value
  try {
    toast.success((await api(`/api/profiles/me/portfolio/${item.id}`, { method: 'DELETE' })).message)
    profile.value.portfolio = profile.value.portfolio.filter((x) => x.id !== item.id)
  } catch (err) { toast.error(err.message) } finally { confirmItem.value = null }
}
async function onItemFile(item, e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    const res = await upload(`/api/profiles/me/portfolio/${item.id}/files`, file)
    item.files.push(res.file)
    toast.success(res.message)
  } catch (err) { toast.error(err.message) }
}
async function deleteItemFile(item, f) {
  try {
    await api(`/api/profiles/me/portfolio/${item.id}/files/${f.id}`, { method: 'DELETE' })
    item.files = item.files.filter((x) => x.id !== f.id)
  } catch (err) { toast.error(err.message) }
}

const isImage = (f) => f.mime && f.mime.startsWith('image/')
const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB')
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Freelancer</span>
      <h1>Hồ sơ năng lực của tôi</h1>
      <p>Hồ sơ đầy đủ giúp doanh nghiệp tìm thấy và tin tưởng bạn.</p>
    </div>
    <router-link v-if="profile" :to="`/freelancers/${profile.id}`" class="btn btn-ghost">Xem hồ sơ công khai</router-link>
  </div>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <template v-else>
    <section class="card card-pad pf-section">
      <div class="pf-head">
        <Avatar :src="avatarUrl" :name="form.name" :size="84" />
        <div class="who">
          <h2>{{ form.name }}</h2>
          <p>{{ profile.email }}</p>
        </div>
        <div class="pf-actions">
          <label class="btn btn-ghost btn-sm">
            Đổi ảnh đại diện
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onAvatar" />
          </label>
          <button v-if="avatarUrl" class="btn btn-danger-ghost btn-sm" @click="removeAvatar">Xóa ảnh</button>
        </div>
      </div>
    </section>

    <form @submit.prevent="save">
      <section class="card pf-section"><div class="card-pad">
        <h2>Thông tin cơ bản</h2>
        <p class="sub">Tiêu đề giới thiệu là dòng đầu tiên doanh nghiệp nhìn thấy khi tìm kiếm.</p>
        <div class="grid-2">
          <div class="field"><label for="name">Họ tên</label><input id="name" v-model="form.name" class="input" required maxlength="255" /></div>
          <div class="field">
            <label for="cat">Lĩnh vực chính</label>
            <select id="cat" v-model="form.categoryId" class="select">
              <option value="">Chưa chọn</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
        </div>
        <div class="field"><label for="headline">Tiêu đề giới thiệu</label><input id="headline" v-model="form.headline" class="input" maxlength="255" placeholder="Ví dụ: Lập trình viên Laravel và Vue" /></div>
        <div class="grid-3">
          <div class="field"><label for="loc">Nơi sinh sống</label><input id="loc" v-model="form.location" class="input" maxlength="255" placeholder="Cần Thơ" /></div>
          <div class="field"><label for="yrs">Số năm kinh nghiệm</label><input id="yrs" v-model.number="form.experienceYears" class="input" type="number" min="0" max="60" /></div>
          <div class="field"><label for="url">Liên kết portfolio</label><input id="url" v-model="form.portfolioUrl" class="input" type="url" maxlength="500" placeholder="https://" /></div>
        </div>
        <div class="field"><label for="bio">Giới thiệu bản thân</label><textarea id="bio" v-model="form.bio" class="textarea" maxlength="5000" rows="5"></textarea></div>
      </div></section>

      <section class="card pf-section"><div class="card-pad">
        <h2>Kỹ năng</h2>
        <p class="sub">Tối đa 30 kỹ năng. Nhấn Enter để thêm.</p>
        <div class="tags">
          <span v-for="(s, i) in form.skills" :key="s" class="tag">{{ s }}<button type="button" :aria-label="`Xóa ${s}`" @click="removeSkill(i)">×</button></span>
          <small v-if="!form.skills.length" class="hint">Chưa có kỹ năng nào.</small>
        </div>
        <div class="toolbar" style="margin-bottom:0">
          <input v-model="skillInput" class="input" list="skill-hints" maxlength="50" placeholder="Nhập kỹ năng, ví dụ Photoshop" @input="onSkillInput" @keydown.enter.prevent="addSkill()" />
          <datalist id="skill-hints"><option v-for="h in skillHints" :key="h" :value="h" /></datalist>
          <button type="button" class="btn btn-ghost" @click="addSkill()">Thêm</button>
        </div>
      </div></section>

      <section class="card pf-section"><div class="card-pad">
        <h2>Kinh nghiệm làm việc</h2>
        <p class="sub">Tối đa 20 mục.</p>
        <div v-for="(e, i) in form.experience" :key="i" class="exp-row">
          <div class="top">
            <input v-model="e.company" class="input" placeholder="Công ty" maxlength="255" required />
            <input v-model="e.position" class="input" placeholder="Vị trí" maxlength="255" />
            <input v-model="e.from" class="input" placeholder="Từ (2022-01)" maxlength="20" />
            <input v-model="e.to" class="input" placeholder="Đến" maxlength="20" />
          </div>
          <div class="bottom">
            <input v-model="e.description" class="input" placeholder="Mô tả ngắn công việc" maxlength="1000" />
            <button type="button" class="btn btn-danger-ghost btn-sm" @click="removeExp(i)">Xóa</button>
          </div>
        </div>
        <button v-if="form.experience.length < 20" type="button" class="btn btn-ghost btn-sm" @click="addExp">+ Thêm kinh nghiệm</button>
      </div></section>

      <div class="pf-section"><button class="btn btn-primary" :disabled="saving">{{ saving ? 'Đang lưu…' : 'Lưu hồ sơ' }}</button></div>
    </form>

    <section class="card pf-section"><div class="card-pad">
      <h2>CV</h2>
      <p class="sub">Tệp PDF, tối đa 5 MB. Tải CV mới sẽ thay CV cũ.</p>
      <div v-if="profile.cv" class="file-line">
        <span class="name">{{ profile.cv.originalName }}</span>
        <small>{{ kb(profile.cv.size) }}</small>
        <a :href="profile.cv.url" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Xem</a>
        <button class="btn btn-danger-ghost btn-sm" @click="removeCv">Xóa</button>
      </div>
      <label class="btn btn-ghost btn-sm" :style="profile.cv ? 'margin-top:12px' : ''">
        {{ profile.cv ? 'Thay CV' : 'Tải CV lên' }}
        <input type="file" accept="application/pdf" hidden @change="onCv" />
      </label>
    </div></section>

    <section class="card pf-section"><div class="card-pad">
      <div class="page-head" style="margin-bottom:12px">
        <div><h2>Sản phẩm đã thực hiện</h2><p class="sub" style="margin:0">Tối đa 20 sản phẩm, mỗi sản phẩm tối đa 5 tệp (ảnh hoặc PDF, dưới 3 MB).</p></div>
        <button class="btn btn-ghost btn-sm" @click="openItem(null)">+ Thêm sản phẩm</button>
      </div>

      <div v-if="itemOpen" class="exp-row" style="background:var(--paper)">
        <div class="field"><label>Tên sản phẩm</label><input v-model="itemForm.title" class="input" maxlength="255" required /></div>
        <div class="field"><label>Mô tả</label><textarea v-model="itemForm.description" class="textarea" rows="3" maxlength="3000"></textarea></div>
        <div class="field"><label>Liên kết</label><input v-model="itemForm.projectUrl" class="input" type="url" maxlength="500" placeholder="https://" /></div>
        <div class="row-actions">
          <button class="btn btn-primary btn-sm" :disabled="itemBusy || !itemForm.title" @click="saveItem">Lưu sản phẩm</button>
          <button class="btn btn-ghost btn-sm" @click="itemOpen = false">Hủy</button>
        </div>
      </div>

      <p v-if="!profile.portfolio.length && !itemOpen" class="hint">Chưa có sản phẩm nào.</p>
      <article v-for="item in profile.portfolio" :key="item.id" class="work-item">
        <h3>{{ item.title }}</h3>
        <p v-if="item.description">{{ item.description }}</p>
        <a v-if="item.projectUrl" :href="item.projectUrl" target="_blank" rel="noopener">{{ item.projectUrl }}</a>
        <div v-if="item.files.length" class="thumbs">
          <a v-for="f in item.files" :key="f.id" class="thumb" :href="f.url" target="_blank" rel="noopener" :title="f.originalName">
            <img v-if="isImage(f)" :src="f.url" :alt="f.originalName" />
            <span v-else>PDF</span>
            <button type="button" class="x" :aria-label="`Xóa ${f.originalName}`" @click.prevent="deleteItemFile(item, f)">×</button>
          </a>
        </div>
        <div class="row-actions">
          <label v-if="item.files.length < 5" class="btn btn-ghost btn-sm">+ Tệp<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden @change="onItemFile(item, $event)" /></label>
          <button class="btn btn-ghost btn-sm" @click="openItem(item)">Sửa</button>
          <button class="btn btn-danger-ghost btn-sm" @click="confirmItem = item">Xóa</button>
        </div>
      </article>
    </div></section>

    <ConfirmModal v-if="confirmItem" title="Xóa sản phẩm" :message="`Xóa sản phẩm “${confirmItem.title}” và các tệp đính kèm?`" confirm-text="Xóa" danger @confirm="deleteItem" @cancel="confirmItem = null" />
  </template>
</template>
