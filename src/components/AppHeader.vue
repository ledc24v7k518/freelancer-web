<script setup>
import { useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import logo from '../assets/logo-light.png'

const auth = useAuth()
const router = useRouter()
const roleLabel = { freelancer: 'Freelancer', employer: 'Doanh nghiệp', admin: 'Quản trị' }

async function logout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="site-header">
    <div class="container bar">
      <router-link class="brand" :to="auth.homePath()" aria-label="Freelance Connect">
        <img :src="logo" alt="Freelance Connect" />
      </router-link>

      <nav class="nav" aria-label="Điều hướng chính">
        <template v-if="auth.isFreelancer">
          <router-link to="/">Việc làm</router-link>
          <router-link to="/applications">Đơn ứng tuyển</router-link>
        </template>
        <template v-else-if="auth.isEmployer">
          <router-link to="/">Dự án của tôi</router-link>
          <router-link to="/projects/new">Đăng dự án</router-link>
        </template>
        <template v-else-if="auth.isAdmin">
          <router-link to="/admin/users">Người dùng</router-link>
          <router-link to="/admin/categories">Danh mục</router-link>
          <router-link to="/admin/projects">Dự án</router-link>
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
