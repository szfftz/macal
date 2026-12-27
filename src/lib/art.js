// 自繪餐點插圖，每樣餐點都有表情。每張 viewBox 0 0 96 72，回傳 SVG 內容字串（全為靜態資料）。
const r = (x, y, w, h, rx, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const c = (x, y, rad, fill) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}"/>`
const el = (x, y, a, b, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" ${extra}/>`
const g = (t, s) => `<g transform="${t}">${s}</g>`

const LAYERS = {
  beef: [8, () => r(20, 0, 56, 8, 4, '#8a5236') + r(24, 1.5, 48, 1.6, .8, '#a96c4c')],
  crispy: [9, () => p('M18 5q4-6 9-3q6-4 11 0q6-4 11 0q6-3 11 0q9-3 18 3q2 5-5 4H23q-6 0-5-4z', '#e59c3c')],
  grilled: [8, () => r(19, 0, 58, 8, 4, '#c98a4e') + [30, 44, 58].map((x) => r(x, 1, 3, 6, 1, '#8a5426')).join('')],
  fish: [10, () => r(24, 0, 48, 10, 3, '#e3a23c')],
  salmon: [7, () => r(21, 0, 54, 7, 3, '#f28a6a')],
  cheese: [3, () => p('M18 0h60v3l-10 0-6 6-6-6H18z', '#ffc72c')],
  lettuce: [5, () => p('M15 2q5-3 9 0t9 0 9 0 9 0 9 0 9 0 9 0q4 4-2 5-4 2-8 0-5 2-9 0-5 2-9 0-5 2-9 0-5 2-9 0-6 1-8-1-3-2 0-4z', '#83c04e')],
  tomato: [4, () => r(20, 0, 56, 4, 2, '#ee6352')],
  bacon: [4, () => p('M17 1q8-3 15 1t16 0 15 0 16 0v3q-8 3-16 0t-15 0-16 0-15 0z', '#c9594a')],
  mushroom: [5, () => [26, 40, 54, 68].map((x) => el(x, 3, 7, 3, '#a58463')).join('')],
  egg: [5, () => r(16, 0, 64, 5, 2.5, '#fff6df') + r(36, 0, 22, 5, 2.5, '#ffb81c')],
  ham: [4, () => r(18, 0, 60, 4, 2, '#ee9a94')],
  sauce: [3, () => r(19, 0, 58, 3, 1.5, '#fff0c9')],
  roe: [4, () => r(19, 0, 58, 4, 2, '#ff9d7d') + [26, 36, 46, 56, 66].map((x) => c(x, 2, 1.3, '#d9482f')).join('')],
  mid: [7, () => r(18, 0, 60, 7, 3, '#dfa04f')],
}
// ---------- 表情 ----------
const INK = '#4a2a1d'
const line = (d, w = 1.7) => p(d, 'none', `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`)
const eye = (x) => el(x, 0, 2, 2.6, INK) + c(x + 0.7, -1, 0.8, '#fff')
const arc = (x) => line(`M${x - 2.6} 1q2.6-4 5.2 0`)
const smile = line('M-2.8 3.6q2.8 3 5.6 0')
const laugh = p('M-3.4 3h6.8q-.4 5-3.4 5t-3.4-5z', '#9c2f2a') + el(0, 6.6, 1.7, 1.1, '#ff9a94')
const MOODS = {
  smile: eye(-7) + eye(7) + smile,
  laugh: eye(-7) + eye(7) + laugh,
  happy: arc(-7) + arc(7) + laugh,
  wink: eye(-7) + arc(7) + smile,
  cat: eye(-7) + eye(7) + line('M-4 3.4q2 2.6 4 0q2 2.6 4 0'),
  hot: line('M-9-2l4 2-4 2M9-2l-4 2 4 2') + laugh, // 辣到瞇眼
}
const CALM = ['smile', 'laugh', 'happy', 'wink', 'cat']
let mood = 'smile' // 由 artFor 依品項決定，同一項每次都一樣
const face = (x, y, k = 1, m = mood) => g(`translate(${x} ${y}) scale(${k})`, el(-12, 3.6, 3, 1.9, '#ff8a80aa') + el(12, 3.6, 3, 1.9, '#ff8a80aa') + MOODS[m])
const friends = (i) => CALM[(CALM.indexOf(mood) + i) % CALM.length] // 一群的時候表情不同
const shine = (x, y, a, b, turn = 0) => g(`rotate(${turn} ${x} ${y})`, el(x, y, a, b, '#ffffff70'))
const soft = 'stroke="#e5d8c4" stroke-width="1.4" stroke-linejoin="round"' // 白色容器的柔邊
// 直接畫在有顏色的底上：深色底用奶油色線條，淺色底用一般表情
const isDark = (hex) => { const [r1, g1, b1] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r1 * 0.3 + g1 * 0.59 + b1 * 0.11 < 118 }
const faceOn = (bg, x, y, k = 1) => (isDark(bg) ? face(x, y, k).replaceAll('"#fff"', `"${bg}"`).replaceAll(INK, '#fff3df') : face(x, y, k))
const CORAL = '#f0705c'

// ---------- 餐點 ----------
const TOPS = {
  bun: [27, '#eba750', '#dd943d', 'M14 24q0-24 34-24t34 24q0 3-4 3H18q-4 0-4-3z', 16],
  spicy: [27, '#e8984a', '#d6853a', 'M14 24q0-24 34-24t34 24q0 3-4 3H18q-4 0-4-3z', 16],
  muffin: [20, '#f6dfb4', '#ebcb95', 'M15 16q0-16 15-16h36q15 0 15 16 0 4-5 4H20q-5 0-5-4z', 9.5],
  bagel: [20, '#d18a45', '#bd7734', 'M14 16q0-16 20-16h28q20 0 20 16 0 4-5 4H19q-5 0-5-4z', 9.5],
}
function burger(layers, top = 'bun') {
  const [h, color, base, d, faceY] = TOPS[top]
  const total = h + layers.reduce((s, l) => s + LAYERS[l][0], 0) + 11
  const k = Math.min(1, 67 / total)
  let y = h
  let stack = ''
  for (const l of layers) { stack += g(`translate(0 ${y})`, LAYERS[l][1]()); y += LAYERS[l][0] }
  let out = p(`M16 ${y - 1}h64v4q0 8-9 8H25q-9 0-9-8z`, base) + stack + p(d, color) + shine(27, h * 0.4, 5, 2.4, -38)
  if (top === 'bun') out += [[38, 6, -20], [48, 3.6, 0], [58, 6, 20]].map(([x, yy, a]) => g(`rotate(${a} ${x} ${yy})`, el(x, yy, 2.2, 1.3, '#fff3d6'))).join('')
  if (top === 'spicy') out += p('M43 7q4-6 11-4-2 7-11 4z', '#e2402f') + line('M53.5 3q2-1 2.5-2.6', 1.4)
  out += face(48, faceY, 1, top === 'spicy' ? 'hot' : mood)
  return g(`translate(${48 * (1 - k)} ${69 - total * k}) scale(${k})`, out)
}

const nugget = (x, y, i = 0) => p(`M${x} ${y + 7}q-1-9 8-9 11-1 11 7 1 9-8 9-11 1-11-7z`, '#eeb04c') + shine(x + 5.5, y + 0.6, 2.6, 1.1, -15) + face(x + 9.5, y + 5.6, 0.52, friends(i))
function nuggets(n) {
  const rows = n > 6 ? [4, 3, 3] : n > 4 ? [3, 3] : [2, 2]
  const [w, h] = n > 6 ? [21, 18] : [22, 20]
  const k = n === 4 ? 1.3 : n === 6 ? 1.15 : 1
  let i = 0
  const all = rows.map((q, row) => Array.from({ length: q }, (_, j) => nugget(48 - (q * w) / 2 + j * w + 1, 54 - h * row, i++)).join('')).reverse().join('')
  return g(`translate(${48 * (1 - k)} ${70 * (1 - k)}) scale(${k})`, all)
}
const drum = (x, y, a = -30, color = '#dd9238', i = 0) => g(`translate(${x} ${y}) rotate(${a})`,
  p('M-4 12v17q-7 0-6.5 6 2 6 10.5 2.5 8.5 3.5 10.5-2.5 .5-6-6.5-6V12z', '#ffffff', 'stroke="#b98d5e" stroke-width="2" stroke-linejoin="round"') + p('M-16 0q0-19 16.5-19t16.5 19q-1 15-11 22-5.5 2-11 0-10-7-11-22z', color) + shine(-8, -9, 4, 2.2, -40) + g(`rotate(${-a})`, face(0, -1, 0.82, friends(i))))
const wing = (x, y, color, i = 0) => g(`translate(${x} ${y})`, p('M-2 15Q-4-1 12 0q9 1 12 10 8-9 16-5 6 6-3 12-10 9-20 7Q0 27-2 15z', color) + shine(5, 5, 3, 1.5, -35) + face(10.5, 12, 0.62, friends(i)))
function fries(size) {
  const n = size + 5; const w = 28 + size * 5; const x = 48 - w / 2
  const sticks = Array.from({ length: n }, (_, i) => r(x + 1 + i * ((w - 8) / (n - 1)), 11 + ((i * 7) % 11) - size * 1.4, 6, 40, 2.4, i % 2 ? '#ffd45e' : '#f7bf3a')).join('')
  // 小薯是白色紙袋，中薯和大薯是紅色紙盒
  if (!size) return sticks + p('M31 33q17 5 34 0l3 34q.2 3-3 3H31q-3.2 0-3-3z', '#fffdf8', soft) + p('M28.5 62h39l.5 5q.2 3-3 3H31q-3.2 0-3-3z', CORAL) + face(48, 49, 0.95)
  const body = `M${x - 3} 34q${w / 2 + 3} 11 ${w + 6} 0l-4 32q-.5 4-4 4H${x + 5}q-3.5 0-4-4z`
  return sticks + p(body, CORAL) + p(`M${x - 3} 34q${w / 2 + 3} 11 ${w + 6} 0l-.6 5q-${w / 2 + 2.4} 11-${w + 4.8} 0z`, '#ffe3da') + face(48, 53, 0.95)
}
function cup(color, size = 1, straw = true, foam = '') {
  const s = [0.8, 0.94, 1.02][size]
  return g(`translate(${48 * (1 - s)} ${70 * (1 - s)}) scale(${s})`,
    (straw ? line('M53 14l3-10h7', 3.6).replace(INK, CORAL) : '') + p('M30 18h36l-4 47q-.5 5-5 5H39q-4.5 0-5-5z', '#f2f7f8', soft) + p('M32 27h32l-3.2 36q-.4 4-4 4H39.2q-3.6 0-4-4z', color) + (foam ? p('M32 27h32l-.7 7q-4 4-8 0-4 4-8 0-4 4-8 0-4 3-6.7 0z', foam) : r(37, 30, 7, 7, 2, '#ffffff50') + r(52, 31, 6, 6, 2, '#ffffff50')) + r(27, 12, 42, 7.5, 3.7, '#fff') + r(29, 18.5, 38, 1.6, 0.8, '#d9d3c8') + faceOn(color, 48, 47, 0.95))
}
const steam = p('M40 11q-4-4 0-8M48 9q-4-4 0-8M56 11q-4-4 0-8', 'none', 'stroke="#cfc6b8" stroke-width="2.4" stroke-linecap="round"')
const hot = (band) => steam + p('M29 21h38l-4 44q-.5 5-5 5H38q-4.5 0-5-5z', '#fffdf8', soft) + p('M30.6 34h34.8l-2.2 25H32.8z', band) + r(26, 15, 44, 7.5, 3.7, '#8a5f48') + shine(36, 18, 5, 1.2) + faceOn(band, 48, 44.5, 1)
const swirl = p('M33 38q-7-9 4-13-2-9 7-10 0-7 5-12 1 7 6 11 8 3 4 11 10 4 4 13-15 6-30 0z', '#fffdf6', soft) + p('M57 26q3 2 3 5M37 27q-2 1-3 4', 'none', 'stroke="#eadfca" stroke-width="2" stroke-linecap="round"')
const cone = (big) => g(big ? '' : 'translate(10 15) scale(.79)', p('M33 36h30l-3 9-7 23q-1 2-3 2h-4q-2 0-3-2l-7-23z', '#e8ae62') + p('M37 45h22M40 54h16M43 45l4 24M53 45l-4 24', 'none', 'stroke="#cf8f45" stroke-width="1.6" stroke-linecap="round"') + swirl + face(48, 27.5, 0.8))
// 冰炫風：白色紙杯，冰淇淋拌滿餅乾碎，插一支長湯匙
const crumb = (x, y, k = 1, a = 0) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, p('M-3-1.5l3-1.5 3.2 1.2-.6 3-3.4 1z', '#3f302a'))
const flurry = (bits) => g('rotate(12 62 16)', r(60, 0, 5, 30, 2.5, '#e9dfcf', soft))
  + p('M23 31q-3-9 7-12 1-8 11-8 7-6 14 0 10-1 12 8 9 3 6 12z', '#fff3d9', 'stroke="#e8d5b0" stroke-width="1.4" stroke-linejoin="round"')
  + p('M30 24q8 5 18 1M44 15q8 4 15 1', 'none', 'stroke="#ecd9b4" stroke-width="2" stroke-linecap="round"')
  + [[31, 27, 1, 10], [38, 18, 1.1, 50], [47, 27, 1.2, -20], [54, 19, 1, 80], [62, 27, 1.1, 30], [46, 12, 0.9, 0], [39, 27, 0.7, 70], [55, 28, 0.7, 120], [66, 22, 0.8, 0], [30, 21, 0.7, 0]].map((b) => crumb(...b)).join('')
  + (bits === 2 ? g('rotate(-14 40 13)', el(40, 14, 9.5, 6.5, '#2f2420') + el(40, 12.5, 9.5, 6.5, '#4a3830') + el(40, 12.5, 6, 3.8, '#5d483e')) : '')
  + p('M25 33h46l-5 33q-.6 4-5 4H35q-4.4 0-5-4z', '#ffffff', soft) + r(22, 29.5, 52, 6, 3, '#ffffff', soft) + face(48, 51, 1)
const pie = (fill) => g('rotate(-20 48 42)', r(12, 28, 72, 29, 11, '#eba750') + p('M23 34v17M73 34v17', 'none', 'stroke="#c77f30" stroke-width="3" stroke-linecap="round"') + el(13.5, 42.5, 4.5, 8.5, fill) + shine(40, 32.5, 8, 1.6) + face(48, 42, 1))
const croissant = p('M8 58q0-34 40-40 40 6 40 40 0 6-7 5-7-2-11-10-22-14-44 0-4 8-11 10-7 1-7-5z', '#eba750') + p('M25 30q0 10 5 19M71 30q0 10-5 19', 'none', 'stroke="#c77f30" stroke-width="3" stroke-linecap="round"') + shine(38, 23.5, 6, 1.8, -14) + face(48, 34, 0.98)
const cinnamon = c(48, 41, 29, '#e3a04e') + c(48, 41, 23.5, '#b86f2c') + c(48, 41, 20.5, '#f0bb70') + p('M21 32q3-19 27-20t27 20q-3 7-7 1-4 8-9 0-4-7-11-7t-11 7q-5 8-9 0-4 6-7-1z', '#fffaf0') + face(48, 43, 0.98)
const salad = (top) => p('M18 36q-4-12 9-13 2-10 14-8 7-8 15 0 12-3 14 8 12 1 8 13z', '#83c04e') + p('M27 32q6-9 13-3M52 27q7-6 14 2', 'none', 'stroke="#b4dc7d" stroke-width="3" stroke-linecap="round"') + c(32, 29, 5.5, '#ee6352') + c(66, 31, 5.5, '#ee6352') + shine(30.5, 27, 1.6, 1) + (top ? [41, 50, 59].map((x, i) => g(`rotate(-18 ${x} 24)`, r(x - 4, 15 + i, 8, 19, 3.8, top))).join('') : c(49, 25, 5, '#ffd45e')) + p('M11 35h74q-1 35-26 35H37Q12 70 11 35z', '#fffdf8', soft) + p('M11 35h74l-.6 5H11.6z', '#ffd9d0') + face(48, 52, 1.05)
const pancakes = () => el(48, 64, 40, 6, '#fffdf8', soft) + [57, 48, 39].map((y) => r(20, y - 6, 56, 11, 5.5, '#d08a3f') + r(20, y - 7, 56, 9, 4.5, '#f2bf74')).join('') + p('M25 33q23-9 46 0 3 9-3 9-4 0-5-5-15 4-30 0-1 8-5 8-6 0-3-12z', '#b3672a') + r(42, 23, 13, 8, 2.5, '#ffe58a') + shine(46, 25, 2.5, 1) + face(48, 50, 0.98)
const soup = (s) => g(s ? '' : 'translate(11 16) scale(.77)', steam + p('M20 25h56l-6 40q-.7 5-6 5H32q-5.3 0-6-5z', '#fffdf8', soft) + el(48, 25, 28.5, 7.5, '#ffe07a') + [38, 48, 58, 44, 53].map((x, i) => c(x, i < 3 ? 23.5 : 28, 2.4, '#f7b32b')).join('') + face(48, 46, 1.05))
const bottle = (color, label) => r(40, 2, 16, 9, 3, label) + p('M42 11h12v5q10 4 10 14v34q0 6-6 6H38q-6 0-6-6V30q0-10 10-14z', color) + shine(37, 28, 1.8, 5) + r(32, 54, 32, 7, 0, label) + faceOn(color, 48, 41, 0.95)
// 分享盒：白色提把紙盒＋實際包數的大薯，前面照實際份數畫餐點
const carton = p('M27 18V8q0-5 5-5h28q5 0 5 5v10z', '#fffdf8', soft) + r(36, 7.5, 20, 5, 2.5, '#ecdfc9')
  + p('M70 32l12-3v33q0 3-3 4l-9 3z', '#ece2d2', soft) + p('M66 16l16 13-12 3z', '#e4d8c5', soft)
  + p('M11 32l10-16h45l4 16z', '#f7f0e4', soft) + p('M10 32h60v37H14q-4 0-4-4z', '#fffdf8', soft)
const box = (packs, food, k = 0.66) => g(`translate(-2 -1) scale(${k})`, carton + face(40, 45, 1.15))
  + (packs === 2 ? [39, 59] : [44]).map((x) => g(`translate(${x} 4) scale(.52)`, fries(4))).join('') + food
// 一排排的小份餐點：總數、每排幾個、間距、排高、最下排 y
const lineup = (total, perRow, dx, dy, y, draw) => {
  const rows = Math.ceil(total / perRow)
  return Array.from({ length: total }, (_, i) => {
    const row = Math.floor(i / perRow); const n = Math.min(perRow, total - row * perRow)
    return draw(48 + (i % perRow - (n - 1) / 2) * dx, y - (rows - 1 - row) * dy, i)
  }).join('')
}
const bite = (x, y) => g(`translate(${x} ${y}) scale(.46)`, p('M-10 1q-1-9 8-9 11-1 11 7 1 9-8 9-11 1-11-7z', '#eeb04c', 'stroke="#fff6e6" stroke-width="2"') + shine(-4, -4, 3, 1.4, -15))
const bites = (n, y = 66) => lineup(n, 10, 9.3, 8.3, y, bite)
const drums = (color, y = 51, k = 0.44) => lineup(6, 6, 15.2, 0, y, (x, yy, i) => g(`translate(${x} ${yy}) scale(${k})`, drum(0, 0, 0, color, i)))
const wings = (color) => lineup(12, 6, 15.4, 11.5, 59, (x, y, i) => g(`translate(${x - 6.5} ${y}) scale(.34)`, wing(0, 0, color, i)))
const bag = p('M37 16q0-11 11-11t11 11', 'none', 'stroke="#d8cbb6" stroke-width="4" stroke-linecap="round"') + p('M23 16h50l4 50q0 4-4 4H23q-4 0-4-4z', '#fffdf8', soft) + p('M20.8 56h54.4l1 10q0 4-3 4H23q-4 0-3.2-4z', '#ffe08a') + face(48, 38, 1.15)
const half = (a, b) => g('translate(-6 14) scale(.8)', a) + g('translate(40 22) scale(.68)', b)

const cola = '#6b3424'; const green = '#c9cf6a'; const tea = '#a94a1c'; const lemon = '#c9691f'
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
  fried2: () => drum(30, 27, 20) + drum(66, 27, -20, undefined, 1),
  'q-grill': () => salad('#b97840'), 'q-spicy': () => salad('#cf6a27'),
  'q-cod': () => salad('#e8b659'), quinoa: () => salad(), 'side-salad': () => salad(),
  'sweet-ball': () => [[24, 57], [48, 57], [72, 57], [36, 37], [60, 37], [48, 17]].map(([x, y], i) => c(x, y, 12, i % 2 ? '#b893d6' : '#f7b955') + shine(x - 4, y - 7, 3, 1.5, -25) + face(x, y, 0.66, friends(i))).join(''),
  'blueberry-pie': () => pie('#5b4a9c'),
  croissant: () => croissant, cinnamon: () => cinnamon,
  shake: () => cup('#f6a9b8', 1, true, '#fff6e6'),
  'm-big': () => g('translate(-14 0)', pancakes()) + g('translate(20 6) scale(1)', nugget(54, 26, 1) + nugget(55, 47, 2)),
  'm-pork-cake': () => g('translate(-12 0)', pancakes()) + el(75, 58, 17, 8, '#8a5236') + shine(69, 54, 5, 1.5), 'm-cake': () => pancakes(),
  combo50: () => half(burger(['sauce', 'lettuce', 'crispy']), cup(cola)), combo69: () => half(burger(['beef', 'cheese', 'beef', 'cheese']), cup(lemon)),
  happy: () => half(burger(['beef']), cup(honey, 0)) + g('rotate(8 76 15)', r(65, 3, 22, 25, 3, '#6aa9dc') + r(65, 3, 4, 25, 2, '#4b8bc0') + face(77.5, 14, 0.55, 'happy')), 'happy-nobook': () => half(burger(['beef']), cup(honey, 0)),
  'box-chicken': () => box(2, drums()), 'box-chicken-s': () => box(2, drums('#d5622f')),
  'box-wing-s': () => box(1, wings('#d5622f')),
  'box-nug20': () => box(1, bites(20)), 'box-nug30': () => box(1, bites(30)),
  'box-mix': () => box(2, drums(undefined, 44, 0.38) + bites(10, 67), 0.54),
  'fries-s': () => fries(0), 'fries-m': () => fries(2), 'fries-l': () => fries(4),
  hash: () => g('rotate(-8 48 42)', r(12, 22, 72, 40, 18, '#eba94a') + [[26, 32], [70, 32], [24, 50], [72, 51], [48, 28], [40, 56], [58, 56]].map(([x, y]) => el(x, y, 4, 1.7, '#f8d083')).join('') + face(48, 41, 1.2)),
  'wing-s6': () => g('translate(4 2) scale(.9)', [[34, 0], [10, 20], [54, 20], [0, 46], [30, 48], [60, 46]].map(([x, y], i) => wing(x, y, '#d5622f', i)).join('')),
  'wing-s': () => g('translate(-10 -10) scale(1.2)', wing(16, 10, '#d5622f') + wing(40, 38, '#d5622f', 1)), wing: () => g('translate(-10 -10) scale(1.2)', wing(16, 10, '#e9ab4a') + wing(40, 38, '#e9ab4a', 1)),
  fruit: () => p('M20 10h56l-3 56q0 4-4 4H27q-4 0-4-4z', '#eaf6e2', soft) + r(20, 8, 56, 8, 3, '#83c04e') + p('M48 30q-6-4-12 0-7 5-3 16 4 10 10 9 5 1 10-9 3-12-5-16z', '#ee6352') + line('M43 29q0-4 3-6', 2) + face(42.5, 41, 0.62) + p('M52 60q-2-14 14-18 4 14-6 19-5 2-8-1z', '#ffe9b8') + p('M66 42q4 14-6 19', 'none', 'stroke="#ee6352" stroke-width="3" stroke-linecap="round"'),
  'soup-s': () => soup(0), 'soup-l': () => soup(1), cone: () => cone(false), 'cone-l': () => cone(true),
  oreo: () => flurry(1), oreo2: () => flurry(2), 'apple-pie': () => pie('#f4c95d'),
  'tea-hot': () => hot('#c9691f'), 'milktea-hot': () => hot(milk), 'milktea-ice': () => cup(milk), 'honey-tea': () => cup(honey, 2),
  'honey-milk': () => cup('#e3b56e', 2), 'caramel-milk': () => cup(milk, 2, true, '#a8641f'),
  milk: () => p('M31 24l6-14h22l6 14v42q0 4-4 4H35q-4 0-4-4z', '#fffdf8', soft) + r(36, 4, 24, 8, 3, '#8fc3ea') + p('M31 24h34v6H31z', '#cfe5f6') + p('M31 58q9-5 17 0t17 0v8q0 4-4 4H35q-4 0-4-4z', '#8fc3ea') + face(48, 43, 1),
  oj: () => bottle('#f9a83a', '#83c04e'), water: () => bottle('#cfe8f3', '#4a90b8'),
  americano: () => hot('#7a4a2b'), 'americano-g': () => hot('#ffc72c'), 'americano-gl': () => cup(coffee, 2, true, '#ffc72c'), latte: () => hot(latte), 'latte-l': () => cup(latte, 2, false, '#fff6e6'), 'latte-g': () => cup(latte, 1, false, '#ffc72c'),
  'capp-hot': () => hot('#e6c9a0'), 'capp-ice': () => cup(coffee, 1, true, '#fff6e6'),
  'add-vip': () => g('rotate(-5 48 40)', r(10, 14, 76, 50, 9, '#5a4a6b') + r(10, 23, 76, 8, 0, '#ffd45e') + r(18, 48, 24, 5, 2.5, '#ffffff90') + r(18, 40, 16, 4, 2, '#ffffff60') + faceOn('#5a4a6b', 65, 46, 0.95)),
  'add-sauce': () => p('M17 28h62l-6 37q-1 5-6 5H29q-5 0-6-5z', '#fffdf8', soft) + el(48, 28, 31, 10, '#f0e6d6') + el(48, 28, 25.5, 7, '#e2703c') + shine(39, 26, 6, 1.5) + face(48, 52, 1.1), 'add-bag': () => bag,
}
ART['add-ball'] = ART['sweet-ball']
// 介面用圖示
ART['sweet-card'] = () => g('rotate(-5 48 40)', r(10, 13, 76, 52, 9, '#ff9d8f') + p('M10 50q19-9 38 0t38 0v6q0 9-9 9H19q-9 0-9-9z', '#ffd45e') + p('M73 21q3-4 6 0 2 4-6 9-8-5-6-9 3-4 6 0z', '#fffaf0') + r(17, 21, 20, 5, 2.5, '#ffffffa0') + face(48, 39, 1.25))
ART.piggy = () => r(28, 56, 9, 13, 4, '#f08fa0') + r(58, 56, 9, 13, 4, '#f08fa0') + p('M78 38q9 0 8-8', 'none', 'stroke="#f08fa0" stroke-width="3.5" stroke-linecap="round"') + el(47, 42, 33, 23, '#ffb3bf') + p('M24 26l2-13 13 8z', '#f08fa0') + p('M58 20l11-7 2 13z', '#f08fa0') + c(48, 10, 8, '#ffd45e') + c(48, 10, 4.5, '#f7bf3a') + r(39, 19, 18, 3, 1.5, '#c9687a') + g('translate(46 39)', el(-15, 5, 3.6, 2.2, '#ff7f90aa') + el(15, 5, 3.6, 2.2, '#ff7f90aa') + eye(-10) + eye(10) + el(0, 6, 7, 5, '#f08fa0') + el(-2.4, 6, 1.2, 1.8, '#c9687a') + el(2.4, 6, 1.2, 1.8, '#c9687a'))
ART['corn-cup'] = () => p('M22 32h52l-6 34q-1 4-5 4H33q-4 0-5-4z', '#bfe08c') + el(48, 31, 26, 10, '#ffd45e') + [32, 41, 50, 59, 36, 46, 55, 64].map((x, i) => c(x, i < 4 ? 26 : 32, 4, i % 2 ? '#f7bf3a' : '#ffe07a')).join('') + face(48, 53, 1)
ART.patty = () => el(48, 44, 38, 20, '#6f4029') + el(48, 38, 38, 20, '#8a5236') + shine(32, 27, 9, 3, -14) + face(48, 39, 1.15)
// APP 圖示：自繪的紅色方塊配薯條，不用官方標誌
ART['app-icon'] = () => r(15, 3, 66, 66, 16, '#da291c') + [30, 38, 46, 54, 61].map((x, i) => r(x, [17, 12, 15, 11, 18][i], 6, 30, 2.4, i % 2 ? '#ffd45e' : '#ffc72c')).join('') + p('M27 33q21 9 42 0l-3 25q-.5 4-4 4H34q-3.5 0-4-4z', '#fffdf8') + face(48, 48, 0.95)
ART['apple-juice'] = () => line('M56 14l4-10h7', 3.4).replace(INK, CORAL) + r(28, 14, 40, 56, 6, '#b5d96a') + r(28, 14, 40, 9, 4, '#83c04e') + c(48, 47, 15, '#ee6352') + line('M48 33q1-5 5-6', 2) + shine(40, 39, 3, 1.6, -35) + face(48, 47, 0.85)
for (const [id, color] of Object.entries({ cola, zero: '#45393b', sprite: '#cdeccb', lemon, black: tea, green }))
  for (const [suffix, size] of [['s', 0], ['m', 1]]) ART[`${id}-${suffix}`] = () => cup(color, size)

export const hasArt = (id) => id in ART
const cache = new Map()
export function artFor(id) {
  if (!hasArt(id)) return ''
  if (!cache.has(id)) cache.set(id, draw(id))
  return cache.get(id)
}
function draw(id) {
  mood = CALM[[...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7) % CALM.length]
  return el(48, 70, 30, 1.8, '#7a5a3a26') + ART[id]()
}
