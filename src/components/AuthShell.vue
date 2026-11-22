<script setup>
import logo from '../assets/logo-light.png'
</script>

<template>
  <div class="auth-wrap">
    <aside class="auth-hero">
      <img class="logo" :src="logo" alt="Freelance Connect" />
      <div>
        <span class="eyebrow">Nền tảng kết nối</span>
        <div class="rule"></div>
        <h1>Kết nối đúng người, đúng việc.</h1>
        <p>Doanh nghiệp đăng dự án, freelancer ứng tuyển, và khoản thanh toán được giữ an toàn cho đến khi công việc hoàn thành.</p>
        <ul class="points">
          <li>Hồ sơ năng lực và đánh giá hai chiều minh bạch</li>
          <li>Ký quỹ bảo vệ cả hai bên</li>
          <li>Trao đổi trực tiếp ngay trên nền tảng</li>
        </ul>
      </div>
      <small style="color: #7d828e">© 2026 Freelance Connect</small>
    </aside>
    <section class="auth-panel">
      <div class="auth-box"><slot /></div>
    </section>
  </div>
</template>
