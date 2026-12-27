import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS } from '../src/data/menu.js'
import { PRESETS } from '../src/data/coupons.js'
import { quote, tiersFor } from '../src/lib/pricing.js'
import { comparePay, guideSteps, spoken, splitBills } from '../src/lib/guide.js'

const menu = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
const L = (itemId, qty = 1, extra = {}) => ({ itemId, qty, tier: null, drink: null, largeFries: false, choices: null, ...extra })
const plan = (lines, opts, coupons = []) => splitBills(lines, menu, quote(lines, menu, opts, coupons), opts.split)
const setFries = { id: 'x', kind: 'app', type: 'setget', get: ['fries-s'] }
const survey = { id: 'y', kind: 'survey', type: 'buyget', buy: 'mcchicken', get: ['fries-s', 'cone'] }
const set = L('bigmac', 1, { tier: 'A', drink: 'cola-m' })

test('念法', () => {
  assert.deepEqual(['薯條（小）', '可樂（中）', '麥克雞塊（6 塊）', '大麥克', '經典美式（冰／熱）', '金選美式（大，冰）', '經典那堤（中，冰／熱）'].map(spoken),
    ['小薯', '中杯可樂', '6塊麥克雞塊', '大麥克', '經典美式', '大杯冰的金選美式', '中杯經典那堤'])
})

test('照著點餐：券、套餐與要念的話', () => {
  const [b, ...more] = plan([set, L('fries-s')], { onePlusOne: true }, [setFries])
  assert.equal(more.length, 0); assert.equal(b.total, 148)
  const says = guideSteps(b, menu, { place: 'counter', takeout: true, app: true }).map((s) => s.say)
  assert.ok(says[0].includes('外帶'))
  assert.ok(says.some((s) => s.includes('買超值全餐，送小薯') && s.includes('大麥克經典配餐，飲料中杯可樂')))
  assert.ok(says.at(-1).includes('148'))
  for (const s of guideSteps(b, menu, { place: 'kiosk', app: true })) assert.equal(s.say, '')
})

test('分開結帳會拆成幾筆', () => {
  const lines = [set, L('fries-s'), L('mcchicken'), L('cone'), L('americano', 2)]
  const bills = plan(lines, { onePlusOne: true, sweetCard: true, split: true }, [setFries, survey])
  assert.equal(bills.length, 3)
  const say = (index) => guideSteps(bills[index], menu, { place: 'counter', index, count: 3 })[0]
  assert.ok(say(0).say.includes('分三筆結帳')); assert.ok(say(1).do.includes('第 1 筆付完款'))
  for (const b of bills) assert.ok(!(b.sweet.length && (b.combos.length || b.coupon)))
})

test('隨機：餐點不漏不重複，每筆金額正確且加起來等於應付', () => {
  let seed = 11
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
  const items = ITEMS.filter((i) => !i.choose && i.id !== 'add-ball')
  const pool = ['mcchicken', 'fries-s', 'cone', 'cola-s', 'cola-m', 'americano', 'nug4', 'bigmac', 'sweet-ball', 'hash', 'm-sausage']
  let split = 0
  for (let k = 0; k < 400; k++) {
    const lines = []
    for (let i = 0; i < 2 + rnd(6); i++) {
      const it = rnd(3) ? menu[pool[rnd(pool.length)]] : items[rnd(items.length)]
      const tiers = tiersFor(it)
      const t = tiers.length && rnd(2) ? tiers[rnd(tiers.length)] : null
      lines.push(L(it.id, 1 + rnd(2), t ? { tier: t.id, drink: t.drink ? 'cola-m' : null } : {}))
    }
    if (!rnd(4)) lines.push(L('add-vip', 1, { choices: ['薯餅'] }))
    const opts = { onePlusOne: !!rnd(2), sweetCard: !!rnd(2), split: !!rnd(2) }
    const coupons = PRESETS.filter(() => rnd(2))
    const total = quote(lines, menu, opts, coupons).total
    const bills = plan(lines, opts, coupons)
    // 分開比較便宜就一定會提醒，省的金額也要對
    const { one, many, offer } = comparePay(lines, menu, opts, coupons)
    assert.ok(many.total <= one.total)
    assert.equal(offer?.saved ?? 0, one.total - many.total)
    split += bills.length > 1
    assert.equal(bills.reduce((s, b) => s + b.total, 0), total)
    assert.deepEqual(bills.flatMap((b) => b.items.map((l) => l.itemId + l.tier)).sort(), lines.flatMap((l) => Array(l.qty).fill(l.itemId + l.tier)).sort())
    for (const b of bills) {
      // 每一筆單獨拿去結帳，照規則真的能算到這個價格
      const alone = quote(b.items, menu, { ...opts, split: false }, b.coupon ? [b.coupon.coupon] : []).total
      assert.ok(alone <= b.total, `${alone} > ${b.total}`)
      assert.ok(guideSteps(b, menu, { place: 'counter' }).every((s) => !/undefined|null/.test(s.do + s.say)))
    }
  }
  assert.ok(split > 30)
})

test('照著點餐：其他餐點一樣一步，數量合併', () => {
  const [b] = plan([set, L('apple-pie', 2), L('oreo')], {})
  const rest = (place) => guideSteps(b, menu, { place }).slice(1, -1)
  assert.deepEqual(rest('counter').map((s) => s.say), ['我要一份大麥克經典配餐，飲料中杯可樂。', '再兩份蘋果派。', '再一份OREO 冰炫風。'])
  assert.deepEqual(rest('kiosk').map((s) => s.do), ['點一份大麥克經典配餐，飲料中杯可樂', '點兩份蘋果派', '點一份OREO 冰炫風'])
})

test('分開結帳：比較便宜才提醒', () => {
  const both = { onePlusOne: true, sweetCard: true }
  const lines = [L('mcchicken'), L('cola-s'), L('fries-l'), L('americano')]
  const { one, offer } = comparePay(lines, menu, both, [])
  assert.equal(one.total, 147); assert.deepEqual(offer, { bills: 2, saved: 31 })
  assert.equal(comparePay(lines, menu, { onePlusOne: true }, []).offer, null)
  assert.equal(comparePay([], menu, both, []).offer, null)
})
