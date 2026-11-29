<script setup>
import { ref } from 'vue'
import { api } from '../api'
import { useToast } from '../stores/toast'

// Nút lưu / bỏ lưu hồ sơ. savedId là id bản ghi đã lưu (null nếu chưa lưu).
const props = defineProps({
  userId: { type: Number, required: true },
  savedId: { type: Number, default: null },
  small: { type: Boolean, default: false },
})
const emit = defineEmits(['update:savedId'])
const toast = useToast()
const busy = ref(false)

async function toggle() {
  busy.value = true
  try {
    if (props.savedId) {
      await api(`/api/saved-profiles/${props.savedId}`, { method: 'DELETE' })
      emit('update:savedId', null)
      toast.success('Đã bỏ lưu hồ sơ')
    } else {
      const res = await api('/api/saved-profiles', { method: 'POST', body: { userId: props.userId } })
      emit('update:savedId', res.saved.id)
      toast.success('Đã lưu hồ sơ')
    }
  } catch (e) {
    toast.error(e.message)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <button class="btn" :class="[savedId ? 'btn-dark' : 'btn-ghost', small ? 'btn-sm' : '']" :disabled="busy" @click.prevent="toggle">
    {{ savedId ? '★ Đã lưu' : '☆ Lưu hồ sơ' }}
  </button>
</template>
