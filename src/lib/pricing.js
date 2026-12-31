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
/** 這一天、這個時段真的能用的優惠：甜心卡看期限，1+1 只有 10:30 後 */
export const usableOpts = (opts, today, period) => ({ ...opts, sweetCard: opts.sweetCard && sweetCardValid(today), onePlusOne: opts.onePlusOne && period === 'day' })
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

/**
 * 單點品項在甜心卡與 1+1 之間的最省分配。每件商品只能用在一個優惠，甜心卡不限組數。
 * 逐件決定用途，只記「付費減免費」與「紅區減白區」的差，最後兩個差都要回到 0。
 */
export function bestDiscounts(counts, menu, { sweetCard, onePlusOne }) {
  const units = []
  for (const [id, n] of Object.entries(counts)) {
    const roles = []
    if (sweetCard && SWEET_CARD.a.includes(id)) roles.push({ as: 'buy', dx: 1, dy: 0, gain: 0 })
    if (sweetCard && SWEET_CARD.b.includes(id)) roles.push({ as: 'free', dx: -1, dy: 0, gain: menu[id].price })
    if (onePlusOne) {
      for (const t of ONE_PLUS_ONE.tiers) if (t.reds.includes(id)) roles.push({ as: 'red', dx: 0, dy: 1, gain: menu[id].price - t.price, price: t.price })
      if (ONE_PLUS_ONE.whites.includes(id)) roles.push({ as: 'white', dx: 0, dy: -1, gain: menu[id].price })
    }
    if (roles.length) for (let i = 0; i < n; i++) units.push({ id, roles })
  }
  const N = units.length
  const mid = N + 1
  const width = 2 * N + 3
  const at = (x, y) => (x + mid) * width + y + mid
  let states = new Map([[at(0, 0), { x: 0, y: 0, saved: 0, prev: null }]])
  units.forEach((u, i) => {
    const rest = N - i - 1
    const next = new Map()
    const put = (s, role) => {
      const x = s.x + (role?.dx ?? 0)
      const y = s.y + (role?.dy ?? 0)
      if (Math.abs(x) + Math.abs(y) > rest) return // 剩下的湊不回 0
      const saved = s.saved + (role?.gain ?? 0)
      const k = at(x, y)
      if (!next.has(k) || saved > next.get(k).saved) next.set(k, { x, y, saved, prev: role ? { id: u.id, role, prev: s.prev } : s.prev })
    }
    for (const s of states.values()) { put(s, null); for (const r of u.roles) put(s, r) }
    states = next
  })
  const end = states.get(at(0, 0))
  const got = { buy: [], free: [], red: [], white: [] }
  for (let p = end.prev; p; p = p.prev) got[p.role.as].unshift(p)
  return {
    sweet: got.free.map((f, i) => ({ buy: got.buy[i].id, free: f.id, saved: f.role.gain })),
    combos: got.red.map((r, i) => ({ red: r.id, white: got.white[i].id, price: r.role.price, saved: r.role.gain + got.white[i].role.gain })),
    saved: end.saved,
  }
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
    // 不用其他優惠就折得到，代表是被別的優惠擋住
    const alone = { ...opts, sweetCard: false, onePlusOne: false }
    const noVip = (list) => list.filter((l) => l.itemId !== 'add-vip')
    if ([lines, ...gifts.map(plus)].some((l) => usedIn(quote(noVip(l), menu, alone, [c]), c)))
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
  if (lines.some((l) => l.itemId === 'add-vip') && lines.every((l) => menu[l.itemId].cat === 'addon')) out.push('VIP 卡加 10 元要搭配其他餐點。')
  return out
}
