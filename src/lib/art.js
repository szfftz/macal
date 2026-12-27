// 自繪餐點插圖。每張 viewBox 0 0 96 72，回傳 SVG 內容字串（全為靜態資料）。
const r = (x, y, w, h, rx, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const c = (x, y, rad, fill) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}"/>`
const el = (x, y, a, b, fill) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}"/>`
const g = (t, s) => `<g transform="${t}">${s}</g>`

const LAYERS = {
  beef: [8, () => r(20, 0, 56, 8, 4, '#6b3a22')],
  crispy: [9, () => p('M18 5q4-6 9-3q6-4 11 0q6-4 11 0q6-3 11 0q9-3 18 3q2 5-5 4H23q-6 0-5-4z', '#d98a2b')],
  grilled: [8, () => r(19, 0, 58, 8, 4, '#c98a4e') + [30, 44, 58].map((x) => r(x, 1, 3, 6, 1, '#8a5426')).join('')],
  fish: [10, () => r(24, 0, 48, 10, 3, '#e3a23c')],
  salmon: [7, () => r(21, 0, 54, 7, 3, '#f28a6a')],
  cheese: [3, () => p('M18 0h60v3l-10 0-6 6-6-6H18z', '#ffc72c')],
  lettuce: [5, () => p('M15 2q5-3 9 0t9 0 9 0 9 0 9 0 9 0 9 0q4 4-2 5-4 2-8 0-5 2-9 0-5 2-9 0-5 2-9 0-5 2-9 0-6 1-8-1-3-2 0-4z', '#6fae3c')],
  tomato: [4, () => r(20, 0, 56, 4, 2, '#d8392b')],
  bacon: [4, () => p('M17 1q8-3 15 1t16 0 15 0 16 0v3q-8 3-16 0t-15 0-16 0-15 0z', '#a63d2f')],
  mushroom: [5, () => [26, 40, 54, 68].map((x) => el(x, 3, 7, 3, '#a58463')).join('')],
  egg: [5, () => r(16, 0, 64, 5, 2.5, '#fff6df') + r(36, 0, 22, 5, 2.5, '#ffb81c')],
  ham: [4, () => r(18, 0, 60, 4, 2, '#ee9a94')],
  sauce: [3, () => r(19, 0, 58, 3, 1.5, '#fff0c9')],
  roe: [4, () => r(19, 0, 58, 4, 2, '#ff9d7d') + [26, 36, 46, 56, 66].map((x) => c(x, 2, 1.3, '#d9482f')).join('')],
  mid: [7, () => r(18, 0, 60, 7, 3, '#dfa04f')],
}
const TOPS = {
  bun: [22, '#d9913a', '#c87f2c', 'M16 22q0-22 32-22t32 22z'],
  spicy: [22, '#d9913a', '#c87f2c', 'M16 22q0-22 32-22t32 22z'],
  muffin: [13, '#efd3a0', '#e0bd82', 'M17 13q0-13 10-13h42q10 0 10 13z'],
  bagel: [15, '#c67a35', '#b06a2a', 'M16 15q0-15 18-15h28q18 0 18 15z'],
}
function burger(layers, top = 'bun') {
  const [h, color, base, d] = TOPS[top]
  const total = h + layers.reduce((s, l) => s + LAYERS[l][0], 0) + 10
  const k = Math.min(1, 66 / total)
  let y = h
  let out = p(d, color)
  if (top === 'bun') out += [[34, 9], [44, 5], [55, 8], [64, 12], [49, 13]].map(([x, yy]) => el(x, yy, 2, 1.2, '#fff0cf')).join('')
  if (top === 'spicy') out += p('M42 11q6-6 12-3-4 6-12 3z', '#da291c')
  for (const l of layers) { out += g(`translate(0 ${y})`, LAYERS[l][1]()); y += LAYERS[l][0] }
  out += p(`M17 ${y}h62v3q0 7-8 7H25q-8 0-8-7z`, base)
  return g(`translate(${48 * (1 - k)} ${70 - total * k}) scale(${k})`, out)
}

const nugget = (x, y) => p(`M${x} ${y + 6}q-1-7 7-7 9-1 10 5 1 8-7 8-9 1-10-6z`, '#e2a03a') + el(x + 6, y + 3, 3, 1.3, '#f3c36b')
function nuggets(n) {
  const rows = n > 6 ? [4, 3, 3] : n > 4 ? [3, 3] : [2, 2]
  return rows.map((k, i) => Array.from({ length: k }, (_, j) => nugget(48 - k * 9.5 + j * 19, 54 - (rows.length > 2 ? 17 : 19) * i)).join('')).reverse().join('')
}
const drum = (x, y, a = -30, color = '#cf7f27') => g(`translate(${x} ${y}) rotate(${a})`, r(-3, 14, 7, 20, 3, '#f6ead6') + c(-2, 34, 4, '#f6ead6') + c(4, 34, 4, '#f6ead6') + p('M-13 0q0-16 14-16t13 16q-1 13-9 20h-8q-9-7-10-20z', color) + el(-4, -5, 4, 3, '#e9a850') + el(5, 4, 3, 2, '#e9a850'))
const wing = (x, y, color) => g(`translate(${x} ${y})`, p('M0 16Q-3 2 12 3q8 1 11 10 8-10 16-6 5 5-3 11-10 9-19 7Q2 26 0 16z', color) + el(9, 10, 4, 2, '#f0b866'))
function fries(size) {
  const n = size + 5; const w = 22 + size * 5; const x = 48 - w / 2
  const sticks = Array.from({ length: n }, (_, i) => r(x + 1 + i * ((w - 7) / (n - 1)), 10 + ((i * 7) % 11) - size, 5, 40, 1, i % 2 ? '#ffc72c' : '#f0ae1c')).join('')
  return sticks + p(`M${x - 3} 32q${w / 2 + 3} 12 ${w + 6} 0l-4 38H${x + 1}z`, '#da291c')
}
function cup(color, size = 1, straw = true, foam = '') {
  const s = [0.78, 0.94, 1][size]
  return g(`translate(${48 * (1 - s)} ${70 * (1 - s)}) scale(${s})`,
    (straw ? p('M52 14l4-13h8v3h-6l-3 10z', '#da291c') : '') + p('M32 18h32l-4 52H36z', '#e9f0f2') + p('M33.5 28h29L59.4 67H36.6z', color) + (foam ? r(33.5, 24, 29, 9, 3, foam) : r(40, 32, 8, 8, 2, '#ffffff55') + r(50, 40, 7, 7, 2, '#ffffff55')) + r(29, 13, 38, 6, 3, '#fff') + r(29, 17, 38, 2, 1, '#cfd6d8'))
}
const steam = p('M41 11q-4-4 0-8M50 11q-4-4 0-8', 'none', 'stroke="#b8b2a8" stroke-width="2.5" stroke-linecap="round"')
const hot = (band, size = 1) => g(size ? '' : 'translate(14 20) scale(.71)', steam + p('M31 20h34l-4 50H35z', '#fff') + p('M32.6 36h30.8l-1.5 18H34.1z', band) + r(28, 15, 40, 6, 3, '#4a3a30'))
const swirl = p('M35 36q-5-9 5-11-2-8 6-9 0-7 5-12 1 7 5 11 6 3 3 10 8 3 3 11z', '#fffaf0') + p('M38 30q12 4 21-2M42 21q8 3 13-1', 'none', 'stroke="#e8dcc6" stroke-width="2" stroke-linecap="round"')
const cone = (big) => g(big ? '' : 'translate(10 15) scale(.79)', swirl + p('M34 35h28l-3 9-6 26H43l-6-26z', '#dc9c4b') + p('M36 44h24M40 53h16', 'none', 'stroke="#b97a30" stroke-width="2"'))
const flurry = (bits) => p('M29 30h38l-5 40H34z', '#fff') + p('M31 44h34l-2 14H33z', '#da291c') + p('M28 31q0-9 10-10 1-9 10-9t10 9q10 1 10 10z', '#fffaf0') + [[37, 26], [46, 18], [55, 25], [47, 27], [61, 28], [41, 21]].slice(0, bits === 2 ? 6 : 4).map(([x, y]) => r(x, y, 4, 4, 1, '#33251f')).join('') + (bits === 2 ? c(53, 17, 4, '#33251f') : '') + r(62, 4, 3, 24, 1.5, '#cfd6d8')
const pie = (fill) => p('M14 46L66 22q8-2 12 6 3 7-3 11L28 62q-8 2-12-5-3-6-2-11z', '#d9913a') + p('M25 46l6 9M37 40l6 9M49 35l6 9M61 29l6 9', 'none', 'stroke="#a8641f" stroke-width="3" stroke-linecap="round"') + el(20, 53, 5, 6, fill)
const croissant = p('M10 58q2-30 38-38 36 8 38 38-8 6-16-6-22-16-44 0-8 12-16 6z', '#d9913a') + p('M30 27l5 21M48 20v25M66 27l-5 21', 'none', 'stroke="#a8641f" stroke-width="3" stroke-linecap="round"')
const cinnamon = c(48, 40, 28, '#d9913a') + p('M48 40q6-8 11 0t-11 13-20-13 20-21 26 21', 'none', 'stroke="#8a4a1c" stroke-width="4" stroke-linecap="round"') + p('M28 28q20 8 40-4M30 54q18-8 36 2', 'none', 'stroke="#fff6e6" stroke-width="3.5" stroke-linecap="round"')
const salad = (top) => p('M20 34q-2-10 9-11 3-9 13-7 8-7 15 0 11-2 13 8 9 2 7 10z', '#6fae3c') + p('M28 32q6-9 13-3M50 28q7-6 14 2', 'none', 'stroke="#a5cf6b" stroke-width="3" stroke-linecap="round"') + c(35, 28, 5, '#d8392b') + c(63, 31, 5, '#d8392b') + (top ? [40, 49, 58].map((x, i) => g(`rotate(-18 ${x} 24)`, r(x - 3, 16 + i, 7, 18, 3, top))).join('') : '') + p('M12 34h72q-2 32-24 36H36Q14 66 12 34z', '#fff') + p('M12 34h72l-1 6H13z', '#ded9d0')
const pancakes = (extra = '') => el(48, 62, 40, 7, '#fff') + [56, 48, 40].map((y) => el(48, y, 27, 7, '#b86f2c') + el(48, y - 3, 27, 7, '#e9b264')).join('') + p('M34 36q14-6 28 0 2 14-4 14-4 0-4-8-10 4-16 0-6-1-4-6z', '#a3561a') + r(43, 28, 11, 7, 1.5, '#ffe58a') + extra
const soup = (s) => g(s ? '' : 'translate(12 18) scale(.75)', steam + p('M22 24h52l-6 46H28z', '#fff') + p('M25 40h46l-2 14H27z', '#da291c') + el(48, 24, 27, 7, '#ffd75e') + [38, 48, 58, 44, 53].map((x, i) => c(x, i < 3 ? 23 : 27, 2.2, '#f0a30a')).join(''))
const bottle = (color, label) => r(41, 3, 14, 8, 2, label) + p('M42 11h12v6q9 4 9 13v35q0 5-5 5H38q-5 0-5-5V30q0-9 9-13z', color) + r(33, 37, 30, 17, 0, label)
const box = (inner) => g('translate(0 -8)', inner) + p('M12 42h72l-6 28H18z', '#da291c') + p('M12 42h72l-1.4 6H13.4z', '#a81c12')
const bag = p('M24 14h48l4 56H20z', '#fbf7ef') + p('M37 14q0-10 11-10t11 10', 'none', 'stroke="#c9c1b3" stroke-width="4"') + r(23, 36, 51, 12, 0, '#ffc72c')
const half = (a, b) => g('translate(-6 14) scale(.8)', a) + g('translate(40 22) scale(.68)', b)

const cola = '#4a1f14'; const green = '#c9cf6a'; const tea = '#a94a1c'; const lemon = '#c9691f'
const milk = '#d3a677'; const honey = '#d98a1f'; const coffee = '#3c2318'; const latte = '#b98457'
const B = (layers, top) => () => burger(layers.split(' '), top)

const ART = {
  bigmac: B('lettuce beef mid lettuce cheese beef'), 'dbl-cheese': B('beef cheese beef cheese'), qp: B('cheese beef cheese'),
  'dbl-qp': B('cheese beef beef cheese'), 'spicy-qp': B('cheese beef cheese', 'spicy'), 'spicy-dbl-qp': B('cheese beef beef cheese', 'spicy'), mcdouble: B('beef cheese beef'), 'blt-angus': B('lettuce tomato bacon beef'),
  'mush-angus': B('mushroom cheese beef lettuce'), hamburger: B('beef'), cheeseburger: B('cheese beef'),
  mcchicken: B('sauce lettuce crispy'), 'spicy-thigh': B('sauce lettuce crispy', 'spicy'),
  cajun: B('lettuce sauce crispy', 'spicy'), smoky: B('bacon cheese crispy'), bbq: B('lettuce mushroom crispy'),
  'blt-grill': B('lettuce tomato bacon grilled'),
  fish: B('sauce fish cheese'), 'dbl-fish': B('sauce fish fish cheese'),
  'mentai-angus': B('roe salmon beef lettuce'), 'mentai-salmon': B('roe salmon salmon lettuce'), 'mentai-chicken': B('roe salmon crispy lettuce', 'spicy'),
  'big-arch': B('lettuce cheese beef cheese beef sauce'),
  'm-sausage-egg': B('egg beef cheese', 'muffin'), 'm-sausage': B('beef cheese', 'muffin'), 'm-mega': B('egg beef cheese beef cheese', 'muffin'),
  'm-muffin': B('ham egg cheese', 'muffin'), 'm-veg': B('lettuce tomato egg', 'muffin'), 'm-pork-egg': B('egg beef cheese'),
  'm-ham-egg': B('egg ham cheese'), 'm-cheese-egg': B('egg cheese'), 'm-bagel-mush': B('mushroom egg egg cheese', 'bagel'),
  'm-bagel-tomato': B('tomato egg egg lettuce', 'bagel'), 'm-bagel': B('sauce', 'bagel'),
  'm-chicken': B('sauce lettuce crispy'), 'm-fish': B('sauce fish cheese'), 'm-dbl-fish': B('sauce fish fish cheese'),
  nug4: () => nuggets(4), nug6: () => nuggets(6), nug10: () => nuggets(10), 'm-nug6': () => nuggets(6), 'm-nug10': () => nuggets(10),
  fried1: () => drum(48, 26, 0),
  fried2: () => drum(32, 26) + drum(62, 26, 25),
  'q-grill': () => salad('#b97840'), 'q-spicy': () => salad('#cf6a27'),
  'q-cod': () => salad('#e8b659'), quinoa: () => salad(), 'side-salad': () => salad(),
  'sweet-ball': () => [[26, 56], [48, 56], [70, 56], [37, 38], [59, 38], [48, 20]].map(([x, y], i) => c(x, y, 11, i % 2 ? '#a77bb8' : '#f0a63a') + el(x - 3, y - 4, 4, 2, '#ffffff66')).join(''),
  'blueberry-pie': () => pie('#5b4a9c'),
  croissant: () => croissant, cinnamon: () => cinnamon,
  shake: () => cup('#f6a9b8', 1, true, '#fff6e6'),
  'm-big': () => g('translate(-14 0)', pancakes()) + g('translate(28 6) scale(.9)', nugget(48, 30) + nugget(50, 48)),
  'm-pork-cake': () => g('translate(-12 0)', pancakes()) + el(74, 56, 16, 7, '#6b3a22'), 'm-cake': () => pancakes(),
  combo50: () => half(burger(['sauce', 'lettuce', 'crispy']), cup(cola)), combo69: () => half(burger(['beef', 'cheese', 'beef', 'cheese']), cup(lemon)),
  happy: () => half(burger(['beef']), cup(honey, 0)) + r(66, 4, 18, 22, 2, '#2e6fb0') + r(70, 9, 10, 3, 1, '#fff'), 'happy-nobook': () => half(burger(['beef']), cup(honey, 0)),
  'box-chicken': () => box(drum(28, 30) + drum(50, 26, 0) + drum(70, 30, 25)), 'box-chicken-s': () => box(drum(28, 30, -30, '#b84a1c') + drum(50, 26, 0, '#b84a1c') + drum(70, 30, 25, '#b84a1c')),
  'box-wing-s': () => box(wing(14, 26, '#c2541d') + wing(44, 26, '#c2541d') + wing(29, 12, '#c2541d')), 'box-wing': () => box(wing(14, 26, '#dc9a3a') + wing(44, 26, '#dc9a3a') + wing(29, 12, '#dc9a3a')),
  'box-nug20': () => box(g('translate(0 -10)', nuggets(6))), 'box-nug30': () => box(g('translate(0 -10)', nuggets(10))),
  'box-mix': () => box(drum(30, 26) + drum(48, 26, 0) + nugget(58, 32) + nugget(62, 18)), 'box-qp': () => box(g('translate(-4 8) scale(.6)', burger(['cheese', 'beef', 'cheese'])) + g('translate(40 8) scale(.6)', burger(['cheese', 'beef', 'cheese']))),
  'fries-s': () => fries(0), 'fries-m': () => fries(2), 'fries-l': () => fries(4),
  hash: () => g('rotate(-12 48 40)', r(16, 24, 64, 32, 15, '#dc9a3a') + [[30, 34], [44, 44], [58, 33], [68, 43], [36, 47]].map(([x, y]) => el(x, y, 4, 1.8, '#f3c871')).join('')),
  'wing-s6': () => [[8, 40], [36, 42], [60, 38], [20, 18], [48, 16], [34, 0]].map(([x, y]) => wing(x, y, '#c2541d')).join(''),
  'wing-s': () => wing(14, 12, '#c2541d') + wing(40, 38, '#c2541d'), wing: () => wing(14, 12, '#dc9a3a') + wing(40, 38, '#dc9a3a'),
  fruit: () => p('M22 12h52l-3 58H25z', '#e4f0df') + c(40, 40, 12, '#d8392b') + p('M52 58a14 14 0 1 1 14-20z', '#f6d7a0') + r(22, 12, 52, 7, 1, '#6fae3c'),
  'soup-s': () => soup(0), 'soup-l': () => soup(1), cone: () => cone(false), 'cone-l': () => cone(true),
  oreo: () => flurry(1), oreo2: () => flurry(2), 'apple-pie': () => pie('#f4c95d'),
  'tea-hot': () => hot('#c9691f'), 'milktea-hot': () => hot(milk), 'milktea-ice': () => cup(milk), 'honey-tea': () => cup(honey, 2),
  'honey-milk': () => cup('#e3b56e', 2), 'caramel-milk': () => cup(milk, 2, true, '#a8641f'),
  milk: () => p('M34 22l6-14h18l6 14v48H34z', '#fff') + p('M34 22h30v5H34z', '#c9d9e6') + r(34, 40, 30, 14, 0, '#2e6fb0'),
  oj: () => bottle('#f79a1e', '#fff3d6'), water: () => bottle('#cfe8f3', '#4a90b8'),
  americano: () => hot('#7a4a2b'), 'americano-g': () => hot('#ffc72c'), 'americano-gl': () => cup(coffee, 2, true, '#ffc72c'), latte: () => hot(latte), 'latte-l': () => cup(latte, 2, false, '#fff6e6'), 'latte-g': () => cup(latte, 1, false, '#ffc72c'),
  'capp-hot': () => hot('#e6c9a0'), 'capp-ice': () => cup(coffee, 1, true, '#fff6e6'),
  'add-vip': () => r(12, 14, 72, 46, 6, '#27251f') + r(12, 24, 72, 8, 0, '#ffc72c') + r(20, 42, 26, 5, 2, '#fff') + c(70, 47, 7, '#da291c'),
  'add-sauce': () => p('M20 28h56l-6 34H26z', '#fff') + el(48, 28, 28, 9, '#e9e3d8') + el(48, 28, 23, 6.5, '#c2541d'), 'add-bag': () => bag,
}
ART['add-ball'] = ART['sweet-ball']
ART['corn-cup'] = () => p('M24 30h48l-6 40H30z', '#fff') + p('M26 44h44l-2 13H28z', '#6fae3c') + el(48, 30, 24, 9, '#ffc72c') + [34, 42, 50, 58, 38, 47, 56, 63].map((x, i) => c(x, i < 4 ? 27 : 32, 3, '#f0a30a')).join('')
ART['apple-juice'] = () => p('M56 14l5-12h8v3h-6l-4 10z', '#fff') + r(30, 14, 36, 56, 3, '#8dbb3f') + r(30, 14, 36, 8, 3, '#6f9a2c') + c(48, 46, 11, '#d8392b') + p('M48 36q1-6 6-7', 'none', 'stroke="#5b3a1c" stroke-width="2.5" stroke-linecap="round"')
for (const [id, color] of Object.entries({ cola, zero: '#1f1a1a', sprite: '#d8ecd2', lemon, black: tea, green }))
  for (const [suffix, size] of [['s', 0], ['m', 1]]) ART[`${id}-${suffix}`] = () => cup(color, size)

export const hasArt = (id) => id in ART
export const artFor = (id) => ART[id]?.() ?? ''
