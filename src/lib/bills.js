import { DAY_TIERS, MORNING_TIERS, pattyOf } from '../data/menu.js'
import { quote, tierOf, unitPrice } from './pricing.js'

const isSet = (type) => (l) => (type === 'setget' ? DAY_TIERS : MORNING_TIERS).some((t) => t.id === l.tier)

/**
 * 把這一餐拆成實際要結幾次帳。
 * 不分開就是一筆；分開時，甜心卡、每張券、VIP 卡各自一筆，其餘餐點放在主要那筆。
 */
export function splitBills(lines, menu, result, split) {
  const pool = lines.flatMap((l) => Array.from({ length: l.qty }, () => ({ ...l, qty: 1 })))
  const take = (test) => { const i = pool.findIndex(test); return i < 0 ? null : pool.splice(i, 1)[0] }
  const single = (id) => take((l) => l.itemId === id && !l.tier && !l.patty)
  const bill = (x = {}) => ({ sweet: [], combos: [], coupon: null, vip: null, rest: [], ...x })
  const sweet = result.sweet.map((p) => ({ ...p, lines: [single(p.buy), single(p.free)] }))
  const combos = result.combos.map((p) => ({ ...p, lines: [single(p.red), single(p.white)] }))
  const coupons = result.coupons.map((u) => ({
    ...u, lines: Object.entries(u.need).flatMap(([id, n]) => Array.from({ length: n }, () => single(id))),
  }))
  for (const u of coupons) {
    if (!['setget', 'amsetget'].includes(u.coupon.type)) continue
    u.set = take(isSet(u.coupon.type))
    u.lines.unshift(u.set)
  }
  const vip = take((l) => l.itemId === 'add-vip')
  let bills
  if (!split) bills = [bill({ sweet, combos, coupon: coupons[0] ?? null, vip })]
  else {
    bills = coupons.map((coupon) => bill({ coupon }))
    if (combos.length) { if (bills.length) bills[0].combos = combos; else bills.push(bill({ combos })) }
    if (sweet.length) bills.push(bill({ sweet }))
    // VIP 卡不能和其他優惠同一筆，所以和沒有優惠的餐點放一起
    if (vip) bills.unshift(bill({ vip }))
    if (!bills.length) bills.push(bill())
  }
  // 套餐加購的地瓜球跟著有套餐的那筆
  for (const b of bills) if (b.coupon?.set && b !== bills[0] && isSet('setget')(b.coupon.set)) {
    const ball = pool.filter((l) => menu[l.itemId].needs === 'set').length > pool.filter(isSet('setget')).length && take((l) => menu[l.itemId].needs === 'set')
    if (ball) b.rest.push(ball)
  }
  bills[0].rest.push(...pool)
  return bills.map((b) => {
    const all = [...b.sweet, ...b.combos, ...(b.coupon ? [b.coupon] : [])]
    const items = [...all.flatMap((x) => x.lines), ...b.rest, ...(b.vip ? [b.vip] : [])]
    const tags = [b.vip && 'VIP 卡', b.coupon && (b.coupon.coupon.kind === 'survey' ? '問卷禮' : 'APP 券'), b.combos.length && '1+1', b.sweet.length && '甜心卡'].filter(Boolean)
    return { ...b, items, tags, total: items.reduce((s, l) => s + unitPrice(l, menu), 0) - all.reduce((s, x) => s + x.saved, 0) }
  })
}

/** 一筆結帳與分開結帳各算一次。分開真的比較便宜才有 offer = { bills: 筆數, saved: 多省多少 } */
export function comparePay(lines, menu, opts, coupons) {
  const one = quote(lines, menu, { ...opts, split: false }, coupons)
  const many = quote(lines, menu, { ...opts, split: true }, coupons)
  const saved = one.total - many.total
  const bills = saved > 0 ? splitBills(lines, menu, many, true).length : 1
  return { one, many, offer: bills > 1 ? { bills, saved } : null }
}

/** 這一筆有哪些餐點（菜單上的名稱），一樣的合併 */
export function billLines(b, menu) {
  const n = new Map()
  for (const l of b.items) {
    const drink = l.drink && menu[l.drink].name
    const extra = [tierOf(l.tier)?.name, l.patty && `加${pattyOf(l.itemId)?.name}`, l.largeFries && '換大薯', drink, ...(l.choices ?? [])].filter(Boolean)
    const name = [menu[l.itemId].name, ...extra].join('．')
    n.set(name, (n.get(name) ?? 0) + 1)
  }
  return [...n].map(([name, k]) => ({ name, n: k }))
}
