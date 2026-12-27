<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch, watchEffect } from 'vue'
import { CATEGORIES, DATA_DATE, ITEMS, SET_DRINKS, SWEET_CARD } from './data/menu.js'
import { PRESETS, couponActive, couponExpired } from './data/coupons.js'
import { planToLines } from './lib/finder.js'
import { isAvailable, quote, suggestSet, sweetCardValid, warnings } from './lib/pricing.js'
import ItemDialog from './components/ItemDialog.vue'
import CouponView from './components/CouponView.vue'
import FinderView from './components/FinderView.vue'
import FoodArt from './components/FoodArt.vue'
import Receipt from './components/Receipt.vue'

const STORE = 'macal-v1'
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} } }
const saved = load()
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' })
const available = ITEMS.filter((i) => isAvailable(i, today))
const known = new Set(available.map((i) => i.id))

const overrides = reactive(saved.overrides ?? {})
const lines = ref((saved.lines ?? []).filter((l) => known.has(l.itemId)))
const opts = ref({ sweetCard: false, buyCard: false, onePlusOne: true, vip: false, bigger: true, split: false, ...saved.opts })
const view = ref('menu')
const sheet = ref(false)
const wants = ref(Object.fromEntries(Object.entries(saved.wants ?? {}).filter(([id]) => id[0] === '*' || known.has(id))))
const mine = saved.coupons ?? []
const coupons = ref([...PRESETS.map((p) => ({ ...p, on: mine.find((c) => c.id === p.id)?.on ?? false })), ...mine.filter((c) => c.id.startsWith('u'))].filter((c) => !couponExpired(c, today)))
// 依台北時間預選供應時段
const clock = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit' })
const period = ref(clock >= '05:00' && clock < '10:30' ? 'morning' : 'day')
const query = ref('')
const editing = ref(false)
const active = ref(null)

watch([overrides, lines, opts, wants, coupons], () => {
  try {
    localStorage.setItem(STORE, JSON.stringify({ overrides, lines: lines.value, opts: opts.value, wants: wants.value, coupons: coupons.value }))
  } catch { /* 無痕模式等情況存不了，不影響試算 */ }
}, { deep: true })

const menu = computed(() => Object.fromEntries(ITEMS.map((i) => [i.id, { ...i, price: overrides[i.id] ?? i.price }])))
const cardValid = sweetCardValid(today)
const activeOpts = computed(() => ({ ...opts.value, sweetCard: opts.value.sweetCard && cardValid }))
const activeCoupons = computed(() => coupons.value.filter((c) => couponActive(c, today)))
const openItems = computed(() => available.map((i) => menu.value[i.id]))
const result = computed(() => quote(lines.value, menu.value, activeOpts.value, activeCoupons.value))
const suggestion = computed(() => suggestSet(lines.value, menu.value, activeOpts.value, SET_DRINKS, activeCoupons.value))
const notices = computed(() => warnings(lines.value, menu.value))
const count = computed(() => lines.value.reduce((s, l) => s + l.qty, 0))

const sections = computed(() => {
  const q = query.value.trim().toLowerCase()
  const fits = (t) => !t || t === 'all' || t === period.value
  return CATEGORIES.filter((c) => q || fits(c.period)).map((c) => ({
    ...c,
    items: available
      .filter((i) => i.cat === c.id && (q ? i.name.toLowerCase().includes(q) : fits(i.time)))
      .map((i) => menu.value[i.id]),
  })).filter((c) => c.items.length)
})

const lineKey = (l) => JSON.stringify([l.itemId, l.tier, l.drink, l.largeFries, l.choices])
function add(line, list = lines.value) {
  const key = lineKey(line)
  const found = list.find((l) => l.key === key)
  const max = menu.value[line.itemId].max
  if (max && list.some((l) => l.itemId === line.itemId)) return
  if (found) found.qty += line.qty
  else list.push({ ...line, key })
}
function pick(item) {
  if (item.set || item.choose) active.value = item
  else add({ itemId: item.id, qty: 1, tier: null, drink: null, largeFries: false, choices: null })
}
function changeQty(line, d) {
  line.qty += d
  if (line.qty <= 0) lines.value = lines.value.filter((l) => l !== line)
}
function applySuggestion() {
  const { next, set } = suggestion.value
  const list = next.filter((l) => l !== set).map((l) => ({ ...l }))
  add({ ...set, choices: null }, list)
  lines.value = list
}
function setPrice(id, e) {
  const v = Math.round(Number(e.target.value))
  const base = ITEMS.find((i) => i.id === id).price
  if (e.target.value === '' || !(v >= 0) || v === base) delete overrides[id]
  else overrides[id] = v
  e.target.value = menu.value[id].price
}
const resetPrices = () => Object.keys(overrides).forEach((k) => delete overrides[k])
const ordered = computed(() => {
  const n = {}
  for (const l of lines.value) n[l.itemId] = (n[l.itemId] || 0) + l.qty
  return n
})
const removeLast = (id) => changeQty(lines.value.findLast((l) => l.itemId === id), -1)
const zone = (id) => [SWEET_CARD.a.includes(id) && 'A', SWEET_CARD.b.includes(id) && 'B'].filter(Boolean)
function usePlan(plan) {
  const list = []
  for (const l of planToLines(plan)) add(l, list)
  lines.value = list
  show('menu')
  sheet.value = true
}
function show(v) {
  view.value = v
  sheet.value = false
  window.scrollTo(0, 0)
}
const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
const onKey = (e) => { if (e.key === 'Escape') sheet.value = false }
addEventListener('keydown', onKey)

// 面板打開時鎖住背景捲動
watchEffect(() => document.documentElement.classList.toggle('locked', sheet.value || !!active.value))

// 分類列跟著捲動位置標示目前分類
const current = ref('')
const catBar = ref(null)
let frame = 0
function onScroll() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (view.value !== 'menu') return
    const passed = [...document.querySelectorAll('.cat')].filter((s) => s.getBoundingClientRect().top < 130)
    current.value = passed.at(-1)?.id ?? sections.value[0]?.id
  })
}
addEventListener('scroll', onScroll, { passive: true })
watch(current, (id) => {
  const b = catBar.value?.querySelector(`[data-cat="${id}"]`)
  if (b) catBar.value.scrollTo({ left: b.offsetLeft - catBar.value.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' })
})
onBeforeUnmount(() => { removeEventListener('keydown', onKey); removeEventListener('scroll', onScroll) })
</script>

<template>
  <div class="band"><header class="top">
    <div class="brand"><h1>macal</h1><p>台灣麥當勞門市價試算．非官方</p></div>
    <nav class="views" aria-label="功能">
      <button v-for="(n, k) in { menu: '菜單試算', finder: '幫我找最省', coupons: '優惠券' }" :key="k" type="button" :aria-current="view === k ? 'page' : null" @click="show(k)">{{ n }}</button>
    </nav>
    <div v-if="view !== 'coupons'" class="tools">
      <div class="segment" role="group" aria-label="供應時段">
        <button type="button" :aria-pressed="period === 'morning'" @click="period = 'morning'">早餐</button>
        <button type="button" :aria-pressed="period === 'day'" @click="period = 'day'">10:30 後</button>
      </div>
      <input v-if="view === 'menu'" v-model="query" type="search" placeholder="搜尋餐點" aria-label="搜尋餐點">
      <button v-if="view === 'menu'" type="button" class="plain" :aria-pressed="editing" @click="editing = !editing">{{ editing ? '完成' : '修改價格' }}</button>
    </div>
  </header></div>

  <nav v-if="view === 'menu'" ref="catBar" class="cats" aria-label="菜單分類">
    <button v-for="(c, i) in sections" :key="c.id" type="button" :data-cat="c.id" :aria-current="(current ? current === c.id : i === 0) ? 'true' : null" @click="goTo(c.id)">{{ c.name }}</button>
  </nav>

  <div v-if="view === 'menu'" class="layout">
    <main>
      <p v-if="editing" class="edit-bar">
        直接改成門市看到的單點價，套餐價會跟著變，只存在這個瀏覽器。
        <button v-if="Object.keys(overrides).length" type="button" class="link" @click="resetPrices">全部還原</button>
      </p>
      <p v-if="!sections.length" class="empty">找不到「{{ query }}」，換個關鍵字試試。</p>
      <section v-for="c in sections" :id="c.id" :key="c.id" class="cat">
        <h2>{{ c.name }}</h2>
        <div class="grid">
          <div v-for="i in c.items" :key="i.id" class="item" :class="{ on: ordered[i.id] }">
            <FoodArt :id="i.id" />
            <span class="name">
              <button v-if="!editing" type="button" class="hit" @click="pick(i)">{{ i.name }}</button><template v-else>{{ i.name }}</template>
              <small v-if="i.note">{{ i.note }}</small>
              <small v-if="i.until">至 {{ i.until.slice(5).replace('-', '/') }}</small>
              <small v-if="i.unsure" class="unsure">{{ i.unsure }}</small>
            </span>
            <span class="meta">
              <input v-if="editing" type="number" min="0" inputmode="numeric" :value="i.price" :aria-label="`${i.name}價格`" @change="setPrice(i.id, $event)">
              <b v-else>${{ i.price }}</b>
              <i v-for="z in zone(i.id)" :key="z" class="zone" :title="`甜心卡 ${z} 區`">{{ z }}</i>
            </span>
            <span v-if="ordered[i.id] && !editing" class="count">
              <button type="button" :aria-label="`減少一份${i.name}`" @click="removeLast(i.id)">−</button><b>{{ ordered[i.id] }}</b>
            </span>
          </div>
        </div>
      </section>
      <footer class="about">
        <p><i class="zone">A</i> <i class="zone">B</i> 是甜心卡的 A 區與 B 區。每次最多用 3 組，同一筆不能和 1+1 併用，試算會自動挑最省的配法。</p>
        <p>價格整理於 {{ DATA_DATE }}，由多個公開網站交叉比對，並非官方價目表。實際售價、供應品項與優惠規則以門市為準，不含歡樂送與外送平台價格。</p>
      </footer>
    </main>
    <aside id="receipt" :class="{ open: sheet }">
      <button type="button" class="sheet-close" @click="sheet = false">收起明細</button>
      <Receipt v-model:opts="opts" :lines="lines" :menu="menu" :result="result" :suggestion="suggestion" :notices="notices" :card-valid="cardValid" :coupon-count="activeCoupons.length" @coupons="show('coupons')" @qty="changeQty" @clear="lines = []" @apply="applySuggestion" />
    </aside>
  </div>

  <FinderView v-else-if="view === 'finder'" v-model:opts="opts" v-model:wants="wants" :menu="menu" :items="openItems" :period="period" :coupons="activeCoupons" :card-valid="cardValid" :active-opts="activeOpts" @use="usePlan" @coupons="show('coupons')" />
  <CouponView v-else v-model="coupons" :menu="menu" :items="openItems" :today="today" />

  <div v-if="sheet && view === 'menu'" class="scrim" @click="sheet = false" />
  <button v-if="count && view === 'menu' && !sheet" type="button" class="mobile-bar" @click="sheet = true"><span>{{ count }} 份</span><b>應付 ${{ result.total }}</b><span>看明細</span></button>
  <ItemDialog v-if="active" :key="active.id" :item="active" :menu="menu" @add="add" @close="active = null" />
</template>
