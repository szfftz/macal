import test from 'node:test'
import assert from 'node:assert/strict'
import { CHOICES, artOfName, ITEMS, SWEET_CARD, ONE_PLUS_ONE, SET_DRINKS, MORNING_DRINKS, CATEGORIES } from '../src/data/menu.js'
import { unitPrice, quote, bestDiscounts, suggestSet, warnings, isAvailable, sweetCardValid, couponUsable, usableOpts } from '../src/lib/pricing.js'
import { hasArt, artFor } from '../src/lib/art.js'
import { WILDCARDS } from '../src/lib/finder.js'

const menu = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
const L = (itemId, qty = 1, extra = {}) => ({ key: itemId + JSON.stringify(extra), itemId, qty, ...extra })
const both = { sweetCard: true, onePlusOne: true }

test('菜單資料：id 不重複，所有參照都存在', () => {
  assert.equal(Object.keys(menu).length, ITEMS.length)
  const refs = [...SWEET_CARD.a, ...SWEET_CARD.b, ...ONE_PLUS_ONE.whites, ...ONE_PLUS_ONE.tiers.flatMap((t) => t.reds), ...SET_DRINKS, ...MORNING_DRINKS]
  for (const id of refs) assert.ok(menu[id], id)
  for (const i of ITEMS) assert.ok(CATEGORIES.some((c) => c.id === i.cat), i.cat)
})

test('套餐價', () => {
  assert.deepEqual(['A', 'B', 'C', 'D', 'E'].map((tier) => unitPrice(L('bigmac', 1, { tier, drink: 'cola-m' }), menu)), [148, 153, 167, 182, 182])
  assert.deepEqual(['MD', 'MC', 'MB', 'MA'].map((tier) => unitPrice(L('m-sausage-egg', 1, { tier, drink: tier === 'MC' ? null : 'cola-m' }), menu)), [85, 95, 105, 125])
})

test('套餐換美式是固定加價，早餐配餐規則相同', () => {
  const price = (item, tier, drink) => unitPrice(L(item, 1, { tier, drink }), menu)
  assert.deepEqual(['americano', 'americano-g', 'americano-gl', 'green-m', 'tea-hot'].map((d) => price('bigmac', 'A', d)), [158, 168, 178, 153, 148])
  assert.deepEqual(['americano', 'americano-g', 'green-m', 'lemon-m'].map((d) => price('m-sausage-egg', 'MB', d)), [115, 125, 110, 108])
})

test('用不到的時段不能選券', () => {
  const am = { type: 'amsetget', get: ['hash'] }, set = { type: 'setget', get: ['fries-s'] }
  const ball = { type: 'price', buy: 'sweet-ball', price: 50 }, survey = { type: 'buyget', buy: 'mcchicken', get: ['cone'] }
  const ok = (p) => [am, set, ball, survey].map((c) => couponUsable(c, menu, p))
  assert.deepEqual(ok('day'), [false, true, true, true])
  assert.deepEqual(ok('morning'), [true, false, false, true])
})

test('加肉片', () => {
  assert.equal(unitPrice(L('bigmac', 1, { patty: true }), menu), 98)
  assert.equal(unitPrice(L('bigmac', 1, { patty: true, tier: 'A', drink: 'cola-m' }), menu), 168)
  assert.equal(unitPrice(L('qp', 1, { patty: true }), menu), 147)
  assert.equal(unitPrice(L('hamburger', 1, { patty: true }), menu), 36)
  assert.equal(quote([L('mcdouble', 1, { patty: true }), L('cola-s')], menu, both).total, 113)
  const cart = [L('bigmac', 1, { patty: true }), L('fries-m'), L('cola-m')]
  const s = suggestSet(cart, menu, both, SET_DRINKS)
  assert.equal(s.saved, 18); assert.equal(s.set.patty, true)
})

test('早餐和正餐的套餐都能補差額換其他飲料', () => {
  const diff = (id, tier, drink) => unitPrice(L(id, 1, { tier, drink }), menu) - unitPrice(L(id, 1, { tier, drink: 'cola-m' }), menu)
  for (const [id, tier] of [['m-sausage', 'MB'], ['bigmac', 'A']])
    assert.deepEqual(['black-m', 'soup-s', 'milktea-hot', 'water', 'soup-l', 'capp-hot', 'honey-milk', 'oj', 'latte', 'americano', 'americano-g', 'americano-gl'].map((d) => diff(id, tier, d)), [5, 10, 12, 12, 20, 23, 30, 30, 39, 10, 20, 30])
  for (const d of ['soup-s', 'water', 'latte', 'oj']) assert.ok(MORNING_DRINKS.includes(d) && SET_DRINKS.includes(d), d)
})

test('兒童餐飲料加價', () => {
  const kid = (id, drink) => unitPrice(L(id, 1, { choices: ['漢堡', '薯條（小）', drink] }), menu)
  assert.deepEqual(['鮮乳', '可樂（小）', '雪碧（小）', '檸檬風味冰紅茶（小）', '無糖冰綠茶（小）', '柳丁汁'].map((d) => kid('happy', d)), [99, 99, 99, 99, 101, 134])
  assert.equal(kid('happy-nobook', '鮮乳'), 89)
  const kids = (drink) => unitPrice(L('happy', 1, { choices: ['漢堡', '水果袋', drink] }), menu)
  assert.deepEqual(['鮮乳', '無糖冰綠茶（小）', '柳丁汁'].map(kids), [99, 101, 134])
})

test('套餐升級補差價，便宜的不退', () => {
  assert.equal(unitPrice(L('bigmac', 1, { tier: 'A', drink: 'latte' }), menu), 148 + 39)
  assert.equal(unitPrice(L('bigmac', 1, { tier: 'A', drink: 'cola-m', largeFries: true }), menu), 164)
})

test('甜心卡：送 B 區、同一件不能又買又送、不限組數', () => {
  assert.equal(quote([L('fries-l'), L('americano')], menu, { sweetCard: true }).total, 66)
  assert.equal(quote([L('americano')], menu, { sweetCard: true }).total, 50)
  assert.equal(quote([L('americano', 2)], menu, { sweetCard: true }).total, 50)
  assert.equal(quote([L('americano', 10)], menu, { sweetCard: true }).total, 250)
})

test('套餐內的品項不參與甜心卡', () => {
  assert.equal(quote([L('nug6', 1, { tier: 'A', drink: 'cola-m' }), L('cone')], menu, both).saved, 0)
})

test('1+1 自動配對', () => {
  assert.equal(quote([L('mcchicken'), L('cola-s')], menu, both).total, 50)
  assert.equal(quote([L('fish'), L('cola-s')], menu, both).total, 69)
  assert.equal(quote([L('mcdouble'), L('tea-hot')], menu, both).total, 69)
  assert.equal(quote([L('mcchicken'), L('cola-s')], menu, {}).total, 81)
})

test('最佳解與暴力搜尋一致', () => {
  const ids = ['nug4', 'nug6', 'oreo', 'americano', 'fries-s', 'tea-hot', 'cola-s', 'mcdouble', 'mcchicken', 'fries-l', 'cone', 'cola-m']
  const brute = (units) => {
    if (units.length < 2) return 0
    const [x, ...rest] = units
    let best = brute(rest)
    rest.forEach((y, i) => {
      const others = rest.filter((_, j) => j !== i)
      for (const [p, q] of [[x, y], [y, x]]) {
        if (SWEET_CARD.a.includes(p) && SWEET_CARD.b.includes(q)) best = Math.max(best, menu[q].price + brute(others))
        for (const t of ONE_PLUS_ONE.tiers)
          if (t.reds.includes(p) && ONE_PLUS_ONE.whites.includes(q)) best = Math.max(best, menu[p].price + menu[q].price - t.price + brute(others))
      }
    })
    return best
  }
  let seed = 7
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
  for (let k = 0; k < 150; k++) {
    const units = Array.from({ length: 2 + rnd(7) }, () => ids[rnd(ids.length)])
    const counts = {}
    for (const u of units) counts[u] = (counts[u] || 0) + 1
    assert.equal(bestDiscounts(counts, menu, both).saved, brute(units), units.join())
  }
})

test('同一筆結帳甜心卡與 1+1 擇一，分開結帳可以都用', () => {
  const lines = [L('mcchicken'), L('cola-s'), L('fries-l'), L('americano')]
  assert.equal(quote(lines, menu, both).total, 197 - 50)
  assert.equal(quote(lines, menu, { ...both, split: true }).total, 197 - 50 - 31)
})

test('用 VIP 卡時不疊其他優惠', () => {
  const lines = [L('mcchicken'), L('cola-s'), L('add-vip')]
  assert.equal(quote(lines, menu, both).total, 91)
  // 分開結帳時 VIP 那筆也要有其他消費，不能只付 10 元
  assert.equal(quote(lines, menu, { ...both, split: true }).total, 91)
  assert.equal(quote([...lines, L('apple-pie')], menu, { ...both, split: true }).total, 100)
  assert.equal(quote([...lines, L('bigmac', 1, { tier: 'A', drink: 'cola-m' })], menu, { ...both, split: true }).total, 208)
  assert.equal(warnings([L('add-vip')], menu).length, 1)
  assert.equal(warnings(lines, menu).length, 0)
})

test('依時段與日期決定能用的優惠', () => {
  const at = (today, period) => usableOpts(both, today, period)
  const lines = [L('nug4'), L('cola-s')]
  assert.equal(quote(lines, menu, at('2026-12-28', 'day')).total, 50)
  assert.equal(quote(lines, menu, at('2026-12-28', 'morning')).total, 81)
  assert.deepEqual(at('2027-04-01', 'day'), { sweetCard: false, onePlusOne: true })
})

test('早餐時段的麥克雞塊也能用甜心卡', () => {
  assert.equal(quote([L('m-nug6'), L('hash')], menu, { sweetCard: true }).total, 68)
  for (const i of ITEMS.filter((x) => x.twin)) assert.equal(SWEET_CARD.a.includes(i.id), SWEET_CARD.a.includes(i.twin), i.id)
})

test('早晚兩份麥香雞都在時，問卷禮用最省的那份', () => {
  const lines = ['fries-s', 'm-chicken', 'cola-s', 'cola-s', 'mcchicken', 'cone'].map((id) => L(id))
  assert.equal(quote(lines, menu, { onePlusOne: true }, [{ id: 'a', type: 'buyget', buy: 'mcchicken', get: ['fries-s', 'cone', 'hash'] }]).total, 148)
})

test('套餐建議', () => {
  const s = suggestSet([L('bigmac'), L('fries-m'), L('cola-m')], menu, both, SET_DRINKS)
  assert.equal(s.saved, 18)
  assert.equal(quote(s.next, menu, both).total, 148)
  assert.equal(suggestSet([L('bigmac'), L('cola-m')], menu, both, SET_DRINKS), null)
})

test('供應期限與提醒', () => {
  assert.equal(isAvailable(menu['big-arch'], '2027-01-19'), true)
  assert.equal(isAvailable(menu['big-arch'], '2027-01-20'), false)
  assert.equal(sweetCardValid('2027-04-01'), false)
  assert.equal(warnings([L('hash'), L('fries-s')], menu).length, 1)
  assert.equal(warnings([L('add-ball')], menu).length, 1)
  for (const l of [L('bigmac', 1, { tier: 'A', drink: 'cola-m' }), L('box-nug20'), L('happy')]) {
    assert.equal(warnings([l, L('add-ball')], menu).length, 0)
    assert.equal(warnings([l, L('add-ball', 2)], menu).length, 1)
  }
})

test('每個品項都有插圖', () => {
  for (const i of ITEMS) {
    assert.ok(hasArt(i.id), i.id)
    assert.doesNotMatch(artFor(i.id), /NaN|undefined/, i.id)
  }
  for (const x of WILDCARDS) assert.ok(hasArt(x.art), x.id)
  for (const name of Object.values(CHOICES).flat().flatMap((g) => g.options)) assert.ok(hasArt(artOfName(name)), name)
})

test('不分時段：兩份價格一致、單點不警告混時段，套餐才算', () => {
  for (const i of ITEMS.filter((x) => x.twin)) { assert.equal(i.price, menu[i.twin].price, i.id); assert.equal(i.name, menu[i.twin].name) }
  assert.equal(warnings([L('m-chicken'), L('fries-m')], menu).length, 0)
  assert.equal(warnings([L('mcchicken'), L('hash')], menu).length, 0)
  assert.equal(warnings([L('bigmac'), L('hash')], menu).length, 1)
  assert.equal(warnings([L('m-chicken', 1, { tier: 'MB', drink: 'cola-s' }), L('fries-m')], menu).length, 1)
})

test('分享盒都有寫內容物', () => {
  for (const i of ITEMS.filter((x) => x.cat === 'share')) assert.ok(i.contents, i.id)
})

test('點很多時甜心卡也要夠快', () => {
  const lines = [...new Set([...SWEET_CARD.a, ...SWEET_CARD.b, 'mcchicken', 'cola-s'])].map((id) => L(id, 3))
  const t = performance.now()
  const r = quote(lines, menu, { ...both, split: true })
  const ms = performance.now() - t
  console.log(lines.length * 3, '件耗時 ms', Math.round(ms)); assert.ok(ms < 1000)
  assert.equal(r.saved, r.sweet.concat(r.combos).reduce((s, p) => s + p.saved, 0))
})
