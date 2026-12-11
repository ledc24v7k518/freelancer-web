<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import logo from '../assets/logo-light.png'

// Bố cục của site quản trị: thanh bên cố định, tách biệt với site chung của Freelancer / doanh nghiệp.
const auth = useAuth()
const route = useRoute()
const router = useRouter()
const open = ref(false)
watch(() => route.fullPath, () => { open.value = false })

const links = [
  { to: '/admin', label: 'Tổng quan', exact: true },
  { to: '/admin/users', label: 'Người dùng' },
  { to: '/admin/categories', label: 'Danh mục' },
  { to: '/admin/projects', label: 'Dự án' },
  { to: '/admin/disputes', label: 'Tranh chấp' },
]
const active = (l) => (l.exact ? route.path === l.to : route.path === l.to || route.path.startsWith(l.to + '/'))

async function logout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="admin-shell" :class="{ open }">
    <aside class="admin-side">
      <div class="admin-brand">
        <router-link to="/admin" aria-label="Freelance Connect – Quản trị"><img :src="logo" alt="Freelance Connect" /></router-link>
        <button class="admin-toggle" type="button" :aria-expanded="open" aria-label="Mở menu" @click="open = !open"><span></span><span></span><span></span></button>
      </div>
      <p class="admin-tag">Trang quản trị</p>
      <nav class="admin-nav" aria-label="Điều hướng quản trị">
        <router-link v-for="l in links" :key="l.to" :to="l.to" :class="{ on: active(l) }">{{ l.label }}</router-link>
      </nav>
      <div class="admin-user">
        <router-link to="/admin/account" class="admin-me"><b>{{ auth.user?.name }}</b><span>Quản trị viên</span></router-link>
        <button class="btn btn-outline-light btn-sm" @click="logout">Đăng xuất</button>
      </div>
    </aside>
    <main class="admin-main"><div class="admin-inner"><slot /></div></main>
  </div>
</template>
