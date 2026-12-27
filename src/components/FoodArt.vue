<script setup>
import { artFor } from '../lib/art.js'
defineProps({ id: String })
</script>

<template><svg class="art" viewBox="0 0 96 72" aria-hidden="true" v-html="artFor(id)" /></template>
