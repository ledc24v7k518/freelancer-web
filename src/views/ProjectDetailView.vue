<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import { money, dateVN } from '../format'
import StatusBadge from '../components/StatusBadge.vue'
import ConfirmModal from '../components/ConfirmModal.vue'
import Pagination from '../components/Pagination.vue'

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const project = ref(null)
const loading = ref(true)
const error = ref('')
const notFoundMsg = ref('')

const applicants = ref([])
const applicantPage = ref(null)
const confirm = ref(null) // { kind: 'accept'|'reject'|'close', app?: {...} }
const busy = ref(false)

const form = reactive({ coverLetter: '', price: '', durationDays: '' })
const formError = ref('')

const id = computed(() => route.params.id)
const isOwner = computed(() => auth.isEmployer && project.value && project.value.employerId === auth.user.id)
const canApply = computed(() => auth.isFreelancer && project.value?.status === 'open' && !project.value.myApplication)

async function load() {
  loading.value = true
  try {
    project.value = await api(`/api/projects/${id.value}`)
    if (auth.isEmployer) await loadApplicants(1)
  } catch (e) {
    notFoundMsg.value = e.message
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function loadApplicants(page) {
  const res = await api(`/api/projects/${id.value}/applications`, { query: { page } })
  applicants.value = res.data
  applicantPage.value = res.pagination
}

async function apply() {
  formError.value = ''
  const body = { projectId: project.value.id }
  if (form.coverLetter.trim()) body.coverLetter = form.coverLetter.trim()
  if (form.price !== '') body.price = Number(form.price)
  if (form.durationDays !== '') body.durationDays = Number(form.durationDays)
  busy.value = true
  try {
    await api('/api/applications', { method: 'POST', body })
    toast.success('Đã gửi đơn ứng tuyển')
    await load()
  } catch (e) {
    formError.value = e.message
  } finally {
    busy.value = false
  }
}

async function runConfirm() {
  const c = confirm.value
  busy.value = true
  try {
    if (c.kind === 'close') await api(`/api/projects/${project.value.id}/close`, { method: 'PATCH' })
    else await api(`/api/applications/${c.app.id}/${c.kind}`, { method: 'PATCH' })
    toast.success(c.kind === 'accept' ? 'Đã chấp nhận ứng viên' : c.kind === 'reject' ? 'Đã từ chối ứng viên' : 'Đã đóng dự án')
    confirm.value = null
    await load()
  } catch (e) {
    toast.error(e.message)
    confirm.value = null
  } finally {
    busy.value = false
  }
}

const confirmText = computed(() => {
  const c = confirm.value
  if (!c) return {}
  if (c.kind === 'close') return { title: 'Đóng dự án?', message: 'Dự án sẽ ngừng nhận ứng tuyển.', btn: 'Đóng dự án', danger: true }
  if (c.kind === 'reject') return { title: 'Từ chối ứng viên?', message: `Đơn của ${c.app.freelancer?.name || 'ứng viên'} sẽ bị từ chối.`, btn: 'Từ chối', danger: true }
  return {
    title: 'Chấp nhận ứng viên?',
    message: `Chọn ${c.app.freelancer?.name || 'ứng viên'} với mức giá ${money(c.app.price)}. Các đơn đang chờ còn lại sẽ tự động bị từ chối và dự án chuyển sang bước nạp ký quỹ.`,
    btn: 'Chấp nhận', danger: false,
  }
})

onMounted(load)
</script>

<template>
  <p><a href="#" @click.prevent="router.back()">‹ Quay lại</a></p>

  <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="error" class="card empty"><h3>Không xem được dự án</h3><p>{{ notFoundMsg }}</p></div>

  <template v-else-if="project">
    <div class="page-head">
      <div>
        <span v-if="project.category" class="chip">{{ project.category.name }}</span>
        <h1 style="margin-top: 8px">{{ project.title }}</h1>
        <div class="meta"><StatusBadge :status="project.status" /><span>Đăng ngày {{ dateVN(project.createdAt) }}</span></div>
      </div>
      <div v-if="isOwner && project.status === 'open'" class="row-actions">
        <router-link :to="`/projects/${project.id}/edit`" class="btn btn-ghost">Sửa</router-link>
        <button class="btn btn-danger-ghost" @click="confirm = { kind: 'close' }">Đóng dự án</button>
      </div>
    </div>

    <div class="detail">
      <div class="stack">
        <section class="card card-pad">
          <h3>Mô tả công việc</h3>
          <p class="desc" style="margin: 0">{{ project.description }}</p>
        </section>

        <!-- Freelancer -->
        <section v-if="auth.isFreelancer" class="card card-pad">
          <h3>Ứng tuyển</h3>
          <div v-if="project.myApplication" class="alert alert-info" style="margin: 0">
            Bạn đã ứng tuyển dự án này. Trạng thái: <StatusBadge :status="project.myApplication.status" kind="application" />
          </div>
          <div v-else-if="!canApply" class="alert alert-warn" style="margin: 0">Dự án này không còn nhận ứng tuyển.</div>
          <form v-else @submit.prevent="apply" novalidate>
            <div v-if="formError" class="alert alert-err">{{ formError }}</div>
            <div class="field">
              <label for="cl">Thư ứng tuyển</label>
              <textarea id="cl" v-model="form.coverLetter" class="textarea" style="min-height: 110px" maxlength="5000" placeholder="Giới thiệu ngắn về kinh nghiệm và cách bạn sẽ thực hiện dự án…"></textarea>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="price">Mức giá đề xuất (đ) <span v-if="project.budget === null" style="color: var(--brand)">*</span></label>
                <input id="price" v-model="form.price" class="input" type="number" min="0" step="1000" :placeholder="project.budget !== null ? `Mặc định ${money(project.budget)}` : 'Bắt buộc'" />
                <div v-if="project.budget !== null" class="hint">Bỏ trống để dùng đúng ngân sách của dự án.</div>
              </div>
              <div class="field">
                <label for="days">Thời gian thực hiện (ngày)</label>
                <input id="days" v-model="form.durationDays" class="input" type="number" min="1" step="1" />
              </div>
            </div>
            <button class="btn btn-primary" :disabled="busy">{{ busy ? 'Đang gửi…' : 'Gửi đơn ứng tuyển' }}</button>
          </form>
        </section>

        <!-- Doanh nghiệp chủ dự án -->
        <section v-if="isOwner">
          <h2>Ứng viên ({{ applicantPage?.total ?? 0 }})</h2>
          <div v-if="project.status === 'awaiting_deposit'" class="alert alert-ok">
            Bạn đã chọn ứng viên. Bước tiếp theo là nạp tiền ký quỹ để dự án bắt đầu (tính năng được bổ sung ở giai đoạn thanh toán).
          </div>
          <div v-if="!applicants.length" class="card empty" style="padding: 32px"><p style="margin: 0">Chưa có ai ứng tuyển.</p></div>
          <div v-else class="stack">
            <article v-for="a in applicants" :key="a.id" class="card applicant">
              <div class="top">
                <div><router-link :to="`/freelancers/${a.freelancer?.id}`"><b>{{ a.freelancer?.name }}</b></router-link> <span style="color: var(--muted)">· {{ a.freelancer?.email }} · <router-link :to="`/freelancers/${a.freelancer?.id}`">Xem hồ sơ</router-link></span></div>
                <StatusBadge :status="a.status" kind="application" />
              </div>
              <div class="meta">
                <span>Đề xuất <b class="price">{{ money(a.price) }}</b></span>
                <span v-if="a.durationDays">Thời gian <b>{{ a.durationDays }} ngày</b></span>
                <span>Gửi ngày {{ dateVN(a.appliedAt) }}</span>
              </div>
              <p v-if="a.coverLetter" style="margin: 0; white-space: pre-wrap">{{ a.coverLetter }}</p>
              <div v-if="a.status === 'pending' && project.status === 'open'" class="row-actions">
                <button class="btn btn-primary btn-sm" @click="confirm = { kind: 'accept', app: a }">Chấp nhận</button>
                <button class="btn btn-danger-ghost btn-sm" @click="confirm = { kind: 'reject', app: a }">Từ chối</button>
              </div>
            </article>
          </div>
          <Pagination :pagination="applicantPage" @change="loadApplicants" />
        </section>
      </div>

      <aside class="card card-pad">
        <div class="side-row"><span>Ngân sách</span><b class="price">{{ project.budget !== null ? money(project.budget) : 'Thỏa thuận' }}</b></div>
        <div v-if="project.agreedPrice !== null" class="side-row"><span>Giá đã chốt</span><b class="price">{{ money(project.agreedPrice) }}</b></div>
        <div class="side-row"><span>Hạn chót</span><b>{{ project.deadline ? dateVN(project.deadline) : 'Không giới hạn' }}</b></div>
        <div v-if="project.category" class="side-row"><span>Danh mục</span><b>{{ project.category.name }}</b></div>
        <div v-if="project.employer && !isOwner" class="side-row"><span>Doanh nghiệp</span><b><router-link :to="`/companies/${project.employer.id}`">{{ project.employer.name }}</router-link></b></div>
        <div class="side-row"><span>Trạng thái</span><StatusBadge :status="project.status" /></div>
      </aside>
    </div>
  </template>

  <ConfirmModal v-if="confirm" :title="confirmText.title" :message="confirmText.message" :confirm-text="confirmText.btn" :danger="confirmText.danger" :busy="busy" @confirm="runConfirm" @cancel="confirm = null" />
</template>
