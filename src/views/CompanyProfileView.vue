<script setup>
import { ref, reactive, onMounted } from 'vue'
import { api, upload } from '../api'
import { useToast } from '../stores/toast'

const toast = useToast()
const loading = ref(true)
const error = ref('')
const saving = ref(false)
const profile = ref(null)
const form = reactive({ companyName: '', industry: '', companySize: '', website: '', address: '', description: '' })
const sizes = ['1-10', '11-50', '51-200', '201-500', 'Trên 500']

function fill(p) {
  profile.value = p
  Object.assign(form, {
    companyName: p.companyName || '', industry: p.industry || '', companySize: p.companySize || '',
    website: p.website || '', address: p.address || '', description: p.description || '',
  })
}

onMounted(async () => {
  try { fill(await api('/api/company/me')) } catch (e) { error.value = e.message } finally { loading.value = false }
})

async function save() {
  saving.value = true
  try {
    const res = await api('/api/company/me', { method: 'PUT', body: { ...form } })
    fill(res.profile)
    toast.success(res.message)
  } catch (e) { toast.error(e.message) } finally { saving.value = false }
}

async function onImage(kind, e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    const res = await upload('/api/company/me/images', file, { kind })
    if (kind === 'logo') profile.value.logoUrl = res.url
    else if (kind === 'cover') profile.value.coverUrl = res.url
    else profile.value.gallery.push(res.image)
    toast.success(res.message)
  } catch (err) { toast.error(err.message) }
}
async function removeImage(kind) {
  try {
    await api(`/api/company/me/${kind}`, { method: 'DELETE' })
    profile.value[kind === 'logo' ? 'logoUrl' : 'coverUrl'] = null
    toast.success('Đã xóa ảnh')
  } catch (err) { toast.error(err.message) }
}
async function removeGallery(img) {
  try {
    await api(`/api/company/me/images/${img.id}`, { method: 'DELETE' })
    profile.value.gallery = profile.value.gallery.filter((x) => x.id !== img.id)
  } catch (err) { toast.error(err.message) }
}
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Doanh nghiệp</span>
      <h1>Hồ sơ doanh nghiệp</h1>
      <p>Hồ sơ chỉn chu giúp Freelancer tin tưởng khi nhận dự án của bạn.</p>
    </div>
    <router-link v-if="profile" :to="`/companies/${profile.id}`" class="btn btn-ghost">Xem hồ sơ công khai</router-link>
  </div>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <template v-else>
    <section class="card profile-hero pf-section">
      <div class="cover" :style="profile.coverUrl ? { backgroundImage: `url(${profile.coverUrl})` } : {}"></div>
      <div class="info">
        <div class="logo-box lg"><img v-if="profile.logoUrl" :src="profile.logoUrl" alt="Logo" /><b v-else style="color:var(--muted)">Logo</b></div>
        <div class="who">
          <h1 style="font-size:1.4rem">{{ form.companyName || 'Tên doanh nghiệp' }}</h1>
          <p class="headline" style="margin:0">{{ profile.email }}</p>
        </div>
        <div class="actions">
          <label class="btn btn-ghost btn-sm">{{ profile.logoUrl ? 'Đổi logo' : 'Tải logo' }}<input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onImage('logo', $event)" /></label>
          <label class="btn btn-ghost btn-sm">{{ profile.coverUrl ? 'Đổi ảnh bìa' : 'Tải ảnh bìa' }}<input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onImage('cover', $event)" /></label>
          <button v-if="profile.logoUrl" class="btn btn-danger-ghost btn-sm" @click="removeImage('logo')">Xóa logo</button>
          <button v-if="profile.coverUrl" class="btn btn-danger-ghost btn-sm" @click="removeImage('cover')">Xóa ảnh bìa</button>
        </div>
      </div>
    </section>

    <form @submit.prevent="save">
      <section class="card pf-section"><div class="card-pad">
        <h2>Thông tin doanh nghiệp</h2>
        <div class="field"><label for="cn">Tên doanh nghiệp</label><input id="cn" v-model="form.companyName" class="input" required maxlength="255" /></div>
        <div class="grid-3">
          <div class="field"><label for="ind">Lĩnh vực hoạt động</label><input id="ind" v-model="form.industry" class="input" maxlength="255" placeholder="Công nghệ thông tin" /></div>
          <div class="field">
            <label for="sz">Quy mô nhân sự</label>
            <select id="sz" v-model="form.companySize" class="select"><option value="">Chưa chọn</option><option v-for="s in sizes" :key="s" :value="s">{{ s }}</option></select>
          </div>
          <div class="field"><label for="web">Website</label><input id="web" v-model="form.website" class="input" type="url" maxlength="500" placeholder="https://" /></div>
        </div>
        <div class="field"><label for="addr">Địa chỉ</label><input id="addr" v-model="form.address" class="input" maxlength="500" /></div>
        <div class="field"><label for="desc">Giới thiệu doanh nghiệp</label><textarea id="desc" v-model="form.description" class="textarea" rows="5" maxlength="5000"></textarea></div>
        <button class="btn btn-primary" :disabled="saving">{{ saving ? 'Đang lưu…' : 'Lưu hồ sơ' }}</button>
      </div></section>
    </form>

    <section class="card pf-section"><div class="card-pad">
      <div class="page-head" style="margin-bottom:12px">
        <div><h2>Hình ảnh doanh nghiệp</h2><p class="sub" style="margin:0">Tối đa 10 ảnh (JPG, PNG, WebP, dưới 3 MB).</p></div>
        <label v-if="profile.gallery.length < 10" class="btn btn-ghost btn-sm">+ Thêm ảnh<input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onImage('gallery', $event)" /></label>
      </div>
      <p v-if="!profile.gallery.length" class="hint">Chưa có ảnh nào. Hãy thêm ảnh văn phòng, đội ngũ hoặc sản phẩm.</p>
      <div v-else class="gallery">
        <a v-for="img in profile.gallery" :key="img.id" class="thumb" :href="img.url" target="_blank" rel="noopener">
          <img :src="img.url" :alt="img.originalName" />
          <button type="button" class="x" :aria-label="`Xóa ${img.originalName}`" @click.prevent="removeGallery(img)">×</button>
        </a>
      </div>
    </div></section>
  </template>
</template>
