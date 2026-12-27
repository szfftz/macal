<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { guideSteps, splitBills } from '../lib/guide.js'
import FoodArt from './FoodArt.vue'

const props = defineProps({ lines: Array, menu: Object, result: Object, split: Boolean, app: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null)
// 點到一半關掉或重新整理，回來要能接著點；餐點或點法變了才從頭
const STORE = 'macal-guide'
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} } }
const saved = load()
const place = ref(saved.place === 'kiosk' ? 'kiosk' : 'counter')
const takeout = ref(!!saved.takeout)
const vip = props.lines.some((l) => l.itemId === 'add-vip')
const bills = computed(() => splitBills(props.lines, props.menu, props.result, props.split)
  .map((b, index, all) => ({ total: b.total, steps: guideSteps(b, props.menu, { place: place.value, takeout: takeout.value, app: props.app, car: vip, index, count: all.length }) })))
const keys = computed(() => bills.value.flatMap((b, i) => b.steps.map((_, j) => `${i}-${j}`)))
const plan = computed(() => JSON.stringify(bills.value))
const done = ref(saved.plan === plan.value ? saved.done ?? {} : {})
const count = computed(() => keys.value.filter((k) => done.value[k]).length)
const now = computed(() => keys.value.find((k) => !done.value[k]))
watch(plan, () => { done.value = {} })
watch([place, takeout, plan, done], () => {
  try { localStorage.setItem(STORE, JSON.stringify({ place: place.value, takeout: takeout.value, plan: plan.value, done: done.value })) } catch { /* 存不了不影響使用 */ }
}, { deep: true })
async function toNow(behavior) {
  await nextTick()
  dialog.value?.querySelector('.step.now')?.scrollIntoView({ behavior, block: 'center' })
}
watch(now, () => toNow(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'))
onMounted(() => { dialog.value.showModal(); dialog.value.focus(); if (count.value) toNow('auto') })
</script>

<template>
  <dialog ref="dialog" tabindex="-1" class="picker guide" aria-labelledby="guide-title" @close="emit('close')" @click.self="dialog.close()">
    <header><h2 id="guide-title">照著點餐</h2><button v-if="count" type="button" class="link" @click="done = {}">從頭開始</button><span class="num" role="status" :aria-label="`完成 ${count} 步，共 ${keys.length} 步`">{{ count }}／{{ keys.length }}</span><button type="button" class="icon" aria-label="關閉" @click="dialog.close()">✕</button></header>
    <div v-if="!vip" class="guide-pick">
      <div class="segment" role="group" aria-label="在哪裡點">
        <button type="button" :aria-pressed="place === 'counter'" @click="place = 'counter'">櫃檯</button>
        <button type="button" :aria-pressed="place === 'kiosk'" @click="place = 'kiosk'">點餐機</button>
      </div>
      <div class="segment" role="group" aria-label="內用或外帶">
        <button type="button" :aria-pressed="!takeout" @click="takeout = false">內用</button>
        <button type="button" :aria-pressed="takeout" @click="takeout = true">外帶</button>
      </div>
    </div>
    <div class="guide-body">
      <section v-for="(b, i) in bills" :key="i">
        <h3 v-if="bills.length > 1">第 {{ i + 1 }} 筆結帳<b>${{ b.total }}</b></h3>
        <ol>
          <li v-for="(s, j) in b.steps" :key="j">
            <label class="step" :class="{ now: now === `${i}-${j}` }" :aria-current="now === `${i}-${j}` ? 'step' : null">
              <input v-model="done[`${i}-${j}`]" type="checkbox">
              <FoodArt :id="s.art" />
              <span><span v-if="s.do" class="act">{{ s.do }}</span><q v-if="s.say">{{ s.say }}</q></span>
            </label>
          </li>
        </ol>
      </section>
      <p v-if="!now" class="notice">都點好了，取餐時核對一下餐點。</p>
      <p class="hint">點餐機畫面可能略有不同，金額不對先別付款，請店員協助。</p>
    </div>
  </dialog>
</template>
