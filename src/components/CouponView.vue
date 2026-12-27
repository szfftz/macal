<script setup>
import { computed, reactive, ref } from 'vue'
import { COUPON_TYPES, LAST_WEEK, couponActive, couponTitle } from '../data/coupons.js'
import { CATEGORIES } from '../data/menu.js'

const props = defineProps({ menu: Object, items: Array, today: String })
const coupons = defineModel({ type: Array })
const formEl = ref(null)
const error = ref('')

const sellable = computed(() => props.items.filter((i) => !i.choose && !['addon', 'combo', 'kids'].includes(i.cat)))
const groups = computed(() => CATEGORIES.map((c) => ({ ...c, items: sellable.value.filter((i) => i.cat === c.id) })).filter((c) => c.items.length))
const blank = () => ({ type: 'bogo', buy: 'fries-l', get: 'fries-m', price: 50, min: 250, until: '' })
const form = reactive(blank())
const needs = computed(() => ({
  buy: ['bogo', 'buyget', 'price'].includes(form.type), get: ['buyget', 'setget', 'spend'].includes(form.type),
}))
const expired = (c) => c.until && c.until < props.today

function fill(t) {
  Object.assign(form, blank(), t, { get: t.get?.[0] ?? 'fries-m', until: '' })
  formEl.value.scrollIntoView({ behavior: 'smooth', block: 'center' })
}
function add() {
  error.value = ''
  if (form.until && form.until < props.today) { error.value = '到期日已經過了，請確認 APP 上的日期。'; return }
  const c = { id: `u${Date.now()}`, kind: 'app', type: form.type, until: form.until, on: true }
  if (needs.value.buy) c.buy = form.buy
  if (needs.value.get) c.get = [form.get]
  if (form.type === 'price') c.price = form.price
  if (form.type === 'spend') c.min = form.min
  coupons.value.push(c)
  Object.assign(form, blank())
}
const remove = (c) => { coupons.value = coupons.value.filter((x) => x !== c) }
</script>

<template>
  <div class="coupons">
    <section>
      <h2>我的優惠券</h2>
      <p class="hint">勾選的券會用在試算和「幫我找最省」。</p>
      <ul class="coupon-list">
        <li v-for="c in coupons" :key="c.id" :class="{ expired: expired(c) }">
          <label class="check">
            <input v-model="c.on" type="checkbox" :disabled="!!expired(c)">
            <span>
              <span class="tag">{{ c.kind === 'survey' ? '問卷禮' : 'APP 券' }}</span> <b>{{ couponTitle(c, menu) }}</b>
              <small>{{ c.until ? `至 ${c.until}` : '未標示到期日' }}{{ expired(c) ? '，已到期' : '' }}</small>
              <small v-if="c.note">{{ c.note }}</small>
            </span>
          </label>
          <button v-if="c.id.startsWith('u')" type="button" class="link" :aria-label="`刪除 ${couponTitle(c, menu)}`" @click="remove(c)">刪除</button>
        </li>
      </ul>
    </section>

    <section>
      <h2>登錄本週 APP 券</h2>
      <p class="hint">麥當勞沒有公開的優惠券資料可以自動抓，請照 APP 裡看到的內容填。</p>
      <form ref="formEl" class="coupon-form" @submit.prevent="add">
        <label class="field">優惠方式
          <select v-model="form.type"><option v-for="(n, k) in COUPON_TYPES" :key="k" :value="k">{{ n }}</option></select>
        </label>
        <label v-if="needs.buy" class="field">{{ form.type === 'buyget' ? '買（X）' : '品項' }}
          <select v-model="form.buy"><optgroup v-for="g in groups" :key="g.id" :label="g.name"><option v-for="i in g.items" :key="i.id" :value="i.id">{{ i.name }}</option></optgroup></select>
        </label>
        <label v-if="form.type === 'price'" class="field">特價<input v-model.number="form.price" type="number" min="0" inputmode="numeric" required></label>
        <label v-if="form.type === 'spend'" class="field">消費滿<input v-model.number="form.min" type="number" min="1" inputmode="numeric" required></label>
        <label v-if="needs.get" class="field">送（Y）
          <select v-model="form.get"><optgroup v-for="g in groups" :key="g.id" :label="g.name"><option v-for="i in g.items" :key="i.id" :value="i.id">{{ i.name }}</option></optgroup></select>
        </label>
        <label class="field">到期日（可不填）<input v-model="form.until" type="date"></label>
        <button class="primary">加入優惠券</button>
        <p v-if="error" class="notice" role="alert">{{ error }}</p>
      </form>
      <h3>上週的券</h3>
      <p class="hint">這些在 12/27 已到期。APP 這週又出現的話，點一下帶入表單。</p>
      <div class="chips"><button v-for="(t, i) in LAST_WEEK" :key="i" type="button" class="chip" @click="fill(t)">{{ couponTitle(t, menu) }}</button></div>
    </section>
  </div>
</template>
