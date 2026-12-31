import { bestDiscounts } from './pricing.js'

/** 套用一張券會從單點品項用掉什麼、省多少。回傳所有可行用法。 */
function uses(coupon, counts, menu, ctx) {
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
  if (ctx.sets[c.type] > 0) for (const y of c.get) push({ [y]: 1 }, menu[y].price)
  return out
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

/**
 * 單點品項的最省折扣（甜心卡、1+1、APP 券），整餐一筆結帳。
 * 甜心卡與 1+1 擇一；APP 券限一張且不與甜心卡併用；用了 VIP 卡就不能再用其他優惠。
 */
export function bestWithCoupons(counts, menu, opts, coupons, ctx) {
  if (counts['add-vip']) return { sweet: [], combos: [], coupons: [], saved: 0 }
  const combo = (c) => bestDiscounts(c, menu, { sweetCard: false, onePlusOne: opts.onePlusOne })
  const wrap = (d, used) => ({ ...d, coupons: used, saved: d.saved + used.reduce((s, u) => s + u.saved, 0) })
  let best = wrap(combo(counts), [])
  const keep = (x) => { if (x.saved > best.saved) best = x }
  if (opts.sweetCard) {
    const card = wrap(bestDiscounts(counts, menu, { sweetCard: true, onePlusOne: false }), [])
    if (card.saved >= best.saved) best = card
  }
  const take = (need) => {
    const left = { ...counts }
    for (const [id, n] of Object.entries(need)) left[id] -= n
    return left
  }
  for (const c of coupons.filter((x) => x.type !== 'spend'))
    for (const u of uses(c, counts, menu, ctx)) keep(wrap(combo(take(u.need)), [u]))

  // 滿額券：扣掉贈品與 1+1 折扣後的實付要達標，不與其他券或甜心卡併用
  for (const c of coupons.filter((x) => x.type === 'spend'))
    for (const y of c.get) {
      if (!counts[y]) continue
      const d = capSaved(combo(take({ [y]: 1 })), ctx.subtotal - menu[y].price - c.min)
      if (d) keep(wrap(d, [{ coupon: c, need: { [y]: 1 }, saved: menu[y].price }]))
    }
  return best
}
