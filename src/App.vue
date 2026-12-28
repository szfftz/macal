<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch, watchEffect } from 'vue'
import { CATEGORIES, DATA_DATE, ITEMS, SET_DRINKS, SWEET_CARD, hasOptions } from './data/menu.js'
import { PRESETS, couponActive, couponExpired } from './data/coupons.js'
import { planToLines } from './lib/finder.js'
import { comparePay } from './lib/bills.js'
import { couponHints, couponUsable, usableOpts, isAvailable, isListed, suggestSet, sweetCardValid, tiersFor, warnings } from './lib/pricing.js'
import ItemDialog from './components/ItemDialog.vue'
import FinderView from './components/FinderView.vue'
import FoodArt from './components/FoodArt.vue'
import MyDeals from './components/MyDeals.vue'
import QtyButtons from './components/QtyButtons.vue'
import Receipt from './components/Receipt.vue'
import SiteCredit from './components/SiteCredit.vue'

const STORE = 'macal-v1'
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} } }
const saved = load()
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' })
const available = ITEMS.filter((i) => isAvailable(i, today))
const known = new Set(available.map((i) => i.id))

const lines = ref((saved.lines ?? []).filter((l) => known.has(l.itemId) && (!l.drink || known.has(l.drink))))
const opts = ref({ sweetCard: false, app: (saved.coupons ?? []).some((c) => c.on), onePlusOne: true, vip: false, bigger: true, split: false, ...saved.opts })
if (lines.value.some((l) => l.itemId === 'add-vip')) opts.value.vip = true // 以前點過的照樣保留
const view = ref(saved.view === 'finder' ? 'finder' : 'menu')
const sheet = ref(false)
const wants = ref(Object.fromEntries(Object.entries(saved.wants ?? {}).filter(([id]) => id[0] === '*' || known.has(id))))
const mine = saved.coupons ?? []
const coupons = ref(PRESETS.filter((p) => !couponExpired(p, today)).map((p) => ({ ...p, on: mine.find((c) => c.id === p.id)?.on ?? false })))
// 依台北時間預選供應時段
const clock = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit' })
const period = ref(clock >= '05:00' && clock < '10:30' ? 'morning' : 'day')
const query = ref('')
const active = ref(null)

watch([lines, opts, wants, coupons, view], () => {
  try {
    localStorage.setItem(STORE, JSON.stringify({ lines: lines.value, opts: opts.value, wants: wants.value, coupons: coupons.value.map(({ id, on }) => ({ id, on })), view: view.value }))
  } catch { /* 無痕模式等情況存不了，不影響試算 */ }
}, { deep: true })

// 取消勾選 VIP 卡，就拿掉 +10 元那一項
watch(() => opts.value.vip, (on) => {
  if (on) return
  undo.value = null
  lines.value = lines.value.filter((l) => l.itemId !== 'add-vip')
})

const menu = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
const cardValid = sweetCardValid(today)
const activeOpts = computed(() => usableOpts(opts.value, today, period.value))
// 這個時段用不到的券不能選，也不列入計算；勾選會留著，換時段就恢復
const usable = computed(() => coupons.value.filter((c) => couponUsable(c, menu, period.value)).map((c) => c.id))
const activeCoupons = computed(() => (opts.value.app ? coupons.value.filter((c) => couponActive(c, today) && usable.value.includes(c.id)) : []))
// 使用者按了「套用」，而且分開真的比較便宜，才分開結帳
const pay = computed(() => comparePay(lines.value, menu, activeOpts.value, activeCoupons.value))
const split = computed(() => opts.value.split && !!pay.value.offer)
const result = computed(() => (split.value ? pay.value.many : pay.value.one))
const payOpts = computed(() => ({ ...activeOpts.value, split: split.value }))
const hints = computed(() => couponHints(lines.value, menu, payOpts.value, activeCoupons.value))
const suggestion = computed(() => suggestSet(lines.value, menu, payOpts.value, SET_DRINKS, activeCoupons.value))
const notices = computed(() => warnings(lines.value, menu))
const count = computed(() => lines.value.reduce((s, l) => s + l.qty, 0))

const sections = computed(() => {
  const q = query.value.trim().toLowerCase()
  const fits = (t) => !t || t === 'all' || t === period.value
  const pickItems = (test) => available.filter(test)
  return CATEGORIES.filter((c) => q || fits(c.period)).map((c) => {
    if (c.id === 'vip')
      return { ...c, groups: opts.value.vip ? [{ id: 'vip', items: pickItems((i) => i.id === 'add-vip' && (!q || i.name.toLowerCase().includes(q))) }] : [] }
    if (c.id !== 'sweet')
      return { ...c, groups: [{ id: c.id, items: pickItems((i) => i.cat === c.id && i.id !== 'add-vip' && (q ? isListed(i, period.value) && i.name.toLowerCase().includes(q) : fits(i.time))) }] }
    if (q || !activeOpts.value.sweetCard) return { ...c, groups: [] } // 沒勾甜心卡不顯示；搜尋時不重複列出
    const zoneItems = (ids) => pickItems((i) => ids.includes(i.id) && isListed(i, period.value) && fits(i.time))
    return { ...c, groups: [
      { id: 'sweet-a', title: '甜心卡A區', hint: '買一項', items: zoneItems(SWEET_CARD.a) },
      { id: 'sweet-b', title: '甜心卡B區', hint: '免費送一項', items: zoneItems(SWEET_CARD.b) },
    ] }
  }).filter((c) => c.groups.some((g) => g.items.length))
})

const lineKey = (l) => JSON.stringify([l.itemId, l.tier, l.drink, l.largeFries, l.choices, ...(l.patty ? ['patty'] : [])])
function add(line, list = lines.value) {
  const key = lineKey(line)
  const found = list.find((l) => l.key === key)
  const max = menu[line.itemId].max
  if (max && list.some((l) => l.itemId === line.itemId)) return
  if (found) found.qty += line.qty
  else list.push({ ...line, key })
}
function pick(item) {
  if (hasOptions(item)) active.value = item
  else addOne(item)
}
const addOne = (item) => add({ itemId: item.id, qty: 1, tier: null, drink: null, largeFries: false, choices: null })
// 「+」：點過的照上次的配法再加一份，沒點過的加單點
function plus(item) {
  const last = lines.value.findLast((l) => l.itemId === item.id)
  if (last) changeQty(last, 1)
  else if (item.choose) active.value = item
  else addOne(item)
}
const setFrom = (item) => item.price + Math.min(...tiersFor(item).map((t) => t.surcharge))
function changeQty(line, d) {
  line.qty += d
  if (line.qty <= 0) lines.value = lines.value.filter((l) => l !== line)
}
const editing = ref(null)
function edit(line) { editing.value = line; active.value = menu[line.itemId] }
function save(line) {
  const old = lines.value.indexOf(editing.value)
  if (old < 0) return add(line)
  const list = lines.value.filter((l) => l !== editing.value)
  const n = list.length
  add(line, list)
  if (list.length > n) list.splice(old, 0, list.pop()) // 留在原本的位置
  lines.value = list
}
// 清空後幾秒內可以復原
const undo = ref(null)
let undoTimer = 0
function clearAll(target) {
  const before = target.value
  const wasSplit = opts.value.split
  opts.value.split = false
  target.value = Array.isArray(before) ? [] : {}
  sheet.value = false
  undo.value = () => { target.value = before; opts.value.split = wasSplit; undo.value = null }
  clearTimeout(undoTimer)
  undoTimer = setTimeout(() => { undo.value = null }, 6000)
}
const clearLines = () => clearAll(lines)
const clearWants = () => clearAll(wants)
function applySuggestion() {
  const { next, set } = suggestion.value
  const list = next.filter((l) => l !== set).map((l) => ({ ...l }))
  add({ ...set, choices: null }, list)
  lines.value = list
}
const ordered = computed(() => {
  const n = {}
  for (const l of lines.value) n[l.itemId] = (n[l.itemId] || 0) + l.qty
  return n
})
const removeLast = (id) => changeQty(lines.value.findLast((l) => l.itemId === id), -1)
const zone = (id) => {
  if (!activeOpts.value.sweetCard) return ''
  const z = [SWEET_CARD.a.includes(id) && 'A', SWEET_CARD.b.includes(id) && 'B'].filter(Boolean).join('/')
  return z && `甜心卡${z}區`
}
function usePlan(plan) {
  const list = []
  for (const l of planToLines(plan)) add(l, list)
  lines.value = list
  show('menu')
  sheet.value = true
}
function show(v) {
  view.value = v
  query.value = ''
  sheet.value = false
  undo.value = null
  window.scrollTo(0, 0)
}
const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
const onKey = (e) => { if (e.key === 'Escape') sheet.value = false }
addEventListener('keydown', onKey)
// 用滑鼠或手指點完按鈕就放掉焦點，不留外框；鍵盤操作（detail 為 0）不受影響
const onClick = (e) => {
  if (!e.detail) return
  e.target.closest?.('button')?.blur()
  if (e.target.closest?.('label')) setTimeout(() => { if (document.activeElement?.type === 'checkbox') document.activeElement.blur() })
}
addEventListener('click', onClick)

// 滑到一半開始搜尋時，回到結果開頭
watch(query, async () => {
  await nextTick()
  const el = document.querySelector('.layout')
  if (el.getBoundingClientRect().top < 0) el.scrollIntoView()
})
watch([lines, wants], () => {
  if (view.value === 'menu' ? count.value : Object.keys(wants.value).length) undo.value = null // 又點了新的就不能再復原，免得蓋掉
  else sheet.value = false
}, { deep: true })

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
    const passed = [...document.querySelectorAll('.cat')].filter((s) => s.getBoundingClientRect().top < 150)
    current.value = passed.at(-1)?.id ?? sections.value[0]?.id
  })
}
addEventListener('scroll', onScroll, { passive: true })
watch(sections, onScroll, { flush: 'post' })
watch(current, (id) => {
  const b = catBar.value?.querySelector(`[data-cat="${id}"]`)
  if (b) catBar.value.scrollTo({ left: b.offsetLeft - catBar.value.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' })
})
onBeforeUnmount(() => { removeEventListener('keydown', onKey); removeEventListener('click', onClick); removeEventListener('scroll', onScroll) })
</script>

<template>
  <div class="band"><header class="top">
    <div class="brand"><h1>macal</h1><p>非官方麥當勞門市價試算</p></div>
    <nav class="views" aria-label="功能">
      <button v-for="(n, k) in { menu: '自己點', finder: '幫我省' }" :key="k" type="button" :aria-current="view === k ? 'page' : null" @click="show(k)">{{ n }}</button>
    </nav>
    <div class="segment" role="group" aria-label="供應時段">
      <button type="button" :aria-pressed="period === 'morning'" @click="period = 'morning'">早餐</button>
      <button type="button" :aria-pressed="period === 'day'" @click="period = 'day'">10:30 後</button>
    </div>
  </header></div>

  <MyDeals v-model:opts="opts" v-model:coupons="coupons" :menu="menu" :usable="usable" :card-valid="cardValid" :hints="view === 'menu' ? hints : []" @add="(id) => addOne(menu[id])" />
  <div class="tools">
    <input v-model="query" type="search" placeholder="搜尋餐點" aria-label="搜尋餐點">
  </div>

  <nav v-if="view === 'menu'" ref="catBar" class="cats" aria-label="菜單分類">
    <button v-for="(c, i) in sections" :key="c.id" type="button" :data-cat="c.id" :aria-current="(current ? current === c.id : i === 0) ? 'true' : null" @click="goTo(c.id)">{{ c.name }}</button>
  </nav>

  <div v-if="view === 'menu'" class="layout">
    <main>
      <p v-if="!sections.length" class="empty">找不到「{{ query }}」，換個關鍵字試試。</p>
      <section v-for="c in sections" :id="c.id" :key="c.id" class="cat">
        <h2>{{ c.name }}</h2>
        <template v-for="g in c.groups" :key="g.id">
        <h3 v-if="g.title" class="group-title">{{ g.title }}<span>{{ g.hint }}</span></h3>
        <div class="grid">
          <div v-for="i in g.items" :key="i.id" class="item" :class="{ on: ordered[i.id] }">
            <FoodArt :id="i.id" />
            <span class="name">
              <button type="button" class="hit" @click="pick(i)">{{ i.name }}</button>
              <small v-if="i.contents">{{ i.contents }}</small>
              <small v-if="i.note">{{ i.note }}</small>
              <small v-if="i.until">至 {{ i.until.slice(5).replace('-', '/') }}</small>
              <small v-if="i.unsure" class="unsure">{{ i.unsure }}</small>
              <i v-if="zone(i.id)" class="zone">{{ zone(i.id) }}</i>
            </span>
            <span class="meta">
              <b>${{ i.price }}</b>
              <small v-if="i.set">套餐 ${{ setFrom(i) }} 起</small>
            </span>
            <QtyButtons :n="ordered[i.id]" :name="i.name" :full="!!i.max && ordered[i.id] >= i.max" @minus="removeLast(i.id)" @plus="plus(i)" />
          </div>
        </div>
        </template>
      </section>
      <footer class="about">
        <p v-if="activeOpts.sweetCard">甜心卡：買A區任一項，免費送B區任一項。不限組數，但同一筆不能和 1+1 併用，試算會自動挑最省的配法。</p>
        <p>價格整理於 {{ DATA_DATE }}，由多個公開網站交叉比對，並非官方價目表。實際售價、供應品項與優惠規則以門市為準，不含歡樂送與外送平台價格。</p>
        <SiteCredit />
      </footer>
    </main>
    <aside id="receipt" :class="{ open: sheet }">
      <button type="button" class="sheet-close" @click="sheet = false">收起明細</button>
      <Receipt v-model:opts="opts" :lines="lines" :menu="menu" :result="result" :split="split" :offer="pay.offer" :suggestion="suggestion" :notices="notices" :hints="hints" :coupons="activeCoupons" @add="(id) => addOne(menu[id])" @qty="changeQty" @edit="edit" @clear="clearLines" @apply="applySuggestion" />
    </aside>
  </div>

  <FinderView v-else v-model:opts="opts" v-model:wants="wants" v-model:sheet="sheet" :menu="menu" :items="available" :period="period" :query="query" :coupons="activeCoupons" :active-opts="activeOpts" @clear="clearWants" @use="usePlan" />

  <div v-if="sheet" class="scrim" @click="sheet = false" />
  <button v-if="count && view === 'menu' && !sheet" type="button" class="mobile-bar" @click="sheet = true"><span>{{ count }} 份</span><b>應付 ${{ result.total }}</b><span>{{ hints.some((h) => h.state === 'add') ? '可加免費餐點' : '看明細' }}</span></button>
  <ItemDialog v-if="active" :key="active.id" :item="active" :line="editing" :menu="menu" @add="save" @close="active = editing = null" />
  <p v-if="undo" class="toast" role="status">已清空<button type="button" @click="undo()">復原</button></p>
</template>
