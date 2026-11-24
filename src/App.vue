<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import ToastHost from './components/ToastHost.vue'

const route = useRoute()
const bare = computed(() => !!(route.meta.guest || route.meta.bare))
</script>

<template>
  <AppHeader v-if="!bare" />
  <main :class="bare ? '' : 'container page'">
    <router-view />
  </main>
  <ToastHost />
</template>
