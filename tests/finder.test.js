import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS } from '../src/data/menu.js'
import { couponHints, quote } from '../src/lib/pricing.js'
import { WILDCARDS, canSplit, findBest, planToLines, wantsNow } from '../src/lib/finder.js'

const menu = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
const base = { onePlusOne: true, sweetCard: false, vip: false, split: false, bigger: true }
const find = (wants, o = {}, coupons = [], x = {}) => findBest(wants, menu, { ...base, ...o }, coupons, { period: 'day', ...x })
const C = {
  bogo: { type: 'bogo', buy: 'fries-l' }, survey: { type: 'buyget', buy: 'fish', get: ['fries-s', 'cone', 'hash'] },
  setget: { type: 'setget', get: ['soup-s', 'fries-m'] }, setdrink: { type: 'setget', get: ['cola-m', 'zero-m', 'sprite-m'] }, spend: { type: 'spend', min: 250, get: ['fries-m'] }, price: { type: 'price', buy: 'nug10', price: 79 },
}
const cartTotal = (plan, o, coupons) => quote(planToLines(plan).map((l, key) => ({ ...l, key })), menu, { ...base, ...o }, coupons).total

test('大麥克＋中薯＋可樂 → 經典配餐', () => {
  const r = find({ bigmac: 1, 'fries-m': 1, 'cola-m': 1 })
  assert.equal(r.cost, 148); assert.equal(r.singles, 166)
})
test('麥香雞＋小可樂 → 1+1', () => assert.equal(find({ mcchicken: 1, 'cola-s': 1 }).cost, 50))
test('甜心卡：買便宜的 A 送想喝的', () => {
  const r = find({ americano: 1 }, { sweetCard: true })
  assert.equal(r.cost, 38); assert.equal(r.surplus.length, 1)
})
test('問卷禮與 APP 券', () => {
  assert.equal(find({ fish: 1, cone: 1 }, {}, [C.survey]).cost, 52)
  assert.equal(find({ 'fries-l': 2 }, {}, [C.bogo]).cost, 66)
  assert.equal(find({ 'fries-l': 4 }, {}, [C.bogo]).cost, 198)
  assert.equal(find({ nug10: 1 }, {}, [C.price]).cost, 79)
  assert.equal(find({ bigmac: 1, 'fries-l': 1, 'cola-m': 1, 'soup-s': 1 }, {}, [C.setget]).cost, 164)
})
test('同一筆只用一張券，分開結帳才能都用', () => {
  const w = { fish: 1, cone: 1, 'fries-l': 2 }
  assert.equal(find(w, {}, [C.survey, C.bogo]).cost, 52 + 18 + 66)
  assert.equal(find(w, { split: true }, [C.survey, C.bogo]).cost, 52 + 66)
})
test('問卷禮：麥香雞早晚都能用', () => {
  const cs = [{ type: 'buyget', buy: 'mcchicken', get: ['fries-s', 'cone', 'hash'] }]
  const am = find({ 'm-chicken': 1, hash: 1 }, {}, cs, { period: 'morning' })
  assert.equal(am.cost, 48)
  assert.equal(cartTotal(am, {}, cs), 48)
  const day = find({ mcchicken: 1, 'fries-s': 1 }, {}, cs)
  assert.equal(day.cost, 48)
  assert.equal(cartTotal(day, {}, cs), 48)
})
test('早餐套餐券', () => {
  const am = [{ type: 'amsetget', get: ['hash'] }]
  const w = { 'm-sausage-egg': 1, nug4: 1, 'cola-m': 1, hash: 1 }
  const r = find(w, {}, am, { period: 'morning' })
  assert.equal(r.cost, 125)
  assert.equal(cartTotal(r, {}, am), 125)
  assert.equal(find({ bigmac: 1, 'fries-m': 1, 'cola-m': 1 }, {}, am).cost, 148)
})
test('一份套餐只能搭一張套餐券，兩份才能用兩張', () => {
  const cs = [{ type: 'setget', get: ['fries-s'] }, { type: 'setget', get: ['cola-m'] }]
  const line = (itemId, qty, x = {}) => ({ itemId, qty, tier: null, ...x })
  const cart = (n) => [line('bigmac', n, { tier: 'A', drink: 'cola-m' }), line('fries-s', 1), line('cola-m', 1)]
  const o = { split: true, onePlusOne: false }
  assert.equal(quote(cart(1), menu, o, cs).total, 148 + 38)
  assert.equal(quote(cart(2), menu, o, cs).total, 148 * 2)
})
test('選了券會說明狀態', () => {
  const fries = { id: 'a', type: 'setget', get: ['fries-s'] }
  const drink = { id: 'b', type: 'setget', get: ['cola-m'] }
  const ball = { id: 'c', type: 'price', buy: 'sweet-ball', price: 50 }
  const survey = { id: 'd', type: 'buyget', buy: 'mcchicken', get: ['fries-s', 'hash'] }
  const set = { key: 1, itemId: 'bigmac', qty: 1, tier: 'A', drink: 'cola-m' }
  const one = (itemId) => ({ key: itemId, itemId, qty: 1, tier: null })
  const hint = (lines, cs, o = {}) => couponHints(lines, menu, { ...base, ...o }, cs)
  assert.deepEqual(hint([], [fries]), [{ id: 'a', state: 'need', need: '超值全餐' }])
  assert.deepEqual(hint([set], [fries]), [{ id: 'a', state: 'add', items: ['fries-s'] }])
  assert.deepEqual(hint([set, one('fries-s')], [fries, drink]), [{ id: 'a', state: 'used', saved: 40 }, { id: 'b', state: 'limit' }])
  assert.deepEqual(hint([], [ball]), [{ id: 'c', state: 'need', need: '五七地瓜球' }])
  assert.deepEqual(hint([one('sweet-ball')], [ball]), [{ id: 'c', state: 'used', saved: 9 }])
  assert.deepEqual(hint([one('mcchicken')], [survey]), [{ id: 'd', state: 'add', items: ['fries-s'] }])
  assert.deepEqual(hint([one('m-chicken')], [survey]), [{ id: 'd', state: 'add', items: ['hash'] }])
})
test('滿額券要達標', () => {
  assert.equal(find({ 'dbl-qp': 2, 'fries-m': 1 }, {}, [C.spend]).cost, 264)
  assert.equal(find({ bigmac: 1, 'fries-m': 1 }, {}, [C.spend]).cost, 128)
})
test('滿額券：折太多會不到門檻時，少折一點換贈品', () => {
  const cs = [{ id: 's', type: 'spend', min: 150, get: ['fries-m'] }]
  const one = (itemId) => ({ key: itemId, itemId, qty: 1, tier: null })
  // 不湊 1+1（原本會省 32），付 167 拿到中薯
  assert.equal(quote(['fries-m', 'fries-l', 'fried1', 'cola-s'].map(one), menu, base, cs).total, 167)
  // 不配套餐，大麥克＋可樂＋中薯單點 166，再送一份中薯
  assert.equal(find({ bigmac: 1, 'fries-m': 2, 'cola-m': 1 }, {}, cs).cost, 166)
  assert.equal(quote(['fries-m', 'bigmac'].map(one), menu, base, cs).total, 128)
})
test('VIP 卡要有其他消費', () => {
  assert.equal(find({ cone: 1 }, { vip: true }).cost, 18)
  assert.equal(find({ bigmac: 1, 'fries-s': 1 }, { vip: true }).cost, 88)
})
test('分開結帳時 VIP 那筆要有沒套優惠的餐點', () => {
  const w = { mcchicken: 1, 'cola-s': 1, 'fries-s': 1 }
  const r = find(w, { vip: true, split: true })
  assert.equal(r.cost, 90); assert.equal(cartTotal(r, { vip: true, split: true }, []), 90)
  assert.equal(find({ ...w, 'apple-pie': 1 }, { vip: true, split: true }).cost, 100)
})
test('套餐券和地瓜球加購可以一起用', () => {
  const r = find({ bigmac: 1, 'fries-m': 1, 'cola-m': 1, 'fries-s': 1, 'sweet-ball': 1 }, {}, [{ type: 'setget', get: ['fries-s'] }])
  assert.equal(r.cost, 198); assert.equal(cartTotal(r, {}, [{ type: 'setget', get: ['fries-s'] }]), 198)
})
test('早餐時段：雞塊能用甜心卡，也能大份抵小份', () => {
  const am = { period: 'morning' }
  assert.equal(find({ 'm-nug6': 1, hash: 1 }, { sweetCard: true }, [], am).cost, 68)
  assert.equal(find({ nug4: 1, hash: 1, 'cola-m': 1 }, {}, [], am).cost, 113)
})
test('都可以與早餐', () => {
  assert.equal(find({ '*burger': 1, '*drink': 1 }).cost, 50)
  assert.equal(find({ 'm-sausage-egg': 1, hash: 1, 'cola-m': 1 }, {}, [], { period: 'morning' }).cost, 105)
})
test('空願望', () => assert.equal(find({}), null))

test('隨機：精簡候選與完整候選同價，放進購物車不會更貴', () => {
  const ids = ['bigmac', 'mcchicken', 'nug4', 'nug6', 'fish', 'fries-s', 'fries-m', 'fries-l', 'cola-s', 'cola-m', 'americano', 'cone', 'oreo', 'soup-s', 'sweet-ball', '*burger', '*drink', '*fries', '*sweet']
  let seed = 11
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
  for (let k = 0; k < 40; k++) {
    const wants = {}
    for (let i = 0; i < 2 + rnd(3); i++) { const id = ids[rnd(ids.length)]; wants[id] = (wants[id] || 0) + 1 }
    const o = { sweetCard: !!rnd(2), split: !!rnd(2), vip: !!rnd(2), bigger: !!rnd(2) }
    const cs = Object.values(C).filter(() => rnd(2))
    const plan = find(wants, o, cs)
    const label = JSON.stringify([wants, o, cs])
    assert.equal(plan.cost, find(wants, o, cs, { full: true }).cost, label)
    assert.ok(cartTotal(plan, o, cs) <= plan.cost, `cart ${cartTotal(plan, o, cs)} > ${plan.cost} ${label}`)
  }
})
test('12 樣東西也要夠快', () => {
  const t = performance.now()
  find({ bigmac: 1, 'qp': 1, mcchicken: 2, nug6: 1, 'fries-m': 1, 'fries-l': 1, 'cola-m': 1, latte: 1, americano: 1, cone: 1, oreo: 1, '*drink': 1 }, { sweetCard: true, split: true }, Object.values(C))
  const ms = performance.now() - t
  console.log('12 樣耗時 ms', Math.round(ms)); assert.ok(ms < 5000)
})
test('選很多樣：不漏餐點、價格接近最省、不會太久', () => {
  const ids = ['bigmac', 'mcchicken', 'fries-m', 'cola-m', 'nug6', 'cone', 'fries-s', 'americano', 'oreo', 'spicy-thigh', 'fries-l', 'cola-s', 'nug4', 'apple-pie', 'sprite-m', 'fish', 'latte', 'qp', 'tea-hot', '*burger', '*drink', '*fries']
  let seed = 77
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
  const pick = (n) => { const w = {}; for (let i = 0; i < n; i++) { const id = ids[rnd(ids.length)]; w[id] = (w[id] || 0) + 1 } return w }
  const check = (wants, o, cs, plan) => {
    // 每一樣（含「都可以」）都要拿到，券不能重複用
    const gives = plan.steps.flatMap((b) => b.gives)
    const need = Object.entries(wants).flatMap(([id, n]) => Array(n).fill(id)).sort((a, b) => (a[0] === '*') - (b[0] === '*'))
    for (const id of need) {
      const w = WILDCARDS.find((x) => x.id === id)
      const i = gives.findIndex((g) => (w ? w.match(menu[g]) : g === id))
      assert.ok(i >= 0, `${id} 沒拿到 ${JSON.stringify(wants)}`)
      gives.splice(i, 1)
    }
    const used = plan.steps.filter((b) => b.kind === 'coupon').map((b) => b.coupon)
    assert.equal(new Set(used).size, used.length); if (!o.split) assert.ok(used.length < 2)
    assert.ok(cartTotal(plan, o, cs) <= plan.cost)
  }
  for (let k = 0; k < 12; k++) {
    const o = { sweetCard: !!rnd(2), split: !!rnd(2), bigger: false }
    const cs = Object.values(C).filter(() => rnd(2))
    const wants = pick(10)
    const best = find(wants, o, cs)
    const near = find(wants, o, cs, { exactStates: 1 })
    check(wants, o, cs, near)
    assert.ok(near.cost >= best.cost && near.cost <= best.cost * 1.03, `${near.cost} vs ${best.cost}`)
  }
  const wants = Object.fromEntries(ids.map((id) => [id, 2])) // 44 樣
  const o = { sweetCard: true, split: true, bigger: false }
  const t = performance.now()
  const plan = find(wants, o, Object.values(C))
  assert.ok(plan.approx && performance.now() - t < 9000)
  check(wants, o, Object.values(C), plan)
})
test('甜心卡不限組數', () => assert.equal(find({ americano: 10 }, { sweetCard: true, bigger: false }).cost, 250))

test('換時段：早晚都賣的照算，另一個時段才有的先不算', () => {
  const wants = { nug6: 1, 'fries-m': 1, 'cola-m': 1, '*burger': 1, '*drink': 1 }
  assert.deepEqual(wantsNow(wants, menu, 'day'), wants)
  const now = wantsNow(wants, menu, 'morning')
  assert.deepEqual(now, { 'm-nug6': 1, 'cola-m': 1, '*drink': 1 })
  assert.ok(findBest(now, menu, base, [], { period: 'morning' }))
  assert.deepEqual(wantsNow({ 'm-nug6': 1, nug6: 2, hash: 1 }, menu, 'day'), { nug6: 3 })
})
test('每一樣單獨選都算得出來', () => {
  for (const period of ['day', 'morning'])
    for (const id of [...ITEMS.filter((i) => !i.choose && !['addon', 'share'].includes(i.cat)).map((i) => i.id), ...WILDCARDS.map((w) => w.id)]) {
      const now = wantsNow({ [id]: 1 }, menu, period)
      if (Object.keys(now).length) assert.ok(findBest(now, menu, base, [], { period }), `${period} ${id}`)
    }
})

test('只有一種優惠時，分開結帳不會更便宜', () => {
  const w = { mcchicken: 2, 'fries-m': 1, 'cola-m': 1, cone: 1, americano: 1 }
  for (const [o, cs] of [[{ onePlusOne: true }, []], [{ sweetCard: true }, []], [{ vip: true }, []], [{}, [C.setdrink]], [{}, []]]) {
    const opts = { onePlusOne: false, ...o }
    assert.equal(canSplit(opts, cs), false)
    assert.equal(find(w, { ...opts, split: true }, cs).cost, find(w, opts, cs).cost)
  }
  assert.ok(canSplit({ onePlusOne: true, sweetCard: true }, []))
})
