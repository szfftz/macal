import { findBest } from './finder.js'

self.onmessage = ({ data: { id, wants, menu, opts, coupons, period } }) => {
  self.postMessage({ id, plan: findBest(wants, menu, opts, coupons, { period }) })
}
