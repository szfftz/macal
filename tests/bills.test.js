import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS } from '../src/data/menu.js'
import { PRESETS } from '../src/data/coupons.js'
import { quote, tiersFor } from '../src/lib/pricing.js'
import { comparePay, splitBills } from '../src/lib/bills.js'

const menu = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
const L = (itemId, qty = 1, extra = {}) => ({ itemId, qty, tier: null, drink: null, largeFries: false, choices: null, ...extra })
const plan = (lines, opts, coupons = []) => splitBills(lines, menu, quote(lines, menu, opts, coupons), opts.split)
const setFries = { id: 'x', kind: 'app', type: 'setget', get: ['fries-s'] }
const survey = { id: 'y', kind: 'survey', type: 'buyget', buy: 'mcchicken', get: ['fries-s', 'cone'] }
const set = L('bigmac', 1, { tier: 'A', drink: 'cola-m' })

test('分開結帳會拆成幾筆', () => {
  const lines = [set, L('fries-s'), L('mcchicken'), L('cone'), L('americano', 2)]
  const bills = plan(lines, { onePlusOne: true, sweetCard: true, split: true }, [setFries, survey])
  assert.equal(bills.length, 3)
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
    }
  }
  assert.ok(split > 30)
})

test('分開結帳：比較便宜才提醒', () => {
  const both = { onePlusOne: true, sweetCard: true }
  const lines = [L('mcchicken'), L('cola-s'), L('fries-l'), L('americano')]
  const { one, offer } = comparePay(lines, menu, both, [])
  assert.equal(one.total, 147); assert.deepEqual(offer, { bills: 2, saved: 31 })
  assert.equal(comparePay(lines, menu, { onePlusOne: true }, []).offer, null)
  assert.equal(comparePay([], menu, both, []).offer, null)
})

test('VIP 卡＋加肉片時，滿額券那筆不能靠 VIP 那筆湊門檻', () => {
  const lines = [L('add-vip', 1, { choices: ['薯餅'] }), L('bigmac', 1, { patty: true }), L('fries-m'), L('fries-l')]
  const spend = { id: 'sp', kind: 'app', type: 'spend', min: 150, get: ['fries-m'] }
  const { one, many, offer } = comparePay(lines, menu, { onePlusOne: true, sweetCard: true }, [spend])
  assert.equal(many.total, one.total); assert.equal(offer, null)
  // 加肉片的漢堡可以當 VIP 那筆的其他消費，其餘照樣湊 1+1
  const combo = [lines[0], lines[1], L('mcchicken'), L('cola-s')]
  assert.equal(comparePay(combo, menu, { onePlusOne: true }, []).many.combos.length, 1)
})
