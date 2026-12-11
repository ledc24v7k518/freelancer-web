<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../api'
import { money } from '../format'
import StatusBadge from '../components/StatusBadge.vue'

const s = ref(null)
const error = ref('')
const loading = ref(true)
const order = ['open', 'awaiting_deposit', 'in_progress', 'awaiting_confirmation', 'disputed', 'completed', 'cancelled', 'closed']
const rows = computed(() => (s.value ? order.map((k) => [k, s.value.projects.byStatus[k] || 0]) : []))

onMounted(async () => {
  try { s.value = await api('/api/admin/stats') } catch (e) { error.value = e.message } finally { loading.value = false }
})
</script>

<template>
  <div class="page-head"><div><span class="eyebrow">Quản trị</span><h1>Tổng quan hệ thống</h1><p>Số liệu tính tại thời điểm mở trang.</p></div></div>
  <div v-if="loading" class="spinner" role="status" aria-label="Đang tải"></div>
  <div v-else-if="error" class="alert alert-err">{{ error }}</div>
  <template v-else>
    <div class="kpis">
      <router-link to="/admin/users" class="card kpi"><span>Freelancer</span><b>{{ s.users.freelancers }}</b></router-link>
      <router-link to="/admin/users" class="card kpi"><span>Doanh nghiệp</span><b>{{ s.users.employers }}</b><small v-if="s.users.locked">{{ s.users.locked }} tài khoản bị khóa</small></router-link>
      <router-link to="/admin/projects" class="card kpi"><span>Dự án</span><b>{{ s.projects.total }}</b></router-link>
      <router-link to="/admin/disputes" class="card kpi" :class="{ alert: s.disputes.open }"><span>Tranh chấp đang mở</span><b>{{ s.disputes.open }}</b><small>{{ s.disputes.resolved }} đã giải quyết</small></router-link>
    </div>

    <div class="admin-cols">
      <section class="card card-pad">
        <h3>Dự án theo trạng thái</h3>
        <div v-for="r in rows" :key="r[0]" class="side-row"><StatusBadge :status="r[0]" /><b>{{ r[1] }}</b></div>
      </section>
      <section class="card card-pad">
        <h3>Dòng tiền</h3>
        <div class="side-row"><span>Đã nạp ký quỹ (VNPay)</span><b class="price">{{ money(s.money.deposited) }}</b></div>
        <div class="side-row"><span>Đang giữ ký quỹ</span><b class="price">{{ money(s.money.heldInEscrow) }}</b></div>
        <div class="side-row"><span>Đã giải ngân cho Freelancer</span><b class="price">{{ money(s.money.released) }}</b></div>
        <div class="side-row"><span>Đã hoàn tiền doanh nghiệp</span><b class="price">{{ money(s.money.refunded) }}</b></div>
        <div class="side-row"><span>Danh mục</span><b>{{ s.categories }}</b></div>
        <div class="side-row"><span>Đánh giá</span><b>{{ s.reviews }}</b></div>
      </section>
    </div>
  </template>
</template>
