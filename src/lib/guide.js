import { DAY_TIERS, MORNING_TIERS, pattyOf } from '../data/menu.js'
import { quote, tierOf, unitPrice } from './pricing.js'

const NUM = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十']
const num = (n) => NUM[n] ?? String(n)
/** 念起來順口的名稱：薯條（小）→ 小薯，可樂（中）→ 中杯可樂，麥克雞塊（6 塊）→ 6 塊麥克雞塊 */
export function spoken(name) {
  const [, base, extra] = name.match(/^(.+)（(.+)）$/) ?? []
  if (!base) return name
  if (extra === '套餐加購價') return `加購價的${base}`
  // 有得選的（冰／熱、口味）店員會再問，不念
  return extra.split('，').filter((x) => !x.includes('／')).reduceRight((n, x) => {
    if (/^[大中小]$/.test(x)) return n === '薯條' ? `${x}薯` : `${x}杯${n}`
    if (/^\d+ [塊片]$/.test(x)) return x.replace(' ', '') + n
    return /^[冰熱]$/.test(x) ? `${x}的${n}` : `${n}，${x}`
  }, base)
}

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

/** 一行餐點怎麼念 */
export function sayLine(l, menu) {
  const item = menu[l.itemId]
  if (l.choices) return `${item.name}，${l.choices.map(spoken).join('、')}`
  const t = tierOf(l.tier)
  return [
    spoken(item.name) + (t ? t.name : ''),
    t?.drink && l.drink && `飲料${spoken(menu[l.drink].name)}`,
    l.largeFries && '薯條換大薯',
    l.patty && `加一份${pattyOf(l.itemId)?.name}`,
  ].filter(Boolean).join('，')
}
const merge = (lines, menu) => {
  const n = new Map()
  for (const l of lines) { const s = sayLine(l, menu); n.set(s, { l, n: (n.get(s)?.n ?? 0) + 1 }) }
  return [...n].map(([say, v]) => ({ say, line: v.l, n: v.n }))
}

/** 每一步：do 要做的動作，say 要念的話，arts 小圖 */
export function guideSteps(b, menu, { place, takeout, app, car, index = 0, count = 1 }) {
  const n = (id) => spoken(menu[id].name)
  const kiosk = place === 'kiosk'
  const steps = []
  const push = (art, act, say, lines = []) => steps.push({ art, do: act, say: kiosk ? '' : say, lines })
  const where = takeout ? '外帶' : '內用'
  const hello = index ? '我要再點一筆，跟剛剛那筆分開結帳。' : `你好，我要${car ? '點餐' : where}${count > 1 ? `，分${num(count)}筆結帳` : ''}。`
  if (index && !kiosk) push('add-bag', `第 ${index} 筆付完款，再跟店員說`, hello)
  else if (car) push('add-vip', '開到得來速點餐區，跟店員說', hello)
  else if (kiosk) push('add-bag', index ? `第 ${index} 筆付完款，重新開始點餐，選「${where}」` : `點餐機先選「${where}」`)
  else push('add-bag', '跟店員說', hello)
  if (app) push('app-icon', `打開麥當勞 APP，${kiosk ? '用點餐機掃' : '讓店員掃'}會員 QR Code 累積點數`, '我要累積點數。')
  if (b.coupon) {
    const { coupon: c, need, set, lines } = b.coupon
    const what = c.kind === 'survey' ? '問卷禮' : 'APP 優惠券'
    const gift = Object.keys(need).find((id) => id !== c.buy && c.get?.includes(id)) ?? c.buy
    const buy = lines.find((l) => l !== set && l.itemId !== gift)?.itemId
    const spendTxt = c.type === 'spend' ? `滿 ${c.min} 元` : ''
    const deal = {
      bogo: () => `${n(gift)}買一送一`, price: () => `${n(gift)}特價 ${c.price} 元`,
      buyget: () => `買${n(buy ?? gift)}，送${n(gift)}`, spend: () => `${spendTxt}，送${n(gift)}`,
      setget: () => `買超值全餐，送${n(gift)}`, amsetget: () => `買早餐套餐，送${n(gift)}`,
    }[c.type]()
    push('app-icon', `APP 打開「回饋優惠」，選「${deal}」，按「兌換」，出示 QR Code 掃描`, `我要用${what === '問卷禮' ? what : ` ${what}`}，${deal}。${set ? `套餐我要${sayLine(set, menu)}。` : ''}`, lines)
    if (kiosk && set) push(set.itemId, `套餐選：${sayLine(set, menu)}`, '', [])
  }
  // 同樣的組合合併成一步
  const same = new Map()
  for (const p of b.sweet) { const k = p.buy + p.free; same.set(k, [...(same.get(k) ?? []), p]) }
  for (const ps of same.values()) {
    const [{ buy, free, lines }] = ps
    const k = ps.length
    if (kiosk) push('sweet-card', `APP 打開「甜心卡專區」，A 區選${n(buy)}、B 區選${n(free)}，領${num(k)}張券，按「兌換」，出示 QR Code 掃描`, '', lines)
    else push('sweet-card', '拿出甜心卡給店員看', `我要用甜心卡${k > 1 ? `${num(k)}組，每組` : '，'}買${n(buy)}，送${n(free)}。`, lines)
  }
  for (const p of b.combos) push('combo50', kiosk ? `點「1+1 星級點」$${p.price}，選${n(p.red)}和${n(p.white)}` : '點 1+1 星級點', `我要 1+1 星級點 ${p.price} 元的，${n(p.red)}配${n(p.white)}。`, p.lines)
  // 一樣餐點一步，點完一樣勾一樣
  const more = b.coupon || b.sweet.length || b.combos.length
  merge(b.rest, menu).forEach((r, i) => {
    const what = `${num(r.n)}份${r.say}`
    push(r.line.itemId, kiosk ? `點${what}` : '', `${i ? '再' : more ? '另外還要' : '我要'}${what}。`, [r.line])
  })
  if (b.vip) push('add-vip', '出示得來速 VIP 卡', `我要用 VIP 卡，加 10 元換${b.vip.choices.map(spoken).join('、')}。`, [b.vip])
  push('piggy', `確認金額是 $${b.total}，再付款`, `請問總共是 ${b.total} 元嗎？`)
  return steps
}
