<script setup>
import { computed } from 'vue'
import FoodArt from './FoodArt.vue'
const props = defineProps({ finder: Boolean })
const opts = defineModel({ type: Object })
const active = computed(() => [
  opts.value.onePlusOne && '1+1', props.finder && opts.value.vip && 'VIP 卡',
  opts.value.split && '分開結帳',
].filter(Boolean).join('、') || '未使用')
</script>

<template>
  <details class="deals">
  <summary>其他優惠<small>{{ active }}</small></summary>
  <div class="switches">
    <label class="check"><input v-model="opts.onePlusOne" type="checkbox"><FoodArt id="combo50" class="mini" /> 單點可湊 1+1</label>
    <template v-if="finder">
      <label class="check"><input v-model="opts.vip" type="checkbox"><FoodArt id="add-vip" class="mini" /> 有得來速 VIP 卡（走得來速）</label>
      <label class="check"><input v-model="opts.bigger" type="checkbox"><FoodArt id="fries-l" class="mini" /> 更便宜的話，小份可以換大份</label>
    </template>
    <label class="check"><input v-model="opts.split" type="checkbox"><FoodArt id="piggy" class="mini" /> 願意分開結帳（優惠可以疊更多）</label>
  </div>
  </details>
</template>
