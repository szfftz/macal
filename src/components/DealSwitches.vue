<script setup>
import { computed } from 'vue'
defineProps({ finder: Boolean })
const opts = defineModel({ type: Object })
const active = computed(() => (opts.value.onePlusOne ? '1+1' : '未使用'))
</script>

<template>
  <details class="deals">
  <summary>其他優惠<small>{{ active }}</small></summary>
  <div class="switches">
    <label class="check"><input v-model="opts.onePlusOne" type="checkbox">單點可湊 1+1（10:30 後）</label>
    <label v-if="finder" class="check"><input v-model="opts.bigger" type="checkbox">更便宜的話，小份可以換大份</label>
  </div>
  </details>
</template>
