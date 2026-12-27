import {
  DAY_TIERS, ITEMS, KIDS_EXTRA, MORNING_TIERS, SET_DRINK_CREDIT, SET_DRINK_UPGRADE, LARGE_FRIES_UPGRADE, ONE_PLUS_ONE, SWEET_CARD, pattyOf,
} from '../data/menu.js'
import { bestWithCoupons } from './coupons.js'

const TIERS = [...DAY_TIERS, ...MORNING_TIERS]
export const tierOf = (id) => TIERS.find((t) => t.id === id)

export const periodOf = (i) => i.time ?? (i.set === 'day' ? 'day' : null)
const twins = new Set(ITEMS.flatMap((i) => (i.twin ? [i.id, i.twin] : [])))
/** 兩個時段都買得到 */
const allDay = (i) => twins.has(i.id) || !periodOf(i)
/** 同一項有早餐與 10:30 後兩份時，只列目前時段那份 */
export const isListed = (i, period) => !twins.has(i.id) || periodOf(i) === period
/** 優惠券限哪個時段：morning、day，或 null（都能用） */
export function couponPeriod(c, menu) {
  if (c.type === 'setget') return 'day'
  if (c.type === 'amsetget') return 'morning'
  return c.buy && !allDay(menu[c.buy]) ? periodOf(menu[c.buy]) : null
}
/** 目前時段能不能用 */
export const couponUsable = (c, menu, period) => [null, period].includes(couponPeriod(c, menu))
export const isAvailable = (item, today) => !item.until || today <= item.until
export const sweetCardValid = (today) => today >= SWEET_CARD.from && today <= SWEET_CARD.until

export function tiersFor(item) {
  if (!item.set) return []
  const all = item.set === 'day' ? DAY_TIERS : MORNING_TIERS
  return item.tiers ? all.filter((t) => item.tiers.includes(t.id)) : all
}

/** 配餐裡的東西（不含主餐），給畫面顯示小圖 */
export const sideItems = (tier, drink, largeFries) => [...(tier.fries && largeFries ? ['fries-l'] : tier.items), ...(tier.drink && drink ? [drink] : [])]

export const drinkSurcharge = (drink) => SET_DRINK_UPGRADE[drink.id] ?? Math.max(0, drink.price - SET_DRINK_CREDIT)
/** 兒童餐選項的加價 */
export const choiceExtra = (item, name) => (item.choose === 'kids' && KIDS_EXTRA[name]) || 0

/** 一行的單價。line = { itemId, qty, tier?, drink?, largeFries?, choices? } */
export function unitPrice(line, menu) {
  const item = menu[line.itemId]
  let price = item.price + (line.choices ?? []).reduce((s, name) => s + choiceExtra(item, name), 0)
  if (line.patty) price += pattyOf(line.itemId)?.price ?? 0
  const tier = tierOf(line.tier)
  if (!tier) return price
  price += tier.surcharge
  if (tier.drink && line.drink) price += drinkSurcharge(menu[line.drink])
  if (tier.fries && line.largeFries) price += LARGE_FRIES_UPGRADE.price
  return price
}

/** 列出從 counts 取最多 max 件 B 區品項的所有組合 */
function* pickFree(ids, counts, max, start = 0, picked = []) {
  yield picked
  if (picked.length === max) return
  for (let i = start; i < ids.length; i++) {
    const used = picked.filter((p) => p === ids[i]).length
    if (used < (counts[ids[i]] || 0)) yield* pickFree(ids, counts, max, i, [...picked, ids[i]])
  }
}

function matchOnePlusOne(counts, menu) {
  const expand = (ids) => ids.flatMap((id) => Array(counts[id] || 0).fill(id))
  // 每組省下 = (紅區單點價 − 組合價) + 白區單點價，兩邊各自由大到小配對就是最佳解
  const reds = ONE_PLUS_ONE.tiers
    .flatMap((t) => expand(t.reds).map((id) => ({ id, price: t.price, gain: menu[id].price - t.price })))
    .sort((x, y) => y.gain - x.gain)
  const whites = expand(ONE_PLUS_ONE.whites).sort((x, y) => menu[y].price - menu[x].price)
  const pairs = []
  for (let i = 0; i < Math.min(reds.length, whites.length); i++) {
    const saved = reds[i].gain + menu[whites[i]].price
    if (saved <= 0) break
    pairs.push({ red: reds[i].id, white: whites[i], price: reds[i].price, saved })
  }
  return pairs
}

/** 單點品項在甜心卡與 1+1 之間的最省分配。每件商品只能用在一個優惠。 */
export function bestDiscounts(counts, menu, { sweetCard, onePlusOne }) {
  const redGain = {}
  for (const t of ONE_PLUS_ONE.tiers) for (const id of t.reds) redGain[id] = menu[id].price - t.price
  let best = { sweet: [], combos: [], saved: 0 }
  for (const free of pickFree(SWEET_CARD.b, counts, sweetCard ? SWEET_CARD.maxPerOrder : 0)) {
    const left = { ...counts }
    for (const id of free) left[id]--
    // 付費的 A 區品項，優先用掉對 1+1 沒幫助的
    const paid = SWEET_CARD.a
      .flatMap((id) => Array(left[id] || 0).fill(id))
      .sort((x, y) => (redGain[x] ?? -Infinity) - (redGain[y] ?? -Infinity) || 0)
    if (paid.length < free.length) continue
    const sweet = free.map((id, i) => ({ buy: paid[i], free: id, saved: menu[id].price }))
    for (const p of sweet) left[p.buy]--
    const combos = onePlusOne ? matchOnePlusOne(left, menu) : []
    const saved = [...sweet, ...combos].reduce((s, p) => s + p.saved, 0)
    if (saved > best.saved) best = { sweet, combos, saved }
  }
  return best
}

export function quote(lines, menu, opts = {}, coupons = []) {
  const subtotal = lines.reduce((s, l) => s + unitPrice(l, menu) * l.qty, 0)
  const counts = {}
  // 加了肉片的漢堡不能再湊 1+1 或用券
  for (const l of lines) if (!l.tier && !l.patty) counts[l.itemId] = (counts[l.itemId] || 0) + l.qty
  const setsIn = (tiers) => lines.filter((l) => tiers.some((t) => t.id === l.tier)).reduce((s, l) => s + l.qty, 0)
  const sets = { setget: setsIn(DAY_TIERS), amsetget: setsIn(MORNING_TIERS) }
  const deals = bestWithCoupons(counts, menu, opts, coupons, { subtotal, sets })
  return { subtotal, ...deals, total: subtotal - deals.saved }
}

/**
 * 每張選了的券目前的狀態：
 * used 已折｜add 加入 items 其中一項就免費｜limit 不能和目前的優惠同一筆｜need 還沒點到條件
 */
export function couponHints(lines, menu, opts, coupons) {
  const now = quote(lines, menu, opts, coupons)
  const usedIn = (q, c) => q.coupons.find((u) => u.coupon.id === c.id)
  const times = new Set(lines.map((l) => periodOf(menu[l.itemId])).filter(Boolean))
  const fits = (id) => menu[id] && (!periodOf(menu[id]) || !times.size || times.has(periodOf(menu[id])))
  return coupons.map((c) => {
    const used = usedIn(now, c)
    if (used) return { id: c.id, state: 'used', saved: used.saved }
    const gifts = (c.type === 'bogo' ? [c.buy] : c.get ?? []).filter(fits)
    const plus = (id) => [...lines, { key: 'gift', itemId: id, qty: 1, tier: null }]
    const items = gifts.filter((id) => {
      const q = quote(plus(id), menu, opts, coupons)
      return q.total <= now.total && usedIn(q, c)
    })
    if (items.length) return { id: c.id, state: 'add', items }
    const alone = { ...opts, sweetCard: false, onePlusOne: false, split: true }
    if ([lines, ...gifts.map(plus)].some((l) => usedIn(quote(l, menu, alone, [c]), c)))
      return { id: c.id, state: 'limit' }
    const need = { setget: '超值全餐', amsetget: '早餐套餐', spend: `滿 $${c.min}` }[c.type] ?? menu[c.buy].name
    return { id: c.id, state: 'need', need }
  })
}

/** 單點主餐＋中／大薯＋飲料若改成經典配餐更便宜，回傳改法與省下金額 */
export function suggestSet(lines, menu, opts, setDrinks, coupons = []) {
  const now = quote(lines, menu, opts, coupons).total
  const singles = lines.filter((l) => !l.tier)
  const take = (list, key) => list.flatMap((l) => (l.key === key ? (l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []) : [l]))
  let best = null
  for (const main of singles.filter((l) => menu[l.itemId].set === 'day'))
    for (const fries of singles.filter((l) => ['fries-m', 'fries-l'].includes(l.itemId)))
      for (const drink of singles.filter((l) => setDrinks.includes(l.itemId))) {
        const set = { key: 'suggested', itemId: main.itemId, qty: 1, tier: 'A', drink: drink.itemId, largeFries: fries.itemId === 'fries-l', ...(main.patty && { patty: true }) }
        const next = [...[main, fries, drink].reduce((acc, l) => take(acc, l.key), lines), set]
        const saved = now - quote(next, menu, opts, coupons).total
        if (saved > 0 && (!best || saved > best.saved)) best = { saved, set, next }
      }
  return best
}

export function warnings(lines, menu) {
  const out = []
  const times = new Set(lines.map((l) => (allDay(menu[l.itemId]) && !l.tier ? null : periodOf(menu[l.itemId]))).filter(Boolean))
  if (times.size > 1) out.push('餐點混了早餐與 10:30 後供應的品項，可能無法同一次點到。')
  // 超值全餐、分享盒、兒童餐每份可加購一份
  const sets = lines.filter((l) => DAY_TIERS.some((t) => t.id === l.tier) || ['share', 'kids'].includes(menu[l.itemId].cat)).reduce((s, l) => s + l.qty, 0)
  const addons = lines.filter((l) => menu[l.itemId].needs === 'set').reduce((s, l) => s + l.qty, 0)
  if (addons > sets) out.push('地瓜球加購價限超值全餐、分享盒或兒童餐，每份加購一份。')
  return out
}
