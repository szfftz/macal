<script setup>
import { couponTitle } from '../data/coupons.js'
import { artOfName } from '../data/menu.js'
import { sideItems, tierOf, unitPrice } from '../lib/pricing.js'
import DealSwitches from './DealSwitches.vue'
import FoodArt from './FoodArt.vue'

defineProps({ lines: Array, menu: Object, result: Object, suggestion: Object, notices: Array, cardValid: Boolean, couponCount: Number })
const opts = defineModel('opts', { type: Object })
const emit = defineEmits(['qty', 'clear', 'apply', 'coupons'])

// 套餐或組合裡的東西
function parts(l) {
  if (l.choices) return l.choices.map(artOfName)
  const t = tierOf(l.tier)
  return t ? sideItems(t, l.drink, l.largeFries) : []
}
function detail(l, menu) {
  if (l.choices) return l.choices.join('＋')
  const t = tierOf(l.tier)
  if (!t) return ''
  return [t.name, l.largeFries && '換大薯', l.drink && menu[l.drink].name].filter(Boolean).join('．')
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
        <div class="stepper small">
          <button type="button" :aria-label="`減少 ${menu[l.itemId].name}`" @click="emit('qty', l, -1)">−</button>
          <output>{{ l.qty }}</output>
          <button type="button" :aria-label="`增加 ${menu[l.itemId].name}`" :disabled="menu[l.itemId].max === l.qty" @click="emit('qty', l, 1)">+</button>
        </div>
        <span class="num">${{ unitPrice(l, menu) * l.qty }}</span>
      </li>
    </ul>

    <p v-if="lines.length" class="hint">已自動存在這支裝置，下次打開還在。</p>
    <DealSwitches v-model="opts" :card-valid="cardValid" :coupon-count="couponCount" @coupons="emit('coupons')" />

    <p v-for="n in notices" :key="n" class="notice">{{ n }}</p>
    <div v-if="suggestion" class="suggest">
      <FoodArt :id="suggestion.set.itemId" class="mini" />
      <span>{{ menu[suggestion.set.itemId].name }}改點經典配餐，再省 ${{ suggestion.saved }}</span>
      <button type="button" @click="emit('apply')">套用</button>
    </div>

    <dl class="sum" aria-live="polite">
      <div><dt>原價</dt><dd>${{ result.subtotal }}</dd></div>
      <div v-for="(p, i) in result.sweet" :key="'s' + i" class="off">
        <dt>甜心卡<small>買{{ menu[p.buy].name }}，送{{ menu[p.free].name }}</small><span class="minis"><FoodArt :id="p.buy" class="mini" /><FoodArt :id="p.free" class="mini" /></span></dt><dd>−${{ p.saved }}</dd>
      </div>
      <div v-for="(p, i) in result.combos" :key="'c' + i" class="off">
        <dt>1+1 = ${{ p.price }}<small>{{ menu[p.red].name }}＋{{ menu[p.white].name }}</small><span class="minis"><FoodArt :id="p.red" class="mini" /><FoodArt :id="p.white" class="mini" /></span></dt><dd>−${{ p.saved }}</dd>
      </div>
      <div v-for="(u, i) in result.coupons" :key="'u' + i" class="off">
        <dt>{{ u.coupon.kind === 'survey' ? '問卷禮' : 'APP 券' }}<small>{{ couponTitle(u.coupon, menu) }}</small><span class="minis"><FoodArt v-for="id in Object.keys(u.need)" :id="id" :key="id" class="mini" /></span></dt><dd>−${{ u.saved }}</dd>
      </div>
      <div class="total"><dt>應付</dt><dd>${{ result.total }}</dd></div>
    </dl>
  </section>
</template>
