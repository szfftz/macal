import { bestDiscounts } from './pricing.js'

/** 套用一張券會從單點品項用掉什麼、省多少。回傳所有可行用法。 */
function uses(c, counts, menu, ctx) {
  const has = (need) => Object.entries(need).every(([id, n]) => (counts[id] || 0) >= n)
  const out = []
  const push = (need, saved) => { if (saved > 0 && has(need)) out.push({ coupon: c, need, saved }) }
  if (c.type === 'bogo') push({ [c.buy]: 2 }, menu[c.buy].price)
  if (c.type === 'price') push({ [c.buy]: 1 }, menu[c.buy].price - c.price)
  if (c.type === 'buyget') for (const y of c.get) push(y === c.buy ? { [y]: 2 } : { [c.buy]: 1, [y]: 1 }, menu[y].price)
  if (c.type === 'setget' && ctx.hasDaySet) for (const y of c.get) push({ [y]: 1 }, menu[y].price)
  return out
}

/**
 * 單點品項的最省折扣（甜心卡、1+1、APP 券）。
 * 同一筆結帳：APP 券限一張，且不與甜心卡併用；split 代表願意分開結帳，每張券仍只能用一次。
 */
export function bestWithCoupons(counts, menu, opts, coupons, ctx) {
  const base = (c, sweetCard) => bestDiscounts(c, menu, { sweetCard, onePlusOne: opts.onePlusOne })
  const wrap = (d, used) => ({ ...d, coupons: used, saved: d.saved + used.reduce((s, u) => s + u.saved, 0) })
  let best = wrap(base(counts, opts.sweetCard), [])
  const keep = (x) => { if (x.saved > best.saved) best = x }
  const take = (need, from) => {
    const left = { ...from }
    for (const [id, n] of Object.entries(need)) left[id] -= n
    return left
  }
  const list = coupons.filter((c) => c.type !== 'spend')
  const walk = (i, left, used) => {
    if (used.length) keep(wrap(base(left, opts.split && opts.sweetCard), used))
    if (used.length && !opts.split) return
    for (let j = i; j < list.length; j++)
      for (const u of uses(list[j], left, menu, ctx)) walk(j + 1, take(u.need, left), [...used, u])
  }
  walk(0, counts, [])

  // 滿額券：扣掉贈品與 1+1 折扣後的實付要達標，不與其他券或甜心卡併用
  for (const c of coupons.filter((x) => x.type === 'spend'))
    for (const y of c.get) {
      if (!counts[y]) continue
      const d = base(take({ [y]: 1 }, counts), false)
      if (ctx.subtotal - menu[y].price - d.saved >= c.min) keep(wrap(d, [{ coupon: c, need: { [y]: 1 }, saved: menu[y].price }]))
    }
  return best
}
