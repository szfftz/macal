<script setup>
import { computed } from 'vue'
import { SWEET_CARD } from '../data/menu.js'
import FoodArt from './FoodArt.vue'
const props = defineProps({ cardValid: Boolean, couponCount: Number, finder: Boolean })
const opts = defineModel({ type: Object })
defineEmits(['coupons'])
const active = computed(() => [
  opts.value.sweetCard && props.cardValid && '甜心卡', opts.value.onePlusOne && '1+1', props.finder && opts.value.vip && 'VIP 卡',
  opts.value.split && '分開結帳', props.couponCount && `${props.couponCount} 張券`,
].filter(Boolean).join('、') || '未使用')
</script>

<template>
  <details class="deals">
  <summary>優惠設定<small>{{ active }}</small></summary>
  <div class="switches">
    <label class="check"><input v-model="opts.sweetCard" type="checkbox" :disabled="!cardValid"><FoodArt id="sweet-card" class="mini" /> 使用甜心卡（買A區送B區）</label>
    <p v-if="!cardValid" class="hint">甜心卡效期 {{ SWEET_CARD.from }} 至 {{ SWEET_CARD.until }}，今天不能用。</p>
    <label class="check"><input v-model="opts.onePlusOne" type="checkbox"><FoodArt id="combo50" class="mini" /> 單點可湊 1+1</label>
    <template v-if="finder">
      <label class="check"><input v-model="opts.vip" type="checkbox"><FoodArt id="add-vip" class="mini" /> 有得來速 VIP 卡（走得來速）</label>
      <label class="check"><input v-model="opts.bigger" type="checkbox"><FoodArt id="fries-l" class="mini" /> 更便宜的話，小份可以換大份</label>
    </template>
    <label class="check"><input v-model="opts.split" type="checkbox"><FoodArt id="piggy" class="mini" /> 願意分開結帳（優惠可以疊更多）</label>
    <button type="button" class="link start" @click="$emit('coupons')">{{ couponCount ? `已啟用 ${couponCount} 張優惠券` : '加入 APP 券或問卷禮' }}</button>
  </div>
  </details>
</template>
