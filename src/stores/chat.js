import { defineStore } from 'pinia'
import { api } from '../api'

let timer = null

// Số tin nhắn chưa đọc cho huy hiệu trên thanh menu. Giao diện hỏi lại API định kỳ (polling),
// tạm dừng khi tab bị ẩn để không gọi API vô ích.
export const useChat = defineStore('chat', {
  state: () => ({ unread: 0 }),
  actions: {
    async refresh() {
      try { this.unread = (await api('/api/conversations/unread-count')).unreadCount } catch { /* bỏ qua, lần sau thử lại */ }
    },
    start() {
      this.stop()
      this.refresh()
      timer = setInterval(() => { if (!document.hidden) this.refresh() }, 10000)
    },
    stop() {
      if (timer) clearInterval(timer)
      timer = null
      this.unread = 0
    },
  },
})
