<script setup>
import { ref, watch, computed, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../stores/auth'
import { useChat } from '../stores/chat'
import logo from '../assets/logo-light.png'

const auth = useAuth()
const chat = useChat()
const router = useRouter()
const route = useRoute()
// Trên điện thoại menu thu gọn sau nút ba gạch; tự đóng khi chuyển trang.
const open = ref(false)
watch(() => route.fullPath, () => { open.value = false })
// Chỉ Freelancer và doanh nghiệp có chat; bắt đầu hỏi số tin chưa đọc khi đăng nhập, dừng khi đăng xuất.
const canChat = computed(() => auth.isFreelancer || auth.isEmployer)
watch(canChat, (on) => (on ? chat.start() : chat.stop()), { immediate: true })
onUnmounted(() => chat.stop())
const roleLabel = { freelancer: 'Freelancer', employer: 'Doanh nghiệp', admin: 'Quản trị' }

async function logout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="site-header" :class="{ open }">
    <div class="container bar">
      <router-link class="brand" :to="auth.homePath()" aria-label="Freelance Connect">
        <img :src="logo" alt="Freelance Connect" />
      </router-link>

      <button class="nav-toggle" type="button" :aria-expanded="open" aria-controls="main-menu" aria-label="Mở menu" @click="open = !open">
        <span></span><span></span><span></span>
      </button>

      <nav id="main-menu" class="nav" aria-label="Điều hướng chính">
        <template v-if="auth.isFreelancer">
          <router-link to="/">Việc làm</router-link>
          <router-link to="/applications">Đơn ứng tuyển</router-link>
          <router-link to="/profile">Hồ sơ của tôi</router-link>
          <router-link to="/saved">Đã lưu</router-link>
          <router-link to="/wallet">Ví</router-link>
          <router-link to="/messages" class="nav-msg">Tin nhắn<span v-if="chat.unread" class="badge-count" :aria-label="chat.unread + ' tin chưa đọc'">{{ chat.unread > 99 ? '99+' : chat.unread }}</span></router-link>
        </template>
        <template v-else-if="auth.isEmployer">
          <router-link to="/">Dự án</router-link>
          <router-link to="/projects/new">Đăng dự án</router-link>
          <router-link to="/freelancers">Tìm Freelancer</router-link>
          <router-link to="/company">Hồ sơ công ty</router-link>
          <router-link to="/saved">Đã lưu</router-link>
          <router-link to="/wallet">Ví</router-link>
          <router-link to="/messages" class="nav-msg">Tin nhắn<span v-if="chat.unread" class="badge-count" :aria-label="chat.unread + ' tin chưa đọc'">{{ chat.unread > 99 ? '99+' : chat.unread }}</span></router-link>
        </template>
      </nav>

      <div class="user-box" v-if="auth.user">
        <router-link to="/account" class="user-chip" title="Tài khoản của tôi">
          <b>{{ auth.user.name }}</b>
          <span>{{ roleLabel[auth.user.role] }}</span>
        </router-link>
        <button class="btn btn-outline-light" @click="logout">Đăng xuất</button>
      </div>
    </div>
  </header>
</template>
