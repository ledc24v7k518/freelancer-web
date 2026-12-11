<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import ReviewList from '../components/ReviewList.vue'
import RatingStars from '../components/RatingStars.vue'
import SaveButton from '../components/SaveButton.vue'

const route = useRoute()
const auth = useAuth()
const router = useRouter()
const toast = useToast()
const canChat = computed(() => c.value && !isMine.value && (auth.isEmployer || auth.isFreelancer) && auth.role !== c.value.role)

async function startChat() {
  try {
    const res = await api('/api/conversations', { method: 'POST', body: { userId: c.value.id } })
    router.push(`/messages/${res.conversation.id}`)
  } catch (e) {
    toast.error(e.message)
  }
}
const c = ref(null)
const loading = ref(true)
const error = ref('')
const isMine = computed(() => c.value && auth.user && c.value.id === auth.user.id)

async function load() {
  loading.value = true
  error.value = ''
  try { c.value = await api(`/api/companies/${route.params.id}`) } catch (e) { error.value = e.message } finally { loading.value = false }
}
onMounted(load)
watch(() => route.params.id, load)
</script>

<template>
  <div v-if="error" class="card empty"><h3>{{ error }}</h3><router-link to="/" class="btn btn-ghost">Quay lại</router-link></div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <template v-else>
    <section class="card profile-hero">
      <div class="cover" :style="c.coverUrl ? { backgroundImage: `url(${c.coverUrl})` } : {}"></div>
      <div class="info">
        <div class="logo-box lg"><img v-if="c.logoUrl" :src="c.logoUrl" alt="Logo" /><b v-else style="color:var(--muted)">Logo</b></div>
        <div class="who">
          <h1>{{ c.companyName }}</h1>
          <p class="headline">{{ c.industry || 'Doanh nghiệp' }}</p>
          <div class="meta"><RatingStars :avg="c.ratingAvg" :count="c.ratingCount" /><span v-if="c.address">{{ c.address }}</span></div>
        </div>
        <div class="actions">
          <button v-if="canChat" class="btn btn-dark" @click="startChat">Nhắn tin</button>
          <router-link v-if="isMine" to="/company" class="btn btn-primary">Sửa hồ sơ</router-link>
          <SaveButton v-else-if="auth.isFreelancer" v-model:saved-id="c.savedId" :user-id="c.id" />
        </div>
      </div>
    </section>

    <div class="cols">
      <div>
        <section class="card card-pad pf-section">
          <h2>Giới thiệu</h2>
          <p v-if="c.description" class="prose">{{ c.description }}</p>
          <p v-else class="hint">Doanh nghiệp chưa viết phần giới thiệu.</p>
        </section>
        <section v-if="c.gallery.length" class="card card-pad pf-section">
          <h2>Hình ảnh</h2>
          <div class="gallery"><a v-for="img in c.gallery" :key="img.id" class="thumb" :href="img.url" target="_blank" rel="noopener"><img :src="img.url" :alt="img.originalName" /></a></div>
        </section>
        <ReviewList :user-id="c.id" />
      </div>
      <aside>
        <section class="card card-pad pf-section">
          <h3>Thông tin</h3>
          <div class="side-row"><span>Lĩnh vực</span><b>{{ c.industry || '—' }}</b></div>
          <div class="side-row"><span>Quy mô</span><b>{{ c.companySize ? c.companySize + ' người' : '—' }}</b></div>
          <div class="side-row"><span>Địa chỉ</span><b>{{ c.address || '—' }}</b></div>
          <div v-if="c.website" class="stack" style="margin-top:12px"><a :href="c.website" target="_blank" rel="noopener" class="btn btn-ghost btn-block">Website</a></div>
        </section>
      </aside>
    </div>
  </template>
</template>
