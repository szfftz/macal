<script setup>
import { couponArts, couponTitle } from '../data/coupons.js'
import { artOfName, hasOptions, pattyOf } from '../data/menu.js'
import { sideItems, tierOf, unitPrice } from '../lib/pricing.js'
import BillSplit from './BillSplit.vue'
import CouponStatus from './CouponStatus.vue'
import DealSwitches from './DealSwitches.vue'
import FoodArt from './FoodArt.vue'
import QtyButtons from './QtyButtons.vue'
import SplitOffer from './SplitOffer.vue'

defineProps({ lines: Array, menu: Object, result: Object, suggestion: Object, notices: Array, hints: Array, coupons: Array, split: Boolean, offer: Object })
const opts = defineModel('opts', { type: Object })
const emit = defineEmits(['qty', 'clear', 'apply', 'add', 'edit', 'guide'])

// 套餐或組合裡的東西
function parts(l) {
  if (l.choices) return l.choices.map(artOfName)
  const t = tierOf(l.tier)
  return t ? sideItems(t, l.drink, l.largeFries) : []
}
function detail(l, menu) {
  if (l.choices) return l.choices.join('＋')
  const t = tierOf(l.tier)
  const patty = l.patty && `加${pattyOf(l.itemId)?.name}`
  if (!t) return patty || (menu[l.itemId].contents ?? '')
  return [t.name, patty, l.largeFries && '換大薯', l.drink && menu[l.drink].name].filter(Boolean).join('．')
}
</script>

<template>
  <section class="receipt" aria-label="試算結果">
    <header>
      <h2>這一餐</h2>
      <button v-if="lines.length" type="button" class="link" @click="emit('clear')">清空</button>
    </header>

    <p v-if="!lines.length" class="empty"><FoodArt id="add-bag" />從菜單點一項，價格會算在這裡。</p>
    <ul v-else class="lines">
      <li v-for="l in lines" :key="l.key">
        <FoodArt :id="l.itemId" />
        <div class="what">{{ menu[l.itemId].name }}<small v-if="detail(l, menu)">{{ detail(l, menu) }}</small><span v-if="parts(l).length" class="minis"><FoodArt v-for="(id, i) in parts(l)" :id="id" :key="i" class="mini" /></span></div>
        <QtyButtons :n="l.qty" :name="menu[l.itemId].name" :full="!!menu[l.itemId].max && l.qty >= menu[l.itemId].max" @minus="emit('qty', l, -1)" @plus="emit('qty', l, 1)" />
        <span class="num">${{ unitPrice(l, menu) * l.qty }}<button v-if="hasOptions(menu[l.itemId])" type="button" class="link edit" :aria-label="`修改${menu[l.itemId].name}`" @click="emit('edit', l)">修改</button></span>
      </li>
    </ul>

    <DealSwitches v-model="opts" />

    <CouponStatus :hints="hints" :coupons="coupons" :menu="menu" @add="emit('add', $event)" />
    <p v-for="n in notices" :key="n" class="notice">{{ n }}</p>
    <div v-if="suggestion" class="suggest">
      <FoodArt :id="suggestion.set.itemId" class="mini" />
      <span>{{ menu[suggestion.set.itemId].name }}改點經典配餐，再省 ${{ suggestion.saved }}</span>
      <button type="button" @click="emit('apply')">套用</button>
    </div>

    <BillSplit :lines="lines" :menu="menu" :result="result" :split="split" />
    <div class="pay">
    <dl class="sum" aria-live="polite">
      <div><dt>原價</dt><dd>${{ result.subtotal }}</dd></div>
      <div v-for="(p, i) in result.sweet" :key="'s' + i" class="off">
        <FoodArt id="sweet-card" class="mini" /><dt>甜心卡<small>買{{ menu[p.buy].name }}，送{{ menu[p.free].name }}</small></dt><dd>−${{ p.saved }}</dd>
      </div>
      <div v-for="(p, i) in result.combos" :key="'c' + i" class="off">
        <FoodArt id="combo50" class="mini" /><dt>1+1 = ${{ p.price }}<small>{{ menu[p.red].name }}＋{{ menu[p.white].name }}</small></dt><dd>−${{ p.saved }}</dd>
      </div>
      <div v-for="(u, i) in result.coupons" :key="'u' + i" class="off">
        <FoodArt :id="u.coupon.kind === 'survey' ? couponArts(u.coupon).at(-1) : 'app-icon'" class="mini" /><dt>{{ u.coupon.kind === 'survey' ? '問卷禮' : 'APP 券' }}<small>{{ couponTitle(u.coupon, menu) }}</small></dt><dd>−${{ u.saved }}</dd>
      </div>
      <div class="total"><dt>應付</dt><dd>${{ result.total }}</dd></div>
    </dl>
    <SplitOffer :offer="offer" :applied="split" @change="opts.split = $event" />
    <button v-if="lines.length" type="button" class="primary block" @click="emit('guide')">照著點餐</button>
    </div>
  </section>
</template>
