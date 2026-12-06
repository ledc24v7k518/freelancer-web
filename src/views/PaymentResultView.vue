<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const status = computed(() => String(route.query.status || 'invalid'))
const projectId = computed(() => route.query.projectId)

const VIEW = {
  success: { cls: 'alert-ok', title: 'Nạp ký quỹ thành công', text: 'Tiền đã được hệ thống giữ. Dự án chuyển sang “Đang thực hiện” và Freelancer có thể bắt đầu.' },
  refunded: { cls: 'alert-info', title: 'Đã hoàn tiền vào ví', text: 'Giao dịch thành công nhưng dự án không còn chờ nạp ký quỹ nên số tiền đã được hoàn vào ví của bạn.' },
  failed: { cls: 'alert-err', title: 'Thanh toán chưa thành công', text: 'Giao dịch bị hủy hoặc không hợp lệ, bạn chưa bị trừ tiền. Hãy mở lại dự án và thử thanh toán lần nữa.' },
  invalid: { cls: 'alert-err', title: 'Không xác minh được giao dịch', text: 'Kết quả trả về không hợp lệ (sai chữ ký hoặc không tìm thấy giao dịch). Nếu tài khoản ngân hàng đã bị trừ tiền, hãy liên hệ quản trị viên.' },
}
const view = computed(() => VIEW[status.value] || VIEW.invalid)
</script>

<template>
  <div class="card card-pad pay-result">
    <div class="alert" :class="view.cls" style="margin: 0 0 18px"><b>{{ view.title }}</b></div>
    <p>{{ view.text }}</p>
    <div class="row-actions">
      <router-link v-if="projectId" :to="`/projects/${projectId}`" class="btn btn-primary">Về trang dự án</router-link>
      <router-link v-if="status === 'refunded'" to="/wallet" class="btn btn-ghost">Xem ví</router-link>
      <router-link to="/" class="btn btn-ghost">Danh sách dự án</router-link>
    </div>
  </div>
</template>
