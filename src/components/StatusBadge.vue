<script setup>
import { computed } from 'vue'

const props = defineProps({ status: { type: String, required: true }, kind: { type: String, default: 'project' } })

const PROJECT = {
  open: ['Đang mở', 'ok'],
  closed: ['Đã đóng', 'mute'],
  awaiting_deposit: ['Chờ nạp ký quỹ', 'warn'],
  in_progress: ['Đang thực hiện', 'info'],
  awaiting_confirmation: ['Chờ xác nhận', 'warn'],
  disputed: ['Tranh chấp', 'bad'],
  completed: ['Hoàn thành', 'ok'],
  cancelled: ['Đã hủy', 'mute'],
}
const APPLICATION = {
  pending: ['Đang chờ', 'warn'],
  accepted: ['Được chấp nhận', 'ok'],
  rejected: ['Bị từ chối', 'bad'],
  withdrawn: ['Đã rút', 'mute'],
}
const view = computed(() => (props.kind === 'application' ? APPLICATION : PROJECT)[props.status] || [props.status, 'mute'])
</script>

<template>
  <span class="badge" :class="view[1]">{{ view[0] }}</span>
</template>
