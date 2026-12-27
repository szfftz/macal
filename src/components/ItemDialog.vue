<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { artOfName, CHOICES, LARGE_FRIES_UPGRADE, MORNING_DRINKS, SET_DRINKS, pattyOf } from '../data/menu.js'
import FoodArt from './FoodArt.vue'
import PickerSelect from './PickerSelect.vue'
import { choiceExtra, drinkSurcharge, sideItems, tierOf, tiersFor, unitPrice } from '../lib/pricing.js'

const props = defineProps({ item: Object, line: Object, menu: Object })
const emit = defineEmits(['add', 'close'])
const dialog = ref(null)
const tiers = tiersFor(props.item)
const groups = CHOICES[props.item.choose] ?? []
const form = reactive({ tier: null, drink: 'cola-m', largeFries: false, patty: false, qty: 1, choices: groups.map((g) => g.options[0]),
  // 修改已加入的餐點：帶入原本的選擇
  ...(props.line && { tier: props.line.tier, drink: props.line.drink ?? 'cola-m', largeFries: props.line.largeFries, patty: !!props.line.patty, qty: props.line.qty }),
  ...(props.line?.choices && { choices: [...props.line.choices] }) })

const patty = pattyOf(props.item.id)
const tier = computed(() => tierOf(form.tier))
const isDay = props.item.set === 'day'
const drinks = (isDay ? SET_DRINKS : MORNING_DRINKS).map((id) => props.menu[id])
const drinkGroups = [{ options: drinks.map((d) => ({
  value: d.id, name: d.name, art: d.id, extra: drinkSurcharge(d) ? `+$${drinkSurcharge(d)}` : '',
})) }]
const choiceGroups = (g) => [{ options: g.options.map((name) => ({ value: name, name, art: artOfName(name), extra: choiceExtra(props.item, name) ? `+$${choiceExtra(props.item, name)}` : '' })) }]
const line = computed(() => ({
  itemId: props.item.id,
  qty: form.qty,
  tier: form.tier,
  drink: tier.value?.drink ? form.drink : null,
  largeFries: !!tier.value?.fries && form.largeFries,
  ...(form.patty && { patty: true }),
  choices: groups.length ? [...form.choices] : null,
}))
const total = computed(() => unitPrice(line.value, props.menu) * form.qty)

onMounted(() => { dialog.value.showModal(); dialog.value.focus() })
function submit() {
  emit('add', line.value)
  dialog.value.close()
}
</script>

<template>
  <dialog tabindex="-1" ref="dialog" aria-labelledby="dlg-title" @close="emit('close')" @click.self="dialog.close()">
    <form @submit.prevent="submit">
      <header>
        <FoodArt :id="item.id" class="dish" />
        <h2 id="dlg-title">{{ item.name }}</h2>
        <button type="button" class="icon" aria-label="關閉" @click="dialog.close()">✕</button>
      </header>

      <div class="body">
        <fieldset v-if="tiers.length">
          <legend>單點或套餐</legend>
          <label class="option">
            <input v-model="form.tier" type="radio" name="tier" :value="null">
            <span>單點</span><b>${{ item.price }}</b>
          </label>
          <template v-for="t in tiers" :key="t.id">
          <label class="option">
            <input v-model="form.tier" type="radio" name="tier" :value="t.id">
            <span>{{ t.name }}<small>{{ t.contents }}</small><span class="minis"><FoodArt v-for="id in sideItems(t, form.drink, form.largeFries && form.tier === t.id)" :id="id" :key="id" class="mini" /></span></span><b>${{ item.price + t.surcharge }}</b>
          </label>
          <div v-if="form.tier === t.id && (t.drink || t.fries)" class="extras">
            <PickerSelect v-if="t.drink" v-model="form.drink" label="套餐飲料" :groups="drinkGroups" />
            <label v-if="t.fries" class="check">
              <input v-model="form.largeFries" type="checkbox">
              <FoodArt id="fries-l" class="mini" /> 中薯換大薯 +${{ LARGE_FRIES_UPGRADE.price }}
            </label>
          </div>
          </template>
        </fieldset>

        <label v-if="patty" class="check">
          <input v-model="form.patty" type="checkbox">
          <FoodArt :id="patty.art" class="mini" /> <span>加{{ patty.name }} +${{ patty.price }}<small>不一定能加，價格以門市為準</small></span>
        </label>

        <PickerSelect v-for="(g, i) in groups" :key="g.label" v-model="form.choices[i]" :label="g.label" :groups="choiceGroups(g)" />
      </div>

      <footer>
        <div v-if="item.max !== 1" class="stepper">
          <button type="button" aria-label="減少數量" :disabled="form.qty === 1" @click="form.qty--">−</button>
          <output>{{ form.qty }}</output>
          <button type="button" aria-label="增加數量" @click="form.qty++">+</button>
        </div>
        <button class="primary">{{ props.line ? '更新' : '加入' }}　${{ total }}</button>
      </footer>
    </form>
  </dialog>
</template>
