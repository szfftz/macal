<script setup>
import { computed } from 'vue'
import { couponArts, couponTitle } from '../data/coupons.js'
import CouponStatus from './CouponStatus.vue'
import FoodArt from './FoodArt.vue'

defineProps({ menu: Object, cardValid: Boolean, hints: Array })
defineEmits(['add'])
const opts = defineModel('opts', { type: Object })
const coupons = defineModel('coupons', { type: Array })
const picked = computed(() => coupons.value.filter((c) => c.on).length)
const startOpen = !picked.value // 選過就先收起來，不占版面
</script>

<template>
  <section class="mine" aria-label="我有的優惠">
    <div class="have">
      <label v-if="cardValid" class="check"><input v-model="opts.sweetCard" type="checkbox"><FoodArt id="sweet-card" class="mini" />有甜心卡</label>
      <label class="check"><input v-model="opts.app" type="checkbox"><FoodArt id="app-icon" class="mini" />有 APP</label>
    </div>
    <details v-if="opts.app && coupons.length" :open="startOpen">
      <summary>選優惠券<span v-if="picked" class="picked">已選 {{ picked }} 張</span></summary>
      <ul class="coupon-list">
        <li v-for="c in coupons" :key="c.id">
          <label class="check">
            <input v-model="c.on" type="checkbox">
            <FoodArt :id="couponArts(c).at(-1)" class="mini" />
            <span>
              {{ couponTitle(c, menu) }}
              <small v-if="c.kind === 'survey'">問卷禮</small>
              <small v-if="c.until">至 {{ c.until.slice(5).replace('-', '/') }}</small>
              <small v-if="c.note">{{ c.note }}</small>
            </span>
          </label>
        </li>
      </ul>
    </details>
    <p v-else-if="opts.app" class="empty">目前沒有可用的優惠券。</p>
    <CouponStatus :hints="hints" :coupons="coupons" :menu="menu" used @add="$emit('add', $event)" />
  </section>
</template>
