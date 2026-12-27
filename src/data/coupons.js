// 這裡列出的券會顯示在「我的優惠券」分頁，使用者只要勾選自己有的。
// type：bogo 買一送一｜buyget 買 X 送 Y（get 多項代表擇一）｜price 特價｜setget 買超值全餐送 Y｜amsetget 買早餐套餐送 Y｜spend 滿額送 Y
export const PRESETS = [
  { id: 'w1228-ball', kind: 'app', type: 'price', buy: 'sweet-ball', price: 50, until: '2026-12-31', note: '' },
  { id: 'w1228-set-fries', kind: 'app', type: 'setget', get: ['fries-s'], until: '2027-01-03', note: '' },
  { id: 'w1228-am-hash', kind: 'app', type: 'amsetget', get: ['hash'], until: '2027-01-03', note: '' },
  { id: 'w1228-set-drink', kind: 'app', type: 'setget', get: ['cola-m', 'zero-m', 'sprite-m'], until: '2027-01-03', note: '' },
  { id: 'survey-mcchicken', kind: 'survey', type: 'buyget', buy: 'mcchicken', get: ['fries-s', 'cone', 'hash'], until: '', note: '' },
]

export function couponTitle(c, menu) {
  const n = (id) => menu[id]?.name ?? id
  const get = (c.get ?? []).map(n).join('／')
  return {
    bogo: () => `${n(c.buy)}買一送一`, buyget: () => `買${n(c.buy)}，送${get}`, price: () => `${n(c.buy)}特價 $${c.price}`,
    setget: () => `買超值全餐，送${get}`, amsetget: () => `買早餐套餐，送${get}`, spend: () => `滿 $${c.min}，送${get}`,
  }[c.type]()
}
export const couponArts = (c) => [c.buy, ...(c.get ?? [])].filter(Boolean)
export const couponExpired = (c, today) => !!c.until && c.until < today
export const couponActive = (c, today) => c.on && !couponExpired(c, today)
