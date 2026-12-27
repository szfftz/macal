<script setup>
import { computed } from 'vue'
import { billLines, splitBills } from '../lib/bills.js'
import { sideItems, tierOf } from '../lib/pricing.js'
import { artOfName } from '../data/menu.js'
import FoodArt from './FoodArt.vue'

// 要分開結帳時，列出每一筆放哪些餐點
const props = defineProps({ lines: Array, menu: Object, result: Object, split: Boolean })
const bills = computed(() => (props.split ? splitBills(props.lines, props.menu, props.result, true) : []))
const artsOf = (l) => [l.itemId, ...(l.choices ?? []).map(artOfName), ...(l.tier ? sideItems(tierOf(l.tier), l.drink, l.largeFries) : [])]
</script>

<template>
  <section v-if="bills.length > 1" class="bills">
    <h3>分 {{ bills.length }} 筆結帳</h3>
    <ol>
      <li v-for="(b, i) in bills" :key="i">
        <div class="bill-head"><span>第 {{ i + 1 }} 筆<span v-for="t in b.tags" :key="t" class="tag">{{ t }}</span></span><b>${{ b.total }}</b></div>
        <p v-for="x in billLines(b, menu)" :key="x.name">{{ x.name }}<template v-if="x.n > 1"> ×{{ x.n }}</template></p>
        <span class="minis"><FoodArt v-for="(id, j) in b.items.flatMap(artsOf)" :id="id" :key="j" class="mini" /></span>
      </li>
    </ol>
  </section>
</template>
