import { DAY_TIERS, LARGE_FRIES_UPGRADE, MORNING_DRINKS, ONE_PLUS_ONE, SET_DRINKS, SWEET_CARD } from '../data/menu.js'
import { drinkSurcharge, periodOf, tiersFor } from './pricing.js'

// 「都可以」的願望，彼此不重疊
export const WILDCARDS = [
  { id: '*burger', art: 'bigmac', name: '漢堡都可以', period: 'day', match: (i) => ['beef', 'chicken', 'limited'].includes(i.cat) && /堡|麥香/.test(i.name) },
  { id: '*morning', art: 'm-sausage-egg', name: '早餐主餐都可以', period: 'morning', match: (i) => i.cat === 'breakfast' },
  { id: '*fries', art: 'fries-m', name: '薯條都可以', period: 'day', match: (i) => i.id.startsWith('fries-') },
  { id: '*chicken', art: 'nug4', name: '雞塊炸雞都可以', period: 'day', match: (i) => /^(nug|wing|fried)/.test(i.id) },
  { id: '*drink', art: 'cola-m', name: '飲料咖啡都可以', period: 'all', match: (i) => ['drink', 'coffee'].includes(i.cat) },
  { id: '*sweet', art: 'cone-l', name: '甜點都可以', period: 'all', match: (i) => i.cat === 'dessert' },
]
const wild = Object.fromEntries(WILDCARDS.map((w) => [w.id, w]))

// 大份可以抵小份
const BIGGER = { fried2: ['fried1'], 'wing-s6': ['wing-s'], 'americano-gl': ['americano-g'], 'fries-l': ['fries-m', 'fries-s'], 'fries-m': ['fries-s'], nug10: ['nug6', 'nug4'], nug6: ['nug4'],
  'soup-l': ['soup-s'], 'cone-l': ['cone'], 'latte-l': ['latte'] }
for (const d of ['cola', 'zero', 'sprite', 'lemon', 'black', 'green']) BIGGER[`${d}-m`] = [`${d}-s`]

// 早餐時段的麥克雞塊是另一份 id，也要能抵小份
Object.assign(BIGGER, { 'm-nug10': ['m-nug6', 'nug4'], 'm-nug6': ['nug4'] })

// 完整計算的狀態數上限（約 14 樣都不同）；超過就分組算，再反覆重配
const EXACT_STATES = 2 ** 14
const REFINE_MS = 3000
const states = (needs) => Object.values(needs).reduce((s, n) => s * (n + 1), 1)

/** wants: { id 或 *萬用: 數量 }。回傳花費最低的買法；同價時選拿到東西較多的。 */
export function findBest(wants, menu, opts, coupons, { period, isOpen = () => true, full = false, exactStates = EXACT_STATES }) {
  const ok = (id) => menu[id] && isOpen(menu[id]) && [null, period].includes(periodOf(menu[id]))
  const items = Object.values(menu).filter((i) => ok(i.id) && !i.choose && !['addon', 'share', 'combo', 'kids'].includes(i.cat))
  const price = (id) => menu[id].price
  const chain = (id) => [id, ...(opts.bigger ? BIGGER[id] ?? [] : []), ...WILDCARDS.filter((w) => w.match(menu[id])).map((w) => w.id)]
  const chains = Object.fromEntries(items.map((i) => [i.id, chain(i.id)]))
  const hit = (id, needs) => chains[id]?.find((n) => needs[n] > 0)

  // 一個欄位可放的品項：剛好想要的，加上每個萬用願望與「多拿」各一個最划算的
  function slot(ids, needs, prefer) {
    const list = ids.filter(ok)
    if (full || !list.length) return list
    const by = (l) => l.reduce((a, b) => ((prefer === 'min' ? price(b) < price(a) : price(b) > price(a)) ? b : a))
    const out = new Set(list.filter((id) => chains[id]?.some((n) => !wild[n] && needs[n] > 0)))
    for (const w of WILDCARDS) if (needs[w.id] > 0) { const l = list.filter((id) => w.match(menu[id])); if (l.length) out.add(by(l)) }
    out.add(by(list))
    return [...out]
  }

  const mains = items.filter((i) => i.set === period).map((i) => i.id)
  function* sets(needs) {
    for (const main of slot(mains, needs, 'min'))
      for (const t of tiersFor(menu[main])) {
        const isDay = DAY_TIERS.includes(t)
        const drinks = !t.drink ? [null] : slot(isDay ? SET_DRINKS : MORNING_DRINKS, needs, 'min')
        if (t.drink && !drinks.includes('cola-m')) drinks.push('cola-m')
        const fixed = t.fries ? [] : t.items
        for (const drink of drinks)
          for (const large of t.fries ? [false, true] : [false]) {
            const gives = [main, ...fixed, ...(t.fries ? [large ? 'fries-l' : 'fries-m'] : []), ...(drink ? [drink] : [])]
            const cost = price(main) + t.surcharge + (large ? LARGE_FRIES_UPGRADE.price : 0) + (drink ? drinkSurcharge(menu[drink]) : 0)
            const set = { kind: 'set', gives, cost, line: { itemId: main, tier: t.id, drink, largeFries: large } }
            yield set
            if (isDay && needs['sweet-ball'] > 0 && ok('sweet-ball')) yield { ...set, kind: 'set-ball', gives: [...gives, 'sweet-ball'], cost: cost + price('add-ball') }
          }
      }
  }

  // 套餐只和還缺什麼有關，和用過哪些券無關，算過就記住
  const setCache = new Map()

  function* bundles(needs, st) {
    for (const i of items) if (hit(i.id, needs)) yield { kind: 'single', gives: [i.id], cost: i.price }
    // 只用到一樣東西的套餐一定比單點貴，不必往下算
    const useful = (b) => {
      if (full) return true
      const left = { ...needs }
      let n = 0
      for (const x of b.gives) { const h = hit(x, left); if (h) { left[h]--; n++ } }
      return n > 1
    }
    let cached = setCache.get(st.key)
    if (!cached) {
      const all = [...sets(needs)]
      setCache.set(st.key, cached = { all, useful: all.filter(useful) })
    }
    const allSets = cached.all
    if (st.setOn) yield* cached.useful
    if (st.comboOn && period === 'day')
      for (const t of ONE_PLUS_ONE.tiers)
        for (const a of slot(t.reds, needs, 'max')) for (const b of slot(ONE_PLUS_ONE.whites, needs, 'max')) yield { kind: 'combo', gives: [a, b], cost: t.price }
    if (st.sweetOn)
      for (const a of slot(SWEET_CARD.a, needs, 'min')) for (const b of slot(SWEET_CARD.b, needs, 'max')) yield { kind: 'sweet', gives: [a, b], cost: price(a) }
    for (const [k, coupon] of coupons.entries()) {
      // 早晚都賣的主餐，早餐時段換成早餐那份
      const twin = period === 'morning' && items.find((i) => i.twin && i.twin === coupon.buy)
      const c = twin ? { ...coupon, buy: twin.id } : coupon
      if (!st.couponOn || c.type === 'spend' || st.used & (1 << k) || (!opts.split && st.used)) continue
      const tag = { kind: 'coupon', coupon, bit: 1 << k }
      if (['setget', 'amsetget'].includes(c.type)) {
        if (c.type === (period === 'day' ? 'setget' : 'amsetget')) for (const s of allSets) for (const y of c.get.filter(ok)) {
          const b = { ...s, ...tag, gives: [...s.gives, y], free: y, ball: s.kind === 'set-ball' }
          if (useful(b)) yield b
        }
      } else if (ok(c.buy)) {
        if (c.type === 'bogo') yield { ...tag, gives: [c.buy, c.buy], cost: price(c.buy) }
        if (c.type === 'price') yield { ...tag, gives: [c.buy], cost: c.price }
        if (c.type === 'buyget') for (const y of c.get.filter(ok)) yield { ...tag, gives: [c.buy, y], cost: price(c.buy), free: y }
      }
    }
  }

  const better = (a, b) => !b || a.cost < b.cost || (a.cost === b.cost && a.value > b.value)
  const isPlain = (b) => ['single', 'set', 'set-ball'].includes(b.kind)
  let approx = false
  let runs = 1
  function run(start, { sweetOn = false, comboOn = opts.onePlusOne, couponOn = true, setOn = true, needPlain = false } = {}) {
    const memo = new Map()
    // owe：還欠一樣不套優惠的餐點，給 VIP 卡那筆用
    const go = (needs, used, owe) => {
      const keys = Object.keys(needs).filter((k) => needs[k] > 0).sort((a, b) => !!wild[a] - !!wild[b] || (a < b ? -1 : 1))
      if (!keys.length) return owe ? null : { cost: 0, value: 0, steps: null }
      const key = keys.map((k) => k + needs[k]).join()
      const id = key + '|' + used + (owe ? '|vip' : '')
      if (memo.has(id)) return memo.get(id)
      let best = null
      for (const b of bundles(needs, { sweetOn, comboOn, couponOn, setOn, used, key })) {
        const next = { ...needs }
        const took = []
        for (const x of b.gives) { const n = hit(x, next); if (n) { next[n]--; took.push(n) } }
        if (!took.includes(keys[0])) continue
        const rest = go(next, used | (b.bit ?? 0), owe && !isPlain(b))
        if (!rest) continue
        const cand = { cost: b.cost + rest.cost, value: b.gives.reduce((s, x) => s + price(x), 0) + rest.value, steps: { b, took, rest: rest.steps } }
        if (better(cand, best)) best = cand
      }
      memo.set(id, best)
      return best
    }
    if (states(start) <= exactStates) return go(start, 0, needPlain)

    approx = true
    const list = (r) => { const out = []; for (let s = r.steps; s; s = s.rest) out.push(s); return out }
    const count = (ids) => ids.reduce((n, id) => ({ ...n, [id]: (n[id] ?? 0) + 1 }), {})
    const usedBy = (steps) => steps.reduce((u, s) => u | (s.b.bit ?? 0), 0)
    // 先每幾樣一組算出可行的買法
    const units = Object.entries(start).flatMap(([id, n]) => Array(n).fill(id))
    const groups = Math.ceil(units.length / 8)
    let steps = []
    for (let g = 0; g < groups; g++) {
      const r = go(count(units.filter((_, i) => i % groups === g)), usedBy(steps), needPlain && !g)
      if (!r) return null
      steps.push(...list(r))
    }
    // 再反覆挑幾步拆開重配，變便宜就換掉，連續多次沒進步就停
    let seed = 7
    const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
    const until = performance.now() + REFINE_MS / runs
    for (let idle = 0; idle < 30 + steps.length * 6 && performance.now() < until; idle++) {
      const kept = [...steps] // 用位置取出：相同的步驟可能是同一個物件
      const pick = []
      const ids = []
      while (kept.length && ids.length < 9) {
        const i = rnd(kept.length)
        const s = kept[i]
        if (pick.length && ids.length + s.took.length > 10) break
        kept.splice(i, 1)
        pick.push(s); ids.push(...s.took)
      }
      const r = go(count(ids), usedBy(kept), needPlain && !kept.some((s) => isPlain(s.b)))
      const old = { cost: pick.reduce((s, x) => s + x.b.cost, 0), value: pick.reduce((s, x) => s + x.b.gives.reduce((t, y) => t + price(y), 0), 0) }
      if (r && better(r, old)) { if (r.cost < old.cost) idle = 0; steps = [...kept, ...list(r)] }
    }
    return {
      cost: steps.reduce((s, x) => s + x.b.cost, 0),
      value: steps.reduce((s, x) => s + x.b.gives.reduce((t, y) => t + price(y), 0), 0),
      steps: steps.reduceRight((next, s) => ({ b: s.b, took: s.took, rest: next }), null),
    }
  }
  const unroll = (r) => { const out = []; for (let s = r.steps; s; s = s.rest) out.push(s.b); return out }

  const total = Object.values(wants).reduce((s, n) => s + n, 0)
  if (!total) return null
  let best = null
  const consider = (r, extra = []) => {
    if (!r) return
    const steps = [...unroll(r), ...extra]
    const cand = { cost: r.cost + extra.reduce((s, b) => s + b.cost, 0), value: r.value + extra.reduce((s, b) => s + price(b.gives[0]), 0), steps }
    if (better(cand, best)) best = cand
  }
  const minus = (id) => { const n = hit(id, wants); return n ? { ...wants, [n]: wants[n] - 1 } : null }
  const starts = [[wants, []]]
  // VIP 卡 +10 元需要另有消費
  if (opts.vip && total > 1)
    for (const y of ['cone', 'hash', 'fries-s'].filter(ok)) { const w = minus(y); if (w) starts.push([w, [{ kind: 'vip', gives: [y], cost: price('add-vip') }]]) }
  runs = starts.length * (opts.sweetCard ? 2 : 1) + 4 * coupons.filter((c) => c.type === 'spend').length
  for (const [w, extra] of starts) {
    // 同一筆結帳時，甜心卡、1+1、APP 券、VIP 卡不能全部疊用，分情境各算一次
    const alone = !opts.split && extra.length
    const needPlain = !!extra.length
    consider(run(w, alone ? { comboOn: false, couponOn: false } : { needPlain }), extra)
    if (opts.sweetCard && !alone)
      consider(run(w, opts.split ? { sweetOn: true, needPlain } : { sweetOn: true, comboOn: false, couponOn: false }), extra)
  }
  // 滿額券：扣掉贈品後要達標。最省的買法不到門檻時，改試不湊 1+1、不配套餐
  for (const c of coupons.filter((x) => x.type === 'spend'))
    for (const y of c.get.filter(ok)) {
      const w = minus(y)
      if (!w || total < 2) continue
      for (const x of [{}, { comboOn: false }, { setOn: false }, { comboOn: false, setOn: false }]) {
        const r = run(w, { couponOn: false, ...x })
        if (r && r.cost >= c.min) consider(r, [{ kind: 'coupon', coupon: c, gives: [y], cost: 0, free: y }])
        if (r && r.cost >= c.min && x.comboOn === undefined && x.setOn === undefined) break
      }
    }
  if (!best) return null

  // 對照：全部單點的最低價；以及多拿到的東西
  const cheapest = (n) => Math.min(...items.filter((i) => (wild[n] ? wild[n].match(i) : i.id === n)).map((i) => i.price))
  const singles = Object.entries(wants).reduce((s, [n, q]) => s + (q ? cheapest(n) * q : 0), 0)
  const left = { ...wants }
  const surplus = []
  for (const b of best.steps) {
    for (const x of b.gives) { const n = hit(x, left); if (n) left[n]--; else surplus.push(menu[x].name) }
  }
  return { ...best, singles, surplus, approx }
}

/** 有兩種以上的優惠，分開結帳才可能更便宜 */
export const canSplit = (opts, coupons) => !!opts.sweetCard + !!opts.onePlusOne + !!opts.vip + coupons.length > 1

/** 想吃的清單裡，這個時段買得到的（早晚都賣的換成目前時段那份） */
export function wantsNow(wants, menu, period) {
  const out = {}
  const fits = (id) => (wild[id] ? ['all', period].includes(wild[id].period) : !!menu[id] && [null, period].includes(periodOf(menu[id])))
  const swap = (id) => menu[id]?.twin ?? Object.values(menu).find((i) => i.twin === id)?.id
  for (const [id, n] of Object.entries(wants)) {
    const use = fits(id) ? id : swap(id)
    if (use && fits(use)) out[use] = (out[use] || 0) + n
  }
  return out
}

/** 把找到的買法變成購物車的品項 */
export function planToLines(plan) {
  const blank = { tier: null, drink: null, largeFries: false, choices: null }
  return plan.steps.flatMap((b) => {
    if (b.kind === 'vip') return [{ ...blank, itemId: 'add-vip', qty: 1, choices: [{ cone: '蛋捲冰淇淋', hash: '薯餅', 'fries-s': '薯條（小）' }[b.gives[0]]] }]
    if (!b.line) return b.gives.map((itemId) => ({ ...blank, itemId, qty: 1 }))
    const extra = [...(b.kind === 'set-ball' || b.ball ? ['add-ball'] : []), ...(b.free ? [b.free] : [])]
    return [{ ...blank, ...b.line, qty: 1 }, ...extra.map((itemId) => ({ ...blank, itemId, qty: 1 }))]
  })
}
