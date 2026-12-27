<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import FoodArt from './FoodArt.vue'

// groups: [{ name?, options: [{ value, name, art?, extra? }] }]
const props = defineProps({ label: String, groups: Array })
const model = defineModel({ type: String })
const id = useId()
const dialog = ref(null)
const open = ref(false)
const query = ref('')

const all = computed(() => props.groups.flatMap((g) => g.options))
const selected = computed(() => all.value.find((o) => o.value === model.value))
const searchable = computed(() => all.value.length > 12)
const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.groups
    .map((g) => ({ ...g, options: g.options.filter((o) => !q || o.name.toLowerCase().includes(q)) }))
    .filter((g) => g.options.length)
})

// 篩選後回到清單最上面
watch(query, () => dialog.value?.querySelector('.picker-list')?.scrollTo(0, 0), { flush: 'post' })

async function show() {
  query.value = ''
  open.value = true
  await nextTick()
  dialog.value.showModal()
  const current = dialog.value.querySelector('[aria-selected=true]')
  current?.scrollIntoView({ block: 'center' })
  current?.focus({ preventScroll: true })
}
function choose(o) {
  model.value = o.value
  dialog.value.close()
}
function move(e) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
  if (!step) return
  e.preventDefault()
  const list = [...dialog.value.querySelectorAll('[role=option]')]
  const at = list.indexOf(document.activeElement)
  list[at < 0 ? 0 : Math.min(list.length - 1, Math.max(0, at + step))]?.focus()
}
</script>

<template>
  <div class="field">
    <span :id="`${id}-label`">{{ label }}</span>
    <button :id="`${id}-value`" type="button" class="select" aria-haspopup="listbox" :aria-expanded="open" :aria-labelledby="`${id}-label ${id}-value`" @click="show">
      <FoodArt v-if="selected?.art" :id="selected.art" />
      <span class="select-name">{{ selected?.name ?? '請選擇' }}</span>
      <b v-if="selected?.extra">{{ selected.extra }}</b>
      <svg class="chevron" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg>
    </button>

    <Teleport to="body">
      <dialog v-if="open" ref="dialog" class="picker" :aria-labelledby="`${id}-title`" @close="open = false" @click.self="dialog.close()" @keydown="move">
        <header>
          <h2 :id="`${id}-title`">{{ label }}</h2>
          <button type="button" class="icon" aria-label="關閉" @click="dialog.close()">✕</button>
        </header>
        <div v-if="searchable" class="picker-search">
          <input v-model="query" type="search" placeholder="搜尋餐點" :aria-label="`搜尋${label}`">
        </div>
        <div class="picker-list" role="listbox" :aria-labelledby="`${id}-title`">
          <div v-for="(g, i) in shown" :key="g.name ?? i" role="group" :aria-label="g.name">
            <p v-if="g.name" class="picker-group" aria-hidden="true">{{ g.name }}</p>
            <button v-for="o in g.options" :key="o.value" type="button" role="option" class="picker-option" :aria-selected="o.value === model" @click="choose(o)">
              <FoodArt v-if="o.art" :id="o.art" />
              <span class="select-name">{{ o.name }}</span>
              <b v-if="o.extra">{{ o.extra }}</b>
              <svg v-if="o.value === model" class="tick" viewBox="0 0 14 11" aria-hidden="true"><path d="M1 5.5l4 4 8-8" /></svg>
            </button>
          </div>
        </div>
        <p v-if="!shown.length" class="empty picker-empty">找不到「{{ query }}」，換個關鍵字試試。</p>
      </dialog>
    </Teleport>
  </div>
</template>
