<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthShell from '../components/AuthShell.vue'
import GoogleButton from '../components/GoogleButton.vue'
import { useAuth } from '../stores/auth'

const auth = useAuth()
const router = useRouter()

const form = ref({ name: '', email: '', password: '', role: 'freelancer' })
const busy = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  busy.value = true
  try {
    const res = await auth.register({ ...form.value, email: form.value.email.trim(), name: form.value.name.trim() })
    router.push({ name: 'check-email', query: { email: res.user.email, sent: res.mailSent ? '1' : '0' } })
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthShell>
    <span class="eyebrow">Bắt đầu</span>
    <h2>Tạo tài khoản</h2>
    <p class="sub">Chọn vai trò phù hợp với bạn.</p>

    <div v-if="error" class="alert alert-err">{{ error }}</div>

    <form @submit.prevent="submit" novalidate>
      <div class="field">
        <label>Bạn là</label>
        <div class="role-pick">
          <label><input v-model="form.role" type="radio" value="freelancer" /> Freelancer<small>Tìm dự án và ứng tuyển</small></label>
          <label><input v-model="form.role" type="radio" value="employer" /> Doanh nghiệp<small>Đăng dự án, tìm người làm</small></label>
        </div>
      </div>
      <div class="field">
        <label for="name">{{ form.role === 'employer' ? 'Tên doanh nghiệp' : 'Họ và tên' }}</label>
        <input id="name" v-model="form.name" class="input" autocomplete="name" required />
      </div>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="form.email" class="input" type="email" autocomplete="email" required />
      </div>
      <div class="field">
        <label for="password">Mật khẩu</label>
        <input id="password" v-model="form.password" class="input" type="password" autocomplete="new-password" required />
        <div class="hint">Tối thiểu 6 ký tự.</div>
      </div>
      <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Đang tạo tài khoản…' : 'Đăng ký' }}</button>
    </form>

    <div class="divider"><span>hoặc</span></div>
    <GoogleButton label="Đăng ký bằng Google" @error="(m) => (error = m)" />
    <p class="hint" style="text-align: center; margin-top: 8px">Bạn sẽ chọn vai trò sau khi đăng nhập Google.</p>

    <p class="auth-foot">Đã có tài khoản? <router-link to="/login">Đăng nhập</router-link></p>
  </AuthShell>
</template>
