<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import AdminLayout from './components/AdminLayout.vue'
import ToastHost from './components/ToastHost.vue'

const route = useRoute()
const isAdminSite = computed(() => !!route.meta.admin)
const bare = computed(() => !!(route.meta.guest || route.meta.bare))
</script>

<template>
  <!-- Site quản trị (admin) và site chung (giao diện theo vai trò) là hai bố cục riêng -->
  <AdminLayout v-if="isAdminSite">
    <router-view />
  </AdminLayout>
  <template v-else>
    <AppHeader v-if="!bare" />
    <main :class="bare ? '' : 'container page'">
      <router-view />
    </main>
  </template>
  <ToastHost />
</template>
