<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthShell from '../components/AuthShell.vue'
import GoogleButton from '../components/GoogleButton.vue'
import { useAuth } from '../stores/auth'
import { useToast } from '../stores/toast'

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')
const unverified = ref(false)

const notice = computed(() => {
  if (route.query.verified === '1') return { type: 'ok', text: 'Xác thực email thành công. Bạn có thể đăng nhập.' }
  if (route.query.verified === '0') return { type: 'err', text: 'Liên kết xác thực không hợp lệ hoặc đã hết hạn. Hãy đăng nhập để nhận lại email xác thực.' }
  if (route.query.expired === '1') return { type: 'warn', text: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.' }
  return null
})

async function submit() {
  error.value = ''
  unverified.value = false
  busy.value = true
  try {
    await auth.login(email.value.trim(), password.value)
    const target = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : auth.homePath()
    router.push(target)
  } catch (e) {
    error.value = e.message
    unverified.value = e.code === 'EMAIL_NOT_VERIFIED'
  } finally {
    busy.value = false
  }
}

async function resend() {
  try {
    await auth.resend(email.value.trim())
    toast.success('Đã gửi lại email xác thực (nếu tài khoản tồn tại).')
  } catch (e) {
    toast.error(e.message)
  }
}
</script>

<template>
  <AuthShell>
    <span class="eyebrow">Chào mừng trở lại</span>
    <h2>Đăng nhập</h2>
    <p class="sub">Nhập email và mật khẩu để tiếp tục.</p>

    <div v-if="notice" class="alert" :class="'alert-' + notice.type">{{ notice.text }}</div>
    <div v-if="error" class="alert alert-err">
      {{ error }}
      <div v-if="unverified" style="margin-top: 8px">
        <button type="button" class="btn btn-ghost btn-sm" @click="resend">Gửi lại email xác thực</button>
      </div>
    </div>

    <form @submit.prevent="submit" novalidate>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="email" class="input" type="email" autocomplete="username" placeholder="ban@example.com" required />
      </div>
      <div class="field">
        <label for="password">Mật khẩu</label>
        <input id="password" v-model="password" class="input" type="password" autocomplete="current-password" required />
      </div>
      <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Đang đăng nhập…' : 'Đăng nhập' }}</button>
    </form>

    <div class="divider"><span>hoặc</span></div>
    <GoogleButton @error="(m) => (error = m)" />

    <p class="auth-foot">Chưa có tài khoản? <router-link to="/register">Đăng ký</router-link></p>
  </AuthShell>
</template>
