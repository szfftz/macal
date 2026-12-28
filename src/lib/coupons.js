import { bestDiscounts } from './pricing.js'

/** 套用一張券會從單點品項用掉什麼、省多少。回傳所有可行用法。 */
function uses(coupon, counts, menu, ctx, used) {
  const c = coupon
  // 早晚都賣的主餐，早餐那份也能用同一張券
  const buys = [c.buy, ...Object.keys(counts).filter((id) => counts[id] > 0 && menu[id].twin && menu[id].twin === c.buy)]
  const has = (need) => Object.entries(need).every(([id, n]) => (counts[id] || 0) >= n)
  const out = []
  const push = (need, saved) => { if (saved > 0 && has(need)) out.push({ coupon, need, saved }) }
  for (const buy of buys) {
    if (c.type === 'bogo') push({ [buy]: 2 }, menu[buy].price)
    if (c.type === 'price') push({ [buy]: 1 }, menu[buy].price - c.price)
    if (c.type === 'buyget') for (const y of c.get) push(y === buy ? { [y]: 2 } : { [buy]: 1, [y]: 1 }, menu[y].price)
  }
  // 一份套餐只能搭一張套餐券
  if (ctx.sets[c.type] > used.filter((u) => u.coupon.type === c.type).length) for (const y of c.get) push({ [y]: 1 }, menu[y].price)
  return out
}

/**
 * 單點品項的最省折扣（甜心卡、1+1、APP 券）。
 * 同一筆結帳：甜心卡與 1+1 擇一；APP 券限一張且不與甜心卡併用；用了 VIP 卡就不能再用其他優惠。
 * split 代表願意分開結帳，每張券仍只能用一次。

 * 分開結帳又用 VIP 卡時，VIP 那筆要有其他消費，所以留一樣（單點或一份套餐）不套優惠。
 */
export function bestWithCoupons(counts, menu, opts, coupons, ctx) {
  if (!opts.split || !counts['add-vip']) return solve(counts, menu, opts, coupons, ctx)
  // 滿額券的門檻會被 VIP 那筆分走，不一起算
  const list = coupons.filter((c) => c.type !== 'spend')
  const tries = [
    ...(ctx.patty ? [[counts, ctx]] : []), // 加肉片的漢堡本來就不套優惠
    ...Object.keys(counts).filter((id) => counts[id] > 0 && menu[id].cat !== 'addon').map((id) => [{ ...counts, [id]: counts[id] - 1 }, ctx]),
    ...Object.keys(ctx.sets).filter((t) => ctx.sets[t] > 0).map((t) => [counts, { ...ctx, sets: { ...ctx.sets, [t]: ctx.sets[t] - 1 } }]),
  ]
  return tries.map(([c, x]) => solve(c, menu, opts, list, x)).reduce((a, b) => (b.saved > a.saved ? b : a), { sweet: [], combos: [], coupons: [], saved: 0 })
}

/** 1+1 折太多會低於滿額門檻時，只留總折扣不超過 room 的幾組，折越多越好；連不折都不到門檻回 null */
function capSaved(d, room) {
  if (room < 0) return null
  if (d.saved <= room) return d
  const sums = new Map([[0, []]])
  for (const p of d.combos)
    for (const [s, list] of [...sums]) if (s + p.saved <= room && !sums.has(s + p.saved)) sums.set(s + p.saved, [...list, p])
  const saved = Math.max(...sums.keys())
  return { ...d, combos: sums.get(saved), saved }
}

function solve(counts, menu, opts, coupons, ctx) {
  const base = (c, sweetCard) => {
    if (opts.split || !sweetCard) return bestDiscounts(c, menu, { sweetCard, onePlusOne: opts.onePlusOne })
    const card = bestDiscounts(c, menu, { sweetCard: true, onePlusOne: false })
    const combo = bestDiscounts(c, menu, { sweetCard: false, onePlusOne: opts.onePlusOne })
    return combo.saved > card.saved ? combo : card
  }
  if (counts['add-vip'] && !opts.split) return { sweet: [], combos: [], coupons: [], saved: 0 }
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
      for (const u of uses(list[j], left, menu, ctx, used)) walk(j + 1, take(u.need, left), [...used, u])
  }
  walk(0, counts, [])

  // 滿額券：扣掉贈品與 1+1 折扣後的實付要達標，不與其他券或甜心卡併用
  for (const c of coupons.filter((x) => x.type === 'spend'))
    for (const y of c.get) {
      if (!counts[y]) continue
      const d = capSaved(base(take({ [y]: 1 }, counts), false), ctx.subtotal - menu[y].price - c.min)
      if (d) keep(wrap(d, [{ coupon: c, need: { [y]: 1 }, saved: menu[y].price }]))
    }
  return best
}
