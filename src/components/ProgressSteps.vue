<script setup>
import { computed } from 'vue'

const props = defineProps({ status: { type: String, required: true } })
const STEPS = ['Chọn ứng viên', 'Nạp ký quỹ', 'Thực hiện', 'Xác nhận', 'Hoàn thành']
// Bước đang diễn ra (chỉ số trong STEPS) theo trạng thái của dự án.
const AT = { awaiting_deposit: 1, in_progress: 2, awaiting_confirmation: 3, disputed: 3, completed: 5, cancelled: 1 }
const current = computed(() => AT[props.status] ?? 0)
</script>

<template>
  <ol class="steps" :class="{ cancelled: status === 'cancelled' }">
    <li v-for="(label, i) in STEPS" :key="label" :class="{ done: i < current, now: i === current && status !== 'completed' }">
      <span class="dot">{{ i < current ? '✓' : i + 1 }}</span>
      <span class="lbl">{{ label }}</span>
    </li>
  </ol>
</template>
