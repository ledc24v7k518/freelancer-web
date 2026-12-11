<script setup>
import { ref } from 'vue'

defineProps({ busy: Boolean, error: { type: String, default: '' } })
const emit = defineEmits(['submit', 'cancel'])
const reason = ref('')
</script>

<template>
  <div class="modal-back" @click.self="emit('cancel')">
    <form class="modal" role="dialog" aria-modal="true" novalidate @submit.prevent="emit('submit', reason.trim())">
      <h3>Mở tranh chấp</h3>
      <p style="color: var(--muted); margin: 0 0 12px">Tiền ký quỹ sẽ được giữ nguyên cho đến khi quản trị viên xem xét và quyết định giải ngân cho Freelancer hoặc hoàn tiền cho doanh nghiệp. Trong lúc này hai bên không xác nhận hay báo hoàn thành được.</p>
      <div v-if="error" class="alert alert-err">{{ error }}</div>
      <div class="field" style="margin-bottom: 0">
        <label for="dp-reason">Lý do tranh chấp</label>
        <textarea id="dp-reason" v-model="reason" class="textarea" style="min-height: 110px" maxlength="2000" placeholder="Mô tả vấn đề và những gì hai bên đã thỏa thuận…"></textarea>
      </div>
      <div class="row-actions">
        <button type="button" class="btn btn-ghost" @click="emit('cancel')">Hủy</button>
        <button class="btn btn-danger" :disabled="busy">{{ busy ? 'Đang gửi…' : 'Mở tranh chấp' }}</button>
      </div>
    </form>
  </div>
</template>
