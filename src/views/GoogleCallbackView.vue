<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthShell from '../components/AuthShell.vue'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'

// Trang nhận kết quả khi Google đưa người dùng quay về. API chuyển hướng tới đây kèm một trong:
//   code    đăng nhập thành công (đổi mã lấy token)
//   ticket  Google mới chưa có tài khoản (chọn vai trò rồi tạo tài khoản)
//   linked  vừa liên kết thêm Google
//   error   có lỗi
const route = useRoute()
const router = useRouter()
const auth = useAuth()
const toast = useToast()

const MESSAGES = {
  cancelled: 'Bạn đã hủy đăng nhập bằng Google.',
  invalid_state: 'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.',
  failed: 'Không lấy được thông tin từ Google. Vui lòng thử lại.',
  email_unverified: 'Email Google này chưa được Google xác thực.',
  email_exists: 'Email này đã có tài khoản trong hệ thống. Hãy đăng nhập bằng mật khẩu, sau đó liên kết Google trong mục Tài khoản.',
  linked_other: 'Tài khoản Google này đã được liên kết với một tài khoản khác.',
  locked: 'Tài khoản đã bị khóa.',
}

const state = ref('loading') // loading | role | error
const message = ref('')
const ticket = ref('')
const googleEmail = ref('')
const googleName = ref('')
const role = ref('freelancer')
const busy = ref(false)
const formError = ref('')

const q = route.query
const roleLabel = computed(() => (role.value === 'employer' ? 'Doanh nghiệp' : 'Freelancer'))

function fail(text) {
  // Đang đăng nhập (luồng liên kết): về trang Tài khoản kèm thông báo; chưa đăng nhập: hiện lỗi tại đây.
  if (auth.isLoggedIn) {
    toast.error(text)
    router.replace('/account')
    return
  }
  message.value = text
  state.value = 'error'
}

onMounted(async () => {
  if (q.error) return fail(MESSAGES[q.error] || 'Đăng nhập Google không thành công.')

  if (q.linked) {
    if (auth.isLoggedIn) {
      toast.success(q.linked === 'already' ? 'Tài khoản Google này đã được liên kết trước đó.' : 'Đã liên kết tài khoản Google.')
      return router.replace('/account')
    }
    return router.replace('/login')
  }

  if (q.ticket) {
    ticket.value = String(q.ticket)
    googleEmail.value = String(q.email || '')
    googleName.value = String(q.name || '')
    state.value = 'role'
    return
  }

  if (q.code) {
    try {
      await auth.googleExchange(String(q.code))
      return router.replace(auth.homePath())
    } catch (e) {
      return fail(e.message)
    }
  }

  fail('Liên kết không hợp lệ.')
})

async function complete() {
  formError.value = ''
  busy.value = true
  try {
    await auth.googleComplete(ticket.value, role.value)
    toast.success('Đã tạo tài khoản bằng Google.')
    router.replace(auth.homePath())
  } catch (e) {
    formError.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthShell>
    <div v-if="state === 'loading'">
      <div class="spinner" role="status" aria-label="Đang xử lý"></div>
      <p class="sub" style="text-align: center">Đang hoàn tất đăng nhập Google…</p>
    </div>

    <div v-else-if="state === 'error'">
      <span class="eyebrow">Đăng nhập Google</span>
      <h2>Chưa đăng nhập được</h2>
      <div class="alert alert-err">{{ message }}</div>
      <router-link to="/login" class="btn btn-primary btn-block">Quay lại đăng nhập</router-link>
    </div>

    <div v-else>
      <span class="eyebrow">Chào mừng bạn mới</span>
      <h2>Chọn vai trò của bạn</h2>
      <p class="sub">
        Tài khoản Google <b>{{ googleEmail }}</b> chưa có trong hệ thống. Chọn vai trò để tạo tài khoản mới.
      </p>

      <div v-if="formError" class="alert alert-err">{{ formError }}</div>

      <form @submit.prevent="complete">
        <div class="field">
          <div class="role-pick">
            <label><input v-model="role" type="radio" value="freelancer" /> Freelancer<small>Tìm dự án và ứng tuyển</small></label>
            <label><input v-model="role" type="radio" value="employer" /> Doanh nghiệp<small>Đăng dự án, tìm người làm</small></label>
          </div>
        </div>
        <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Đang tạo tài khoản…' : `Tiếp tục với vai trò ${roleLabel}` }}</button>
      </form>
      <p class="auth-foot"><router-link to="/login">Hủy và quay lại</router-link></p>
    </div>
  </AuthShell>
</template>
