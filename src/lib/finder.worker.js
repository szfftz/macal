import { canSplit, findBest } from './finder.js'

// 先回一筆結帳的買法，再回分開結帳的（不可能更便宜就回 null）
self.onmessage = ({ data: { id, wants, menu, opts, coupons, period } }) => {
  const find = (split) => findBest(wants, menu, { ...opts, split }, coupons, { period })
  self.postMessage({ id, one: find(false) })
  self.postMessage({ id, many: canSplit(opts, coupons) ? find(true) : null })
}
