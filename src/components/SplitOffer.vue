<script setup>
// 分開結帳比較便宜時才出現
defineProps({ offer: Object, applied: Boolean })
defineEmits(['change'])
</script>

<template>
  <div v-if="offer" class="suggest" role="status">
    <span>{{ applied ? `已分成 ${offer.bills} 筆結帳，多省 $${offer.saved}` : `分 ${offer.bills} 筆結帳，再省 $${offer.saved}` }}</span>
    <button type="button" @click="$emit('change', !applied)">{{ applied ? '改回一筆' : '套用' }}</button>
  </div>
</template>
