<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { CHOICES, LARGE_FRIES_UPGRADE, MORNING_DRINKS, SET_DRINKS } from '../data/menu.js'
import FoodArt from './FoodArt.vue'
import { drinkSurcharge, tierOf, tiersFor, unitPrice } from '../lib/pricing.js'

const props = defineProps({ item: Object, menu: Object })
const emit = defineEmits(['add', 'close'])
const dialog = ref(null)
const tiers = tiersFor(props.item)
const groups = CHOICES[props.item.choose] ?? []
const form = reactive({ tier: null, drink: 'cola-m', largeFries: false, qty: 1, choices: groups.map((g) => g.options[0]) })

const tier = computed(() => tierOf(form.tier))
const isDay = props.item.set === 'day'
const drinks = (isDay ? SET_DRINKS : MORNING_DRINKS).map((id) => props.menu[id])
const line = computed(() => ({
  itemId: props.item.id,
  qty: form.qty,
  tier: form.tier,
  drink: tier.value?.drink ? form.drink : null,
  largeFries: !!tier.value?.fries && form.largeFries,
  choices: groups.length ? [...form.choices] : null,
}))
const total = computed(() => unitPrice(line.value, props.menu) * form.qty)

onMounted(() => dialog.value.showModal())
function submit() {
  emit('add', line.value)
  dialog.value.close()
}
</script>

<template>
  <dialog ref="dialog" aria-labelledby="dlg-title" @close="emit('close')" @click.self="dialog.close()">
    <form @submit.prevent="submit">
      <header>
        <h2 id="dlg-title">{{ item.name }}</h2>
        <button type="button" class="icon" aria-label="關閉" @click="dialog.close()">✕</button>
      </header>

      <div class="body">
        <FoodArt :id="item.id" />
        <fieldset v-if="tiers.length">
          <legend>單點或套餐</legend>
          <label class="option">
            <input v-model="form.tier" type="radio" name="tier" :value="null">
            <span>單點</span><b>${{ item.price }}</b>
          </label>
          <label v-for="t in tiers" :key="t.id" class="option">
            <input v-model="form.tier" type="radio" name="tier" :value="t.id">
            <span>{{ t.name }}<small>{{ t.contents }}</small></span><b>${{ item.price + t.surcharge }}</b>
          </label>
        </fieldset>

        <label v-if="tier?.drink" class="field">套餐飲料
          <select v-model="form.drink">
            <option v-for="d in drinks" :key="d.id" :value="d.id">
              {{ d.name }}{{ isDay && drinkSurcharge(d) ? `　+$${drinkSurcharge(d)}` : '' }}
            </option>
          </select>
        </label>
        <label v-if="tier?.fries" class="check">
          <input v-model="form.largeFries" type="checkbox">
          中薯換大薯 +${{ LARGE_FRIES_UPGRADE.price }}（依單點價差估算）
        </label>

        <label v-for="(g, i) in groups" :key="g.label" class="field">{{ g.label }}
          <select v-model="form.choices[i]"><option v-for="o in g.options" :key="o">{{ o }}</option></select>
        </label>
      </div>

      <footer>
        <div v-if="item.max !== 1" class="stepper">
          <button type="button" aria-label="減少數量" :disabled="form.qty === 1" @click="form.qty--">−</button>
          <output>{{ form.qty }}</output>
          <button type="button" aria-label="增加數量" @click="form.qty++">+</button>
        </div>
        <button class="primary">加入　${{ total }}</button>
      </footer>
    </form>
  </dialog>
</template>
