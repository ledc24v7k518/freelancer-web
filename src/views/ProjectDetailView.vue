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
import ProgressSteps from '../components/ProgressSteps.vue'
import ReviewPanel from '../components/ReviewPanel.vue'
import DisputeModal from '../components/DisputeModal.vue'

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
const isChosen = computed(() => auth.isFreelancer && project.value && project.value.freelancerId === auth.user.id)
const showEscrow = computed(() => (isOwner.value || isChosen.value)
  && ['awaiting_deposit', 'in_progress', 'awaiting_confirmation', 'disputed', 'completed', 'cancelled'].includes(project.value?.status)
  && project.value?.freelancerId)
const isParticipant = computed(() => isOwner.value || isChosen.value)

// Tuần 7: tranh chấp và chat
const dispute = ref(null)
const disputeOpen = ref(false)
const disputeError = ref('')
const canDispute = computed(() => isParticipant.value && ['in_progress', 'awaiting_confirmation'].includes(project.value?.status))
const chatTargetId = computed(() => (isOwner.value ? project.value?.freelancerId : isChosen.value ? project.value?.employerId : null))

async function loadDispute() {
  dispute.value = null
  if (!isParticipant.value || !['disputed', 'completed', 'cancelled'].includes(project.value.status)) return
  try { dispute.value = (await api(`/api/projects/${project.value.id}/dispute`)).dispute } catch { /* chưa có tranh chấp */ }
}

async function openDispute(reason) {
  disputeError.value = ''
  busy.value = true
  try {
    await api(`/api/projects/${project.value.id}/dispute`, { method: 'POST', body: { reason } })
    toast.success('Đã mở tranh chấp, quản trị viên sẽ xem xét')
    disputeOpen.value = false
    await load()
  } catch (e) {
    disputeError.value = e.message
  } finally {
    busy.value = false
  }
}

async function startChat() {
  try {
    const res = await api('/api/conversations', { method: 'POST', body: { userId: chatTargetId.value } })
    router.push(`/messages/${res.conversation.id}`)
  } catch (e) {
    toast.error(e.message)
  }
}

const canApply = computed(() => auth.isFreelancer && project.value?.status === 'open' && !project.value.myApplication)

async function load() {
  loading.value = true
  try {
    project.value = await api(`/api/projects/${id.value}`)
    if (auth.isEmployer) await loadApplicants(1)
    await loadDispute()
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

// Chuyển sang cổng VNPay: API trả địa chỉ đã ký, trình duyệt rời trang để thanh toán.
async function payDeposit() {
  busy.value = true
  try {
    const res = await api(`/api/projects/${project.value.id}/payments`, { method: 'POST' })
    window.location.href = res.paymentUrl
  } catch (e) {
    toast.error(e.message)
    busy.value = false
  }
}

const FLOW = {
  cancel: { path: 'cancel', ok: 'Đã hủy dự án' },
  submit: { path: 'submit', ok: 'Đã báo hoàn thành, chờ doanh nghiệp xác nhận' },
  release: { path: 'confirm', ok: 'Đã xác nhận và giải ngân cho Freelancer' },
}

async function runConfirm() {
  const c = confirm.value
  busy.value = true
  try {
    if (FLOW[c.kind]) {
      await api(`/api/projects/${project.value.id}/${FLOW[c.kind].path}`, { method: 'PATCH' })
      toast.success(FLOW[c.kind].ok)
      confirm.value = null
      await load()
      return
    }
    if (c.kind === 'delete') {
      await api(`/api/projects/${project.value.id}`, { method: 'DELETE' })
      toast.success('Đã xóa dự án')
      confirm.value = null
      router.replace('/')
      return
    }
    if (c.kind === 'close' || c.kind === 'reopen') await api(`/api/projects/${project.value.id}/${c.kind}`, { method: 'PATCH' })
    else await api(`/api/applications/${c.app.id}/${c.kind}`, { method: 'PATCH' })
    toast.success(c.kind === 'accept' ? 'Đã chấp nhận ứng viên' : c.kind === 'reject' ? 'Đã từ chối ứng viên' : c.kind === 'reopen' ? 'Đã mở lại dự án' : 'Đã đóng dự án')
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
  if (c.kind === 'cancel') return { title: 'Hủy dự án?', message: 'Dự án sẽ bị hủy vì chưa nạp ký quỹ. Bạn không thể hoàn tác thao tác này.', btn: 'Hủy dự án', danger: true }
  if (c.kind === 'submit') return { title: 'Báo hoàn thành?', message: 'Doanh nghiệp sẽ được yêu cầu kiểm tra và xác nhận. Khi họ xác nhận, tiền ký quỹ được chuyển vào ví của bạn.', btn: 'Báo hoàn thành', danger: false }
  if (c.kind === 'release') return { title: 'Xác nhận và giải ngân?', message: `Số tiền ${money(project.value.agreedPrice)} đang giữ ký quỹ sẽ được chuyển vào ví Freelancer. Hãy chắc chắn bạn đã nhận đủ sản phẩm.`, btn: 'Xác nhận và giải ngân', danger: false }
  if (c.kind === 'close') return { title: 'Đóng dự án?', message: 'Dự án sẽ ngừng nhận ứng tuyển.', btn: 'Đóng dự án', danger: true }
  if (c.kind === 'reopen') return { title: 'Mở lại dự án?', message: 'Dự án sẽ nhận ứng tuyển trở lại.', btn: 'Mở lại', danger: false }
  if (c.kind === 'delete') return { title: 'Xóa dự án?', message: 'Dự án và các đơn ứng tuyển của nó sẽ bị xóa vĩnh viễn, không thể hoàn tác.', btn: 'Xóa dự án', danger: true }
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
      <div v-if="chatTargetId" class="row-actions"><button class="btn btn-ghost" @click="startChat">Nhắn tin cho {{ isOwner ? 'Freelancer' : 'doanh nghiệp' }}</button></div>
      <div v-if="isOwner && project.status === 'open'" class="row-actions">
        <router-link :to="`/projects/${project.id}/edit`" class="btn btn-ghost">Sửa</router-link>
        <button class="btn btn-danger-ghost" @click="confirm = { kind: 'close' }">Đóng dự án</button>
        <button class="btn btn-danger-ghost" @click="confirm = { kind: 'delete' }">Xóa</button>
      </div>
      <div v-else-if="isOwner && project.status === 'closed'" class="row-actions">
        <button class="btn btn-ghost" @click="confirm = { kind: 'reopen' }">Mở lại</button>
        <button class="btn btn-danger-ghost" @click="confirm = { kind: 'delete' }">Xóa</button>
      </div>
    </div>

    <div class="detail">
      <div class="stack">
        <section class="card card-pad">
          <h3>Mô tả công việc</h3>
          <p class="desc" style="margin: 0">{{ project.description }}</p>
        </section>

        <!-- Tiến độ và ký quỹ (Doanh nghiệp chủ dự án và Freelancer được chọn) -->
        <section v-if="showEscrow" class="card card-pad escrow">
          <h3>Tiến độ và ký quỹ</h3>
          <ProgressSteps :status="project.status" />

          <template v-if="project.status === 'awaiting_deposit'">
            <p v-if="isOwner" class="escrow-text">Nạp <b class="price">{{ money(project.agreedPrice) }}</b> vào ký quỹ để Freelancer bắt đầu. Tiền được hệ thống giữ cho đến khi bạn xác nhận hoàn thành.</p>
            <p v-else class="escrow-text">Doanh nghiệp đang chuẩn bị nạp <b class="price">{{ money(project.agreedPrice) }}</b> vào ký quỹ. Bạn có thể bắt đầu khi dự án chuyển sang “Đang thực hiện”.</p>
            <div v-if="isOwner" class="row-actions">
              <button class="btn btn-primary" :disabled="busy" @click="payDeposit">{{ busy ? 'Đang chuyển sang VNPay…' : 'Thanh toán ký quỹ qua VNPay' }}</button>
              <button class="btn btn-danger-ghost" :disabled="busy" @click="confirm = { kind: 'cancel' }">Hủy dự án</button>
            </div>
          </template>

          <template v-else-if="project.status === 'in_progress'">
            <p class="escrow-text">Ký quỹ <b class="price">{{ money(project.agreedPrice) }}</b> đã được giữ an toàn. {{ isChosen ? 'Khi hoàn thành công việc, hãy báo để doanh nghiệp kiểm tra.' : 'Freelancer đang thực hiện dự án.' }}</p>
            <div class="row-actions">
              <button v-if="isChosen" class="btn btn-primary" @click="confirm = { kind: 'submit' }">Báo hoàn thành</button>
              <button class="btn btn-danger-ghost" @click="disputeError = ''; disputeOpen = true">Mở tranh chấp</button>
            </div>
          </template>

          <template v-else-if="project.status === 'awaiting_confirmation'">
            <p class="escrow-text">{{ isOwner ? 'Freelancer đã báo hoàn thành' : 'Bạn đã báo hoàn thành' }}{{ project.submittedAt ? ' ngày ' + dateVN(project.submittedAt) : '' }}. {{ isOwner ? 'Kiểm tra sản phẩm rồi xác nhận để giải ngân.' : 'Đang chờ doanh nghiệp xác nhận.' }}</p>
            <p v-if="project.autoReleaseAt" class="hint" style="margin: 0 0 12px">Nếu doanh nghiệp không xác nhận hay khiếu nại, hệ thống tự giải ngân vào {{ dateVN(project.autoReleaseAt) }}.</p>
            <div class="row-actions">
              <button v-if="isOwner" class="btn btn-primary" @click="confirm = { kind: 'release' }">Xác nhận và giải ngân</button>
              <button class="btn btn-danger-ghost" @click="disputeError = ''; disputeOpen = true">Mở tranh chấp</button>
            </div>
          </template>

          <p v-else-if="project.status === 'completed'" class="escrow-text">Dự án đã hoàn thành{{ project.completedAt ? ' ngày ' + dateVN(project.completedAt) : '' }}. {{ isChosen ? 'Tiền đã được cộng vào ví của bạn.' : 'Tiền ký quỹ đã chuyển cho Freelancer.' }} <router-link to="/wallet">Xem ví</router-link></p>
          <p v-else-if="project.status === 'cancelled'" class="escrow-text">{{ dispute?.resolution === 'refund' ? 'Dự án đã bị hủy theo quyết định tranh chấp, tiền ký quỹ được hoàn về ví doanh nghiệp.' : 'Dự án đã bị hủy trước khi nạp ký quỹ.' }}</p>
          <p v-else-if="project.status === 'disputed'" class="escrow-text">Dự án đang có tranh chấp, tiền ký quỹ tiếp tục được giữ cho đến khi quản trị viên xử lý.</p>

          <div v-if="dispute" class="dispute-box">
            <b>Tranh chấp {{ dispute.status === 'open' ? 'đang chờ xử lý' : 'đã giải quyết' }}</b>
            <small class="hint">Mở bởi {{ dispute.openedBy?.id === auth.user.id ? 'bạn' : dispute.openedBy?.name }} ngày {{ dateVN(dispute.createdAt) }}</small>
            <p class="dispute-reason">{{ dispute.reason }}</p>
            <p v-if="dispute.status === 'resolved'" style="margin: 0">Quyết định: <b>{{ dispute.resolution === 'release' ? 'giải ngân cho Freelancer' : 'hoàn tiền cho doanh nghiệp' }}</b>.<span v-if="dispute.adminNote"> Ghi chú của quản trị viên: {{ dispute.adminNote }}</span></p>
          </div>
        </section>

        <ReviewPanel v-if="isParticipant && project.status === 'completed'" :project-id="project.id" :me-id="auth.user.id" />

        <!-- Freelancer -->
        <section v-if="auth.isFreelancer && !isChosen" class="card card-pad">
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

  <DisputeModal v-if="disputeOpen" :busy="busy" :error="disputeError" @submit="openDispute" @cancel="disputeOpen = false" />
  <ConfirmModal v-if="confirm" :title="confirmText.title" :message="confirmText.message" :confirm-text="confirmText.btn" :danger="confirmText.danger" :busy="busy" @confirm="runConfirm" @cancel="confirm = null" />
</template>
