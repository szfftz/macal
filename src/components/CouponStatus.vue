<script setup>
import { computed } from 'vue'
import { couponArts, couponTitle } from '../data/coupons.js'
import FoodArt from './FoodArt.vue'

const props = defineProps({ hints: Array, coupons: Array, menu: Object, used: Boolean })
defineEmits(['add'])
const rows = computed(() => props.hints.filter((h) => props.used || h.state !== 'used')
  .map((h) => {
    const c = props.coupons.find((x) => x.id === h.id)
    return { ...h, title: couponTitle(c, props.menu), art: couponArts(c).at(-1) }
  }))
</script>

<template>
  <ul v-if="rows.length" class="waiting">
    <li v-for="h in rows" :key="h.id" :class="h.state">
      <FoodArt :id="h.art" class="mini" />
      <div>{{ h.title }}
      <b v-if="h.state === 'used'" class="done">已折 ${{ h.saved }}</b>
      <span v-else-if="h.state === 'add'" class="gifts">
        <button v-for="id in h.items" :key="id" type="button" @click="$emit('add', id)">＋ {{ menu[id].name }} 免費</button>
      </span>
      <small v-else-if="h.state === 'limit'">要分開結帳才能一起用</small>
      <small v-else>還沒點{{ h.need }}</small>
      </div>
    </li>
  </ul>
</template>
