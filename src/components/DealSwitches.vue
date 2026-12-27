<script setup>
import { computed } from 'vue'
const props = defineProps({ finder: Boolean })
const opts = defineModel({ type: Object })
const active = computed(() => [
  opts.value.onePlusOne && '1+1', props.finder && opts.value.vip && 'VIP 卡',
].filter(Boolean).join('、') || '未使用')
</script>

<template>
  <details class="deals">
  <summary>其他優惠<small>{{ active }}</small></summary>
  <div class="switches">
    <label class="check"><input v-model="opts.onePlusOne" type="checkbox">單點可湊 1+1（10:30 後）</label>
    <template v-if="finder">
      <label class="check"><input v-model="opts.vip" type="checkbox">有得來速 VIP 卡（走得來速）</label>
      <label class="check"><input v-model="opts.bigger" type="checkbox">更便宜的話，小份可以換大份</label>
    </template>
  </div>
  </details>
</template>
