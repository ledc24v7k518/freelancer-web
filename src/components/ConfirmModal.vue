<script setup>
defineProps({ title: String, message: String, confirmText: { type: String, default: 'Xác nhận' }, danger: Boolean, busy: Boolean })
defineEmits(['confirm', 'cancel'])
</script>

<template>
  <div class="modal-back" @click.self="$emit('cancel')">
    <div class="modal" role="dialog" aria-modal="true">
      <h3>{{ title }}</h3>
      <p style="color: var(--muted); margin: 0">{{ message }}</p>
      <div class="row-actions">
        <button class="btn btn-ghost" @click="$emit('cancel')">Hủy</button>
        <button class="btn" :class="danger ? 'btn-danger' : 'btn-primary'" :disabled="busy" @click="$emit('confirm')">{{ confirmText }}</button>
      </div>
    </div>
  </div>
</template>
