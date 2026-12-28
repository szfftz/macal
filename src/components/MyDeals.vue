<script setup>
import { computed, ref } from 'vue'
import { couponArts, couponTitle } from '../data/coupons.js'
import { couponPeriod } from '../lib/pricing.js'
import CouponStatus from './CouponStatus.vue'
import FoodArt from './FoodArt.vue'

const props = defineProps({ usable: Array, menu: Object, cardValid: Boolean, hints: Array })
defineEmits(['add'])
const opts = defineModel('opts', { type: Object })
const coupons = defineModel('coupons', { type: Array })
const can = (c) => props.usable.includes(c.id)
const picked = computed(() => coupons.value.filter((c) => c.on && can(c)).length)
const sheet = ref(null)
// 第一次勾 APP 就直接打開選券
const onApp = (e) => { if (e.target.checked && !picked.value && coupons.value.length) sheet.value.showModal() }
</script>

<template>
  <section class="mine" aria-label="我有的優惠">
    <div class="have">
      <label v-if="cardValid" class="check"><input v-model="opts.sweetCard" type="checkbox"><FoodArt id="sweet-card" class="mini" />有甜心卡</label>
      <label class="check"><input v-model="opts.app" type="checkbox" @change="onApp"><FoodArt id="app-icon" class="mini" />有 APP</label>
      <label class="check"><input v-model="opts.vip" type="checkbox"><FoodArt id="add-vip" class="mini" />有得來速 VIP 卡</label>
      <button v-if="opts.app && coupons.length" type="button" class="choose" @click="sheet.showModal()">選 APP 優惠券<span v-if="picked" class="picked">已選 {{ picked }} 張</span><svg class="chevron" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg></button>
    </div>
    <p v-if="opts.app && !coupons.length" class="empty">目前沒有可用的優惠券。</p>
    <CouponStatus :hints="hints" :coupons="coupons" :menu="menu" used @add="$emit('add', $event)" />
    <dialog ref="sheet" class="picker" aria-labelledby="coupon-title" @click.self="sheet.close()">
      <header><h2 id="coupon-title">選 APP 優惠券</h2><button type="button" class="icon" aria-label="關閉" @click="sheet.close()">✕</button></header>
      <div class="coupon-scroll"><ul class="coupon-list">
        <li v-for="c in coupons" :key="c.id">
          <label class="check">
            <input type="checkbox" :checked="c.on && can(c)" :disabled="!can(c)" @change="c.on = $event.target.checked">
            <FoodArt :id="couponArts(c).at(-1)" class="mini" />
            <span>
              {{ couponTitle(c, menu) }}
              <small v-if="c.kind === 'survey'">問卷禮</small>
              <small v-if="!can(c)">{{ couponPeriod(c, menu) === 'morning' ? '早餐才能用' : '10:30 後才能用' }}</small>
              <small v-else-if="c.until">至 {{ c.until.slice(5).replace('-', '/') }}</small>
              <small v-if="c.note">{{ c.note }}</small>
            </span>
          </label>
        </li>
      </ul></div>
      <footer><button type="button" class="primary" @click="sheet.close()">完成</button></footer>
    </dialog>
  </section>
</template>
