<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import AuthShell from '../components/AuthShell.vue'
import { useAuth } from '../stores/auth'

const route = useRoute()
const auth = useAuth()
const email = computed(() => String(route.query.email || ''))
const notSent = computed(() => route.query.sent === '0')
const msg = ref('')
const busy = ref(false)

async function resend() {
  busy.value = true
  msg.value = ''
  try {
    await auth.resend(email.value)
    msg.value = 'Đã gửi lại email. Hãy kiểm tra cả hộp thư rác.'
  } catch (e) {
    msg.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthShell>
    <div class="mail-icon">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e2501b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg>
    </div>
    <h2>Kiểm tra hộp thư</h2>
    <p class="sub" v-if="!notSent">Chúng tôi đã gửi liên kết xác thực đến <b>{{ email }}</b>. Bấm liên kết trong email để kích hoạt tài khoản (có hiệu lực 24 giờ).</p>
    <div v-else class="alert alert-warn">Tài khoản đã được tạo nhưng chưa gửi được email xác thực. Hãy bấm nút bên dưới để gửi lại.</div>

    <div v-if="msg" class="alert alert-info">{{ msg }}</div>

    <div class="stack">
      <button class="btn btn-ghost btn-block" :disabled="busy || !email" @click="resend">Gửi lại email xác thực</button>
      <router-link class="btn btn-dark btn-block" to="/login">Về trang đăng nhập</router-link>
    </div>
  </AuthShell>
</template>
