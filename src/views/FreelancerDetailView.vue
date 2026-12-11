<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import ReviewList from '../components/ReviewList.vue'
import Avatar from '../components/Avatar.vue'
import RatingStars from '../components/RatingStars.vue'
import SaveButton from '../components/SaveButton.vue'

const route = useRoute()
const auth = useAuth()
const router = useRouter()
const toast = useToast()
const canChat = computed(() => p.value && !isMine.value && (auth.isEmployer || auth.isFreelancer) && auth.role !== p.value.role)

async function startChat() {
  try {
    const res = await api('/api/conversations', { method: 'POST', body: { userId: p.value.id } })
    router.push(`/messages/${res.conversation.id}`)
  } catch (e) {
    toast.error(e.message)
  }
}
const p = ref(null)
const loading = ref(true)
const error = ref('')
const isMine = computed(() => p.value && auth.user && p.value.id === auth.user.id)

async function load() {
  loading.value = true
  error.value = ''
  try { p.value = await api(`/api/freelancers/${route.params.id}`) } catch (e) { error.value = e.message } finally { loading.value = false }
}
onMounted(load)
watch(() => route.params.id, load)

const isImage = (f) => f.mime && f.mime.startsWith('image/')
</script>

<template>
  <div v-if="error" class="card empty"><h3>{{ error }}</h3><router-link :to="auth.isEmployer ? '/freelancers' : '/'" class="btn btn-ghost">Quay lại</router-link></div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <template v-else>
    <section class="card profile-hero">
      <div class="info nocover">
        <Avatar :src="p.avatarUrl" :name="p.name" :size="96" />
        <div class="who">
          <h1>{{ p.name }}</h1>
          <p class="headline">{{ p.headline || 'Freelancer' }}</p>
          <div class="meta">
            <RatingStars :avg="p.ratingAvg" :count="p.ratingCount" />
            <span v-if="p.location">{{ p.location }}</span>
            <span><b>{{ p.experienceYears }}</b> năm kinh nghiệm</span>
            <span v-if="p.category" class="chip">{{ p.category.name }}</span>
          </div>
        </div>
        <div class="actions">
          <button v-if="canChat" class="btn btn-dark" @click="startChat">Nhắn tin</button>
          <router-link v-if="isMine" to="/profile" class="btn btn-primary">Sửa hồ sơ</router-link>
          <SaveButton v-else-if="auth.isEmployer" v-model:saved-id="p.savedId" :user-id="p.id" />
        </div>
      </div>
    </section>

    <div class="cols">
      <div>
        <section class="card card-pad pf-section">
          <h2>Giới thiệu</h2>
          <p v-if="p.bio" class="prose">{{ p.bio }}</p>
          <p v-else class="hint">Freelancer chưa viết phần giới thiệu.</p>
        </section>

        <section class="card card-pad pf-section">
          <h2>Kinh nghiệm làm việc</h2>
          <p v-if="!p.experience.length" class="hint">Chưa cập nhật.</p>
          <div v-for="(e, i) in p.experience" :key="i" class="exp-item">
            <b>{{ e.position || 'Vị trí' }}</b> · {{ e.company }}
            <small v-if="e.from || e.to">{{ e.from }}{{ e.to ? ' – ' + e.to : '' }}</small>
            <p v-if="e.description" style="margin:4px 0 0">{{ e.description }}</p>
          </div>
        </section>

        <section class="card card-pad pf-section">
          <h2>Sản phẩm đã thực hiện</h2>
          <p v-if="!p.portfolio.length" class="hint">Chưa có sản phẩm nào.</p>
          <article v-for="item in p.portfolio" :key="item.id" class="work-item">
            <h3>{{ item.title }}</h3>
            <p v-if="item.description">{{ item.description }}</p>
            <a v-if="item.projectUrl" :href="item.projectUrl" target="_blank" rel="noopener">{{ item.projectUrl }}</a>
            <div v-if="item.files.length" class="thumbs">
              <a v-for="f in item.files" :key="f.id" class="thumb" :href="f.url" target="_blank" rel="noopener" :title="f.originalName">
                <img v-if="isImage(f)" :src="f.url" :alt="f.originalName" /><span v-else>PDF</span>
              </a>
            </div>
          </article>
        </section>

        <ReviewList :user-id="p.id" />
      </div>

      <aside>
        <section class="card card-pad pf-section">
          <h3>Kỹ năng</h3>
          <div class="tags" style="margin:0"><span v-for="s in p.skills" :key="s" class="tag plain">{{ s }}</span><small v-if="!p.skills.length" class="hint">Chưa cập nhật.</small></div>
        </section>
        <section class="card card-pad pf-section">
          <h3>Liên kết và tài liệu</h3>
          <div class="stack">
            <a v-if="p.cv" :href="p.cv.url" target="_blank" rel="noopener" class="btn btn-ghost btn-block">Xem CV (PDF)</a>
            <a v-if="p.portfolioUrl" :href="p.portfolioUrl" target="_blank" rel="noopener" class="btn btn-ghost btn-block">Portfolio trực tuyến</a>
            <small v-if="!p.cv && !p.portfolioUrl" class="hint">Chưa có CV hoặc liên kết.</small>
          </div>
        </section>
      </aside>
    </div>
  </template>
</template>
