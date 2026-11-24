<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'
import { dateVN } from '../format'
import ConfirmModal from '../components/ConfirmModal.vue'

const auth = useAuth()
const toast = useToast()
const roleLabel = { freelancer: 'Freelancer', employer: 'Doanh nghiệp', admin: 'Quản trị viên' }

const accounts = ref([])
const hasPassword = ref(true)
const loading = ref(true)
const error = ref('')
const confirm = ref(null)
const busy = ref(false)

async function load() {
  try {
    const res = await api('/api/auth/social-accounts')
    accounts.value = res.data
    hasPassword.value = res.hasPassword
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
onMounted(load)

// Lấy địa chỉ Google dành cho việc liên kết (cần đã đăng nhập), rồi chuyển sang Google.
async function link() {
  busy.value = true
  try {
    window.location.href = (await api('/api/auth/google/link-url', { method: 'POST' })).url
  } catch (e) {
    toast.error(e.message)
    busy.value = false
  }
}

async function unlink() {
  busy.value = true
  try {
    const res = await api(`/api/auth/social-accounts/${confirm.value.id}`, { method: 'DELETE' })
    toast.success(res.message)
    await load()
  } catch (e) {
    toast.error(e.message) // 409: phải còn ít nhất một cách đăng nhập
  } finally {
    busy.value = false
    confirm.value = null
  }
}
</script>

<template>
  <div class="page-head">
    <div>
      <span class="eyebrow">Tài khoản</span>
      <h1>Tài khoản của tôi</h1>
      <p>Thông tin và các cách đăng nhập.</p>
    </div>
  </div>

  <div class="stack" style="max-width: 720px">
    <section class="card card-pad">
      <h3>Thông tin</h3>
      <div class="side-row"><span>Họ tên</span><b>{{ auth.user.name }}</b></div>
      <div class="side-row"><span>Email đăng nhập</span><b>{{ auth.user.email }}</b></div>
      <div class="side-row"><span>Vai trò</span><b>{{ roleLabel[auth.user.role] }}</b></div>
    </section>

    <section class="card card-pad">
      <h3>Cách đăng nhập</h3>
      <div v-if="error" class="alert alert-err">{{ error }}</div>
      <div v-else-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
      <template v-else>
        <div class="side-row">
          <span>Mật khẩu</span>
          <span class="badge" :class="hasPassword ? 'ok' : 'mute'">{{ hasPassword ? 'Đã thiết lập' : 'Chưa có (chỉ dùng Google)' }}</span>
        </div>

        <h3 style="margin-top: 20px">Tài khoản Google đã liên kết</h3>
        <p v-if="!accounts.length" style="color: var(--muted)">Chưa liên kết tài khoản Google nào.</p>
        <div v-for="a in accounts" :key="a.id" class="side-row" style="align-items: center">
          <div style="text-align: left">
            <b style="text-align: left; display: block">{{ a.email }}</b>
            <span style="font-size: .8rem">{{ a.name }} · liên kết {{ dateVN(a.linkedAt) }}</span>
          </div>
          <button class="btn btn-danger-ghost btn-sm" @click="confirm = a">Gỡ</button>
        </div>

        <div class="alert alert-info" style="margin: 16px 0">
          Bạn có thể liên kết nhiều tài khoản Google vào cùng một tài khoản. Email Google đã liên kết chỉ dùng để đăng nhập
          bằng nút “Tiếp tục với Google”, không dùng với mật khẩu. Luôn phải còn ít nhất một cách đăng nhập.
        </div>
        <button class="btn btn-ghost" :disabled="busy" @click="link">+ Liên kết thêm tài khoản Google</button>
      </template>
    </section>
  </div>

  <ConfirmModal
    v-if="confirm"
    title="Gỡ liên kết Google?"
    :message="`Bạn sẽ không đăng nhập bằng ${confirm.email} được nữa.`"
    confirm-text="Gỡ liên kết" danger :busy="busy" @confirm="unlink" @cancel="confirm = null" />
</template>
