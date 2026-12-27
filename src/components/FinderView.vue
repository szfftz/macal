<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { artOfName, CATEGORIES } from '../data/menu.js'
import { couponTitle } from '../data/coupons.js'
import { WILDCARDS, planToLines, wantsNow } from '../lib/finder.js'
import FinderWorker from '../lib/finder.worker.js?worker&inline' // 包進主檔，網站更新後開著的舊畫面才不會找不到
import { splitBills } from '../lib/guide.js'
import { periodOf, quote, tierOf } from '../lib/pricing.js'
import BillSplit from './BillSplit.vue'
import DealSwitches from './DealSwitches.vue'
import FoodArt from './FoodArt.vue'
import QtyButtons from './QtyButtons.vue'
import SiteCredit from './SiteCredit.vue'
import SplitOffer from './SplitOffer.vue'

const props = defineProps({ menu: Object, items: Array, period: String, query: String, coupons: Array, activeOpts: Object })
const opts = defineModel('opts', { type: Object })
const wants = defineModel('wants', { type: Object })
const emit = defineEmits(['use', 'clear'])
const sheet = defineModel('sheet', { type: Boolean })
const found = ref({ one: null, many: null }) // 一筆結帳、分開結帳各自最省的買法
// 換成點餐單後的樣子，用來列出怎麼分開結帳
const cart = computed(() => {
  const { one, many } = found.value
  if (!one || !many || many.cost >= one.cost) return null
  const lines = planToLines(many)
  const result = quote(lines, props.menu, { ...props.activeOpts, split: true }, props.coupons)
  const bills = splitBills(lines, props.menu, result, true).length
  return bills > 1 ? { lines, result, offer: { bills, saved: one.cost - many.cost } } : null
})
const split = computed(() => opts.value.split && !!cart.value)
const plan = computed(() => (split.value ? found.value.many : found.value.one))
const busy = ref(false)
const failed = ref(false)

const fits = (p) => !p || p === 'all' || p === props.period
const wildcards = computed(() => WILDCARDS.filter((w) => fits(w.period)))
const groups = computed(() => {
  const q = props.query.trim().toLowerCase()
  return CATEGORIES.map((c) => ({
    ...c,
    items: props.items.filter((i) => i.cat === c.id && !i.choose && !['addon', 'share'].includes(i.cat) && fits(periodOf(i)) && (!q || i.name.toLowerCase().includes(q))),
  })).filter((c) => c.items.length)
})
const nameOf = (id) => WILDCARDS.find((w) => w.id === id)?.name ?? props.menu[id].name
const artOf = (id) => WILDCARDS.find((w) => w.id === id)?.art ?? id
const openMenu = computed(() => Object.fromEntries(props.items.map((i) => [i.id, i])))
// 另一個時段才有的留在清單上，但不列入計算
const now = computed(() => wantsNow(wants.value, openMenu.value, props.period))
const isLater = (id) => !Object.keys(wantsNow({ [id]: 1 }, openMenu.value, props.period)).length
const total = computed(() => Object.values(now.value).reduce((s, n) => s + n, 0))
const listed = computed(() => Object.keys(wants.value).length)
function change(id, d) {
  const n = (wants.value[id] || 0) + d
  if (n > 0) wants.value[id] = n
  else delete wants.value[id]
}

let worker = null
let job = 0
let timer = null
let working = false // 分開結帳的那次可能還在背後算
function stop() { worker?.terminate(); worker = null }
function search() {
  clearTimeout(timer)
  if (working) stop() // 前一次還沒算完就不用算了
  failed.value = false
  const id = ++job
  working = false
  if (!total.value) { found.value = { one: null, many: null }; busy.value = false; return }
  busy.value = true
  timer = setTimeout(() => {
    working = true
    let one = null
    if (!worker) {
      worker = new FinderWorker()
      worker.onerror = () => { working = false; busy.value = false; failed.value = true; stop() }
    }
    worker.onmessage = ({ data }) => {
      if (data.id !== job) return
      if ('one' in data) {
        one = data.one
        if (opts.value.split && one) return // 已選分開結帳，等兩種都算完再換畫面
        found.value = { one, many: null }
      } else {
        working = false
        found.value = { one, many: data.many }
      }
      busy.value = false
      failed.value = !one
    }
    worker.postMessage(JSON.parse(JSON.stringify({ id, wants: now.value, menu: openMenu.value, opts: props.activeOpts, coupons: props.coupons, period: props.period })))
  }, 150)
}
// 只是切換要不要分開結帳時，不用重算
watch(() => JSON.stringify([wants.value, props.items.length, { ...props.activeOpts, split: false }, props.coupons, props.period]), search, { immediate: true })
onBeforeUnmount(() => { clearTimeout(timer); stop() })

const KIND = { single: '單點', set: '套餐', 'set-ball': '套餐加購', combo: '1+1', sweet: '甜心卡', coupon: '優惠券', vip: 'VIP 卡' }
function describe(b) {
  const n = (id) => props.menu[id].name
  if (b.kind === 'sweet') return { title: `買${n(b.gives[0])}，送${n(b.gives[1])}` }
  if (b.kind === 'coupon' && !b.line) return { title: couponTitle(b.coupon, props.menu), sub: b.free ? `拿${n(b.free)}` : '' }
  if (b.line) return {
    title: `${n(b.line.itemId)}．${tierOf(b.line.tier).name}`,
    sub: b.gives.slice(1).map(n).join('＋'),
  }
  return { title: b.gives.map(n).join('＋') }
}
const steps = computed(() => (plan.value?.steps ?? []).map((b) => ({ ...b, ...describe(b), tag: KIND[b.kind] })).sort((a, b) => b.cost - a.cost))
</script>

<template>
  <div class="layout finder">
    <main>
      <template v-if="!query">
      <h2>我想吃什麼</h2>
      <p class="hint">點選想吃的，沒有特別指定就選「都可以」。</p>
      <div class="chips">
        <div v-for="w in wildcards" :key="w.id" class="chip gold" :class="{ on: wants[w.id] }">
          <button type="button" class="hit" @click="change(w.id, 1)">{{ w.name }}</button>
          <QtyButtons :n="wants[w.id]" :name="w.name" @minus="change(w.id, -1)" @plus="change(w.id, 1)" />
        </div>
      </div>
      </template>
      <p v-if="!groups.length" class="empty">找不到「{{ query }}」，換個關鍵字試試。</p>
      <details v-for="(g, i) in groups" :key="g.id + !!query" :open="!!query || i === 0">
        <summary>{{ g.name }}</summary>
        <div class="picks">
          <div v-for="it in g.items" :key="it.id" class="pick" :class="{ on: wants[it.id] }">
            <FoodArt :id="it.id" />
            <button type="button" class="hit" @click="change(it.id, 1)">{{ it.name }}</button>
            <b class="num">${{ it.price }}</b>
            <QtyButtons :n="wants[it.id]" :name="it.name" @minus="change(it.id, -1)" @plus="change(it.id, 1)" />
          </div>
        </div>
      </details>
      <footer class="about"><SiteCredit /></footer>
    </main>

    <aside id="receipt" class="panel" :class="{ open: sheet }">
      <button type="button" class="sheet-close" @click="sheet = false">收起買法</button>
      <section class="receipt" aria-label="最省買法">
        <header><h2>{{ plan?.approx ? '這樣買很省' : '最省這樣買' }}</h2><button v-if="listed" type="button" class="link" @click="emit('clear')">清空</button></header>
        <p v-if="!listed" class="empty"><FoodArt id="piggy" />先選想吃的，最省的買法會出現在這裡。</p>
        <p v-else-if="!total" class="notice">選的餐點現在這個時段都沒有賣，請切換時段或再選別的。</p>
        <div id="answer" aria-live="polite" :aria-busy="busy" :class="{ busy }">
          <p v-if="failed && !busy" class="notice">沒有算出來，請再試一次。<button type="button" class="link" @click="search">重新計算</button></p>
          <template v-else-if="plan && total">
            <ol class="steps">
              <li v-for="(s, i) in steps" :key="i"><div><span class="tag">{{ s.tag }}</span> {{ s.title }}<small v-if="s.sub">{{ s.sub }}</small><span class="minis"><FoodArt v-for="(id, j) in s.gives" :id="id" :key="j" class="mini" /></span></div><span class="num">${{ s.cost }}</span></li>
            </ol>
            <p v-if="plan.surplus.length" class="hint">還會多拿到：{{ plan.surplus.join('、') }}<span class="minis"><FoodArt v-for="(n, i) in plan.surplus" :id="artOfName(n)" :key="i" class="mini" /></span></p>
            <dl class="sum">
              <div><dt>全部單點</dt><dd>${{ plan.singles }}</dd></div>
              <div v-if="plan.singles > plan.cost" class="off"><dt>省下</dt><dd>${{ plan.singles - plan.cost }}</dd></div>
              <div class="total"><dt>應付</dt><dd>${{ plan.cost }}</dd></div>
            </dl>
            <SplitOffer :offer="cart?.offer" :applied="split" @change="opts.split = $event" />
            <BillSplit v-if="split" :lines="cart.lines" :result="cart.result" :menu="menu" split />
            <button type="button" class="primary block" :disabled="busy" @click="emit('use', plan)">換成這份點餐單</button>
          </template>
          <p v-else-if="busy" class="empty">計算中…</p>
        </div>
        <template v-if="listed">
        <h3>想吃的</h3>
        <ul class="lines two">
          <li v-for="(q, id) in wants" :key="id" :class="{ later: isLater(id) }">
            <FoodArt :id="artOf(id)" />
            <div class="what">{{ nameOf(id) }}<small v-if="isLater(id)">{{ period === 'day' ? '早餐才有' : '10:30 後才有' }}，先不計算</small></div>
            <QtyButtons :n="q" :name="nameOf(id)" @minus="change(id, -1)" @plus="change(id, 1)" />
          </li>
        </ul>
        </template>
        <DealSwitches v-model="opts" finder />

      </section>
    </aside>
    <button v-if="listed && !sheet" type="button" class="mobile-bar" @click="sheet = true">
      <span>{{ total }} 樣</span><b>{{ busy ? '計算中…' : plan ? `${plan.approx ? '應付' : '最省'} $${plan.cost}` : total ? '沒有算出來' : '這個時段沒賣' }}</b><span>看買法</span>
    </button>
  </div>
</template>
