import { defineStore } from 'pinia'

let seq = 0
export const useToast = defineStore('toast', {
  state: () => ({ items: [] }),
  actions: {
    push(message, type = 'info') {
      const id = ++seq
      this.items.push({ id, message, type })
      setTimeout(() => this.remove(id), 4500)
    },
    success(m) { this.push(m, 'success') },
    error(m) { this.push(m, 'error') },
    remove(id) { this.items = this.items.filter((t) => t.id !== id) },
  },
})
