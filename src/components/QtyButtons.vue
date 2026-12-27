<script setup>
import { ref } from 'vue'
const props = defineProps({ n: { type: Number, default: 0 }, name: String, full: Boolean })
const emit = defineEmits(['minus', 'plus'])
const plus = ref(null)
function minus() {
  if (props.n === 1) plus.value.focus({ preventScroll: true }) // 減到 0 時「−」會消失，焦點留在「+」
  emit('minus')
}
</script>

<template>
  <span class="qty">
    <template v-if="n">
      <button type="button" class="less" :aria-label="`減少一份${name}`" @click="minus">−</button>
      <output>{{ n }}</output>
    </template>
    <button ref="plus" type="button" class="more" :aria-label="`增加一份${name}`" :disabled="full" @click="emit('plus')">+</button>
  </span>
</template>
