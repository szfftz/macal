<script setup>
import { computed } from 'vue'
import { couponTitle } from '../data/coupons.js'

const props = defineProps({ hints: Array, coupons: Array, menu: Object, used: Boolean })
defineEmits(['add'])
const rows = computed(() => props.hints.filter((h) => props.used || h.state !== 'used')
  .map((h) => ({ ...h, title: couponTitle(props.coupons.find((c) => c.id === h.id), props.menu) })))
</script>

<template>
  <ul v-if="rows.length" class="waiting">
    <li v-for="h in rows" :key="h.id">
      {{ h.title }}
      <b v-if="h.state === 'used'" class="done">已折 ${{ h.saved }}</b>
      <span v-else-if="h.state === 'add'" class="gifts">
        <button v-for="id in h.items" :key="id" type="button" @click="$emit('add', id)">＋ {{ menu[id].name }} 免費</button>
      </span>
      <small v-else-if="h.state === 'limit'">要分開結帳才能一起用</small>
      <small v-else>還沒點{{ h.need }}</small>
    </li>
  </ul>
</template>
