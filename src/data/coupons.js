// APP 券沒有公開 API，本週的券由使用者照 APP 畫面登錄。
// type：bogo 買一送一｜buyget 買 X 送 Y（get 多項代表擇一）｜price 特價｜setget 買套餐送 Y｜spend 滿額送 Y
export const COUPON_TYPES = {
  bogo: '單點買一送一', buyget: '買 X 送 Y', price: '單品特價', setget: '買超值全餐送 Y', spend: '滿額送 Y',
}

export const PRESETS = [
  { id: 'survey', kind: 'survey', type: 'buyget', buy: 'fish', get: ['fries-s', 'cone', 'hash'], until: '',
    note: '在 APP 填滿意度調查（需發票資料）後取得。查到的說明可能是舊的，請先確認 APP 裡真的有這張券。' },
  { id: 'set-soup', kind: 'app', type: 'setget', get: ['soup-s', 'fries-m'], until: '2027-01-07',
    note: '只有一個來源提到，適用哪些套餐不明，請先看 APP。' },
]

export function couponTitle(c, menu) {
  const n = (id) => menu[id]?.name ?? id
  const get = (c.get ?? []).map(n).join('／')
  return {
    bogo: () => `${n(c.buy)}買一送一`, buyget: () => `買${n(c.buy)}，送${get}`, price: () => `${n(c.buy)}特價 $${c.price}`,
    setget: () => `買超值全餐，送${get}`, spend: () => `滿 $${c.min}，送${get}`,
  }[c.type]()
}
export const couponArts = (c) => [c.buy, ...(c.get ?? [])].filter(Boolean)
export const couponExpired = (c, today) => !!c.until && c.until < today
export const couponActive = (c, today) => c.on && !couponExpired(c, today)
