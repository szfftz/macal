<script setup>
import { couponArts, couponTitle } from '../data/coupons.js'
import FoodArt from './FoodArt.vue'

defineProps({ menu: Object })
const coupons = defineModel({ type: Array })
</script>

<template>
  <div class="coupons">
    <h2>我的優惠券</h2>
    <ul v-if="coupons.length" class="coupon-list">
      <li v-for="c in coupons" :key="c.id">
        <label class="check">
          <input v-model="c.on" type="checkbox">
          <span>
            <span class="tag">{{ c.kind === 'survey' ? '問卷禮' : 'APP 券' }}</span> <b>{{ couponTitle(c, menu) }}</b>
            <small v-if="c.until">至 {{ c.until }}</small>
            <small v-if="c.note">{{ c.note }}</small>
            <span class="minis"><FoodArt v-for="id in couponArts(c)" :id="id" :key="id" class="mini" /></span>
          </span>
        </label>
      </li>
    </ul>
    <p v-else class="empty">目前沒有可用的優惠券。</p>
  </div>
</template>
