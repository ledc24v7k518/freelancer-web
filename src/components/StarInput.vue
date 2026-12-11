<script setup>
// Chọn số sao 1-5 bằng nút; dùng được bằng bàn phím (mỗi sao là một nút).
defineProps({ modelValue: { type: Number, default: 0 } })
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="star-input" role="radiogroup" aria-label="Số sao">
    <button v-for="n in 5" :key="n" type="button" class="star-btn" :class="{ on: n <= modelValue }" role="radio" :aria-checked="n === modelValue" :aria-label="n + ' sao'" @click="$emit('update:modelValue', n)">★</button>
    <small class="hint">{{ modelValue ? modelValue + '/5' : 'Chọn số sao' }}</small>
  </div>
</template>
