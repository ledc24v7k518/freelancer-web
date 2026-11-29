<script setup>
import { ref, reactive, onMounted } from 'vue'
import { api } from '../api'
import Avatar from '../components/Avatar.vue'
import RatingStars from '../components/RatingStars.vue'
import SaveButton from '../components/SaveButton.vue'
import Pagination from '../components/Pagination.vue'

const items = ref([])
const pagination = ref(null)
const categories = ref([])
const loading = ref(true)
const error = ref('')
const f = reactive({ q: '', categoryId: '', skill: '', location: '', minExperience: '', minRating: '', sort: 'newest' })

async function load(page = 1) {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/api/freelancers', { query: { ...f, page } })
    items.value = res.data
    pagination.value = res.pagination
  } catch (e) { error.value = e.message } finally { loading.value = false }
}

function reset() {
  Object.assign(f, { q: '', categoryId: '', skill: '', location: '', minExperience: '', minRating: '', sort: 'newest' })
  load()
}

onMounted(async () => {
  try { categories.value = await api('/api/categories') } catch { /* bộ lọc lĩnh vực không bắt buộc */ }
  load()
})
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Doanh nghiệp</span>
      <h1>Tìm Freelancer</h1>
      <p>Tìm theo kỹ năng, lĩnh vực và kinh nghiệm, rồi lưu hồ sơ phù hợp để liên hệ sau.</p>
    </div>
  </div>

  <form class="card card-pad" style="margin-bottom:20px" @submit.prevent="load()">
    <div class="filters">
      <input v-model="f.q" class="input" placeholder="Từ khóa: tên, tiêu đề, kỹ năng…" aria-label="Từ khóa" />
      <select v-model="f.categoryId" class="select" aria-label="Lĩnh vực"><option value="">Mọi lĩnh vực</option><option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option></select>
      <input v-model="f.skill" class="input" placeholder="Kỹ năng" aria-label="Kỹ năng" />
      <input v-model="f.location" class="input" placeholder="Nơi sinh sống" aria-label="Nơi sinh sống" />
    </div>
    <div class="filters-2" style="margin-bottom:0">
      <select v-model="f.minExperience" class="select" aria-label="Kinh nghiệm tối thiểu">
        <option value="">Kinh nghiệm bất kỳ</option><option value="1">Từ 1 năm</option><option value="3">Từ 3 năm</option><option value="5">Từ 5 năm</option><option value="10">Từ 10 năm</option>
      </select>
      <select v-model="f.minRating" class="select" aria-label="Điểm đánh giá tối thiểu">
        <option value="">Đánh giá bất kỳ</option><option value="3">Từ 3 sao</option><option value="4">Từ 4 sao</option><option value="4.5">Từ 4.5 sao</option>
      </select>
      <select v-model="f.sort" class="select" aria-label="Sắp xếp">
        <option value="newest">Mới nhất</option><option value="rating">Đánh giá cao nhất</option><option value="experience">Nhiều kinh nghiệm nhất</option>
      </select>
      <div class="row-actions" style="margin:0"><button class="btn btn-primary">Tìm kiếm</button><button type="button" class="btn btn-ghost" @click="reset">Xóa lọc</button></div>
    </div>
  </form>

  <div v-if="error" class="alert alert-err">{{ error }}</div>
  <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="!items.length" class="card empty">
    <h3>Không tìm thấy Freelancer phù hợp</h3>
    <p>Thử bỏ bớt bộ lọc hoặc đổi từ khóa.</p>
  </div>
  <div v-else class="dir-list">
    <article v-for="x in items" :key="x.id" class="card dir-card">
      <Avatar :src="x.avatarUrl" :name="x.name" :size="64" />
      <div class="body">
        <h3><router-link :to="`/freelancers/${x.id}`">{{ x.name }}</router-link></h3>
        <p class="headline">{{ x.headline || 'Chưa có tiêu đề giới thiệu' }}</p>
        <div class="meta">
          <span v-if="x.location">{{ x.location }}</span>
          <span><b>{{ x.experienceYears }}</b> năm kinh nghiệm</span>
          <span v-if="x.category" class="chip">{{ x.category.name }}</span>
        </div>
        <div class="tags" style="margin-bottom:0"><span v-for="s in x.skills.slice(0, 8)" :key="s" class="tag plain">{{ s }}</span></div>
      </div>
      <div class="side">
        <RatingStars :avg="x.ratingAvg" :count="x.ratingCount" />
        <SaveButton v-model:saved-id="x.savedId" :user-id="x.id" small />
      </div>
    </article>
  </div>
  <Pagination :pagination="pagination" @change="load" />
</template>
