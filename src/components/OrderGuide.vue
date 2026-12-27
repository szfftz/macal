<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { guideSteps, splitBills } from '../lib/guide.js'
import FoodArt from './FoodArt.vue'

const props = defineProps({ lines: Array, menu: Object, result: Object, split: Boolean, app: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null)
const place = ref('counter')
const takeout = ref(false)
const done = ref({})
const vip = props.lines.some((l) => l.itemId === 'add-vip')
const bills = computed(() => splitBills(props.lines, props.menu, props.result, props.split)
  .map((b, index, all) => ({ total: b.total, steps: guideSteps(b, props.menu, { place: place.value, takeout: takeout.value, app: props.app, car: vip, index, count: all.length }) })))
watch([place, takeout], () => { done.value = {} })
onMounted(() => { dialog.value.showModal(); dialog.value.focus() })
</script>

<template>
  <dialog ref="dialog" tabindex="-1" class="picker guide" aria-labelledby="guide-title" @close="emit('close')" @click.self="dialog.close()">
    <header><h2 id="guide-title">照著點餐</h2><button type="button" class="icon" aria-label="關閉" @click="dialog.close()">✕</button></header>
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
            <label class="step">
              <input v-model="done[`${i}-${j}`]" type="checkbox">
              <FoodArt :id="s.art" />
              <span><span class="act">{{ s.do }}</span><q v-if="s.say">{{ s.say }}</q></span>
            </label>
          </li>
        </ol>
      </section>
      <p class="hint">點餐機畫面可能略有不同，金額不對先別付款，請店員協助。</p>
    </div>
  </dialog>
</template>
