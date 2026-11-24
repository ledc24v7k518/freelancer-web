import { defineStore } from 'pinia'
import { api, tokenStore, setUnauthorizedHandler } from '../api'

let router = null

export const useAuth = defineStore('auth', {
  state: () => ({ user: null, ready: false }),
  getters: {
    isLoggedIn: (s) => !!s.user,
    role: (s) => s.user?.role || null,
    isFreelancer: (s) => s.user?.role === 'freelancer',
    isEmployer: (s) => s.user?.role === 'employer',
    isAdmin: (s) => s.user?.role === 'admin',
  },
  actions: {
    setRouter(r) {
      router = r
      setUnauthorizedHandler(() => {
        if (!this.user) return
        this.clear()
        router?.push({ name: 'login', query: { expired: '1' } })
      })
    },
    homePath() {
      return this.isAdmin ? '/admin/users' : '/'
    },
    // Khôi phục phiên khi mở lại trang
    async init() {
      if (this.ready) return
      if (tokenStore.get()) {
        try { this.user = (await api('/api/auth/me')).user } catch { tokenStore.clear() }
      }
      this.ready = true
    },
    setSession(data) {
      tokenStore.set(data.token)
      this.user = data.user
    },
    async login(email, password) {
      this.setSession(await api('/api/auth/login', { method: 'POST', body: { email, password } }))
    },
    // Đăng nhập Google: lấy địa chỉ Google, đổi mã một lần lấy token, hoàn tất đăng ký (chọn vai trò)
    async googleUrl() {
      return (await api('/api/auth/google/url')).url
    },
    async googleExchange(code) {
      this.setSession(await api('/api/auth/google/exchange', { method: 'POST', body: { code } }))
    },
    async googleComplete(ticket, role) {
      this.setSession(await api('/api/auth/google/complete', { method: 'POST', body: { ticket, role } }))
    },
    register(payload) {
      return api('/api/auth/register', { method: 'POST', body: payload })
    },
    resend(email) {
      return api('/api/auth/resend-verification', { method: 'POST', body: { email } })
    },
    async logout() {
      try { await api('/api/auth/logout', { method: 'POST' }) } catch { /* token có thể đã hết hạn */ }
      this.clear()
    },
    clear() {
      tokenStore.clear()
      this.user = null
    },
  },
})
