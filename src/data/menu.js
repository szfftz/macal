// 台灣麥當勞門市價（新台幣）。整理日期 2026-12-28，非官方資料。
// 交叉比對 baliman.tw（12/22）、matis.cc（12/19）、sekainomys.com（12/27）、money101.com.tw（12/3）、
// cashfeel.com.tw（12/16）、cpok.tw/29621（12/17）、cpok.tw/69899（5/27 調價）、dailydietitian.com.tw（12/28）。採多數一致的數字；只有單一來源或仍有出入的標 unsure。
// 供應期間、配餐與分享盒內容、1+1 品項、兒童餐加價另以官網 mcdonalds.com/tw 核對（12/28）；官網多半不列單點價。
// 熱卡布奇諾：2026/3 甜心卡價目 58 元，5/27 官方公告調升 3 元，故採 61（cpok 同）；baliman 等列 80，疑為冰的 77 加 3，標 unsure。
// 2026-09-02 停售與 11/24 結束的限定品項已移除。
export const DATA_DATE = '2026-12-28'

export const CATEGORIES = [
  { id: 'beef', name: '牛肉堡', period: 'day' },
  { id: 'chicken', name: '雞肉．魚堡', period: 'day' },
  { id: 'breakfast', name: '早餐', period: 'morning' },
  { id: 'sweet', name: '甜心卡', period: 'all' }, // 內容取自 SWEET_CARD，不是品項的 cat
  { id: 'vip', name: '得來速 VIP 卡', period: 'all' }, // 只放 add-vip，勾了才出現
  { id: 'salad', name: '沙拉', period: 'day' },
  { id: 'limited', name: '期間限定', period: 'day' },
  { id: 'combo', name: '1+1 星級點', period: 'day' },
  { id: 'kids', name: '兒童餐', period: 'day' },
  { id: 'share', name: '分享盒', period: 'day' },
  { id: 'side', name: '點心．炸物', period: 'all' },
  { id: 'dessert', name: '冰品．甜點', period: 'all' },
  { id: 'drink', name: '飲料', period: 'all' },
  { id: 'coffee', name: '咖啡', period: 'all' },
  { id: 'addon', name: '加購', period: 'all' },
]

// 超值全餐：主餐單點價 + surcharge
export const DAY_TIERS = [
  { id: 'A', name: '經典配餐', surcharge: 70, contents: '中薯＋飲料', items: ['fries-m'], fries: true, drink: true },
  { id: 'B', name: '清爽配餐', surcharge: 75, contents: '四季沙拉＋飲料', items: ['side-salad'], drink: true },
  { id: 'C', name: '勁脆配餐', surcharge: 89, contents: '麥脆雞腿 1 塊＋飲料', items: ['fried1'], drink: true },
  { id: 'D', name: '炫冰配餐', surcharge: 104, contents: 'OREO 冰炫風＋小薯＋飲料', items: ['oreo', 'fries-s'], drink: true },
  { id: 'E', name: '豪吃配餐', surcharge: 104, contents: '6 塊雞塊＋小薯＋飲料', items: ['nug6', 'fries-s'], drink: true },
]
export const MORNING_TIERS = [
  { id: 'MA', name: '雞塊配餐', surcharge: 65, contents: '4 塊雞塊＋飲料', items: ['nug4'], drink: true },
  { id: 'MB', name: '薯餅配餐', surcharge: 45, contents: '薯餅＋飲料', items: ['hash'], drink: true },
  { id: 'MC', name: '美式咖啡配餐', surcharge: 35, contents: '美式咖啡', items: ['americano'] },
  { id: 'MD', name: '指定飲料配餐', surcharge: 25, contents: '飲料', items: [], drink: true },
]
export const SET_DRINK_CREDIT = 38 // 套餐內含飲料的額度，超過補差價、不足不退
export const SET_DRINK_UPGRADE = { americano: 10, 'americano-g': 20, 'americano-gl': 30 } // 固定加價，不用差額算
export const LARGE_FRIES_UPGRADE = { price: 16 } // 只有經典配餐的中薯能升級

const m = (id, name, price, cat, extra = {}) => ({ id, name, price, cat, ...extra })
const day = (id, name, price, cat, extra) => m(id, name, price, cat, { set: 'day', ...extra })
const am = (id, name, price, extra) => m(id, name, price, 'breakfast', { set: 'morning', time: 'morning', ...extra })
const UNTIL = '2027-01-19'

export const ITEMS = [
  day('bigmac', '大麥克', 78, 'beef'),
  day('dbl-cheese', '雙層牛肉吉事堡', 72, 'beef'),
  day('qp', '四盎司牛肉堡', 92, 'beef'),
  day('dbl-qp', '雙層四盎司牛肉堡', 132, 'beef'),
  day('spicy-qp', '辣味四盎司牛肉堡', 92, 'beef'),
  day('spicy-dbl-qp', '辣味雙層四盎司牛肉堡', 132, 'beef'),
  day('blt-angus', 'BLT 安格斯牛肉堡', 122, 'beef'),
  day('mush-angus', '蕈菇安格斯牛肉堡', 132, 'beef'),
  m('hamburger', '漢堡', 36, 'beef', { time: 'day' }),
  m('cheeseburger', '吉事漢堡', 48, 'beef', { time: 'day' }),
  m('mcdouble', '麥克雙牛堡', 60, 'beef', { time: 'day' }),

  day('mcchicken', '麥香雞', 48, 'chicken'),
  day('nug6', '麥克雞塊（6 塊）', 68, 'chicken'),
  day('nug10', '麥克雞塊（10 塊）', 109, 'chicken'),
  day('spicy-thigh', '勁辣雞腿堡', 78, 'chicken'),
  day('fried2', '麥脆雞腿（2 塊）', 126, 'chicken', { note: '原味或辣味' }),
  m('fried1', '麥脆雞腿（1 塊）', 68, 'chicken', { time: 'day', note: '原味或辣味' }),
  day('cajun', '肯瓊勁脆雞腿堡', 99, 'chicken'),
  day('smoky', '煙燻勁脆雞腿堡', 99, 'chicken'),
  day('bbq', '炭燒醬烤雞腿堡', 99, 'chicken'),
  day('blt-grill', 'BLT 香烙烤雞腿堡', 129, 'chicken'),
  day('fish', '麥香魚', 52, 'chicken'),
  day('dbl-fish', '雙層麥香魚', 92, 'chicken'),

  day('q-grill', '藜麥香烙烤雞沙拉', 159, 'salad'),
  day('q-spicy', '藜麥辣脆雞沙拉', 139, 'salad'),
  day('q-cod', '藜麥鱈魚沙拉', 139, 'salad'),
  day('quinoa', '藜麥沙拉', 109, 'salad'),

  day('mentai-angus', '明太子鮭魚安格斯牛肉堡', 149, 'limited', { until: UNTIL, tiers: ['A'] }),
  day('mentai-salmon', '明太子雙鮭堡', 149, 'limited', { until: UNTIL, tiers: ['A'] }),
  day('mentai-chicken', '明太子鮭魚辣雞堡', 149, 'limited', { until: UNTIL, tiers: ['A'] }),
  day('big-arch', 'Big Arch 霸牛堡', 169, 'limited', { until: UNTIL, tiers: ['A'] }),
  m('sweet-ball', '五七地瓜球', 59, 'limited', { until: UNTIL, time: 'day' }),
  m('blueberry-pie', '藍莓卡士達雙餡派', 50, 'limited', { until: '2026-12-29', time: 'day' }),
  m('shake', '奶昔（香草／草莓）', 69, 'limited', { time: 'day', note: '限部分門市' }),

  am('m-sausage-egg', '豬肉滿福堡加蛋', 60),
  am('m-sausage', '豬肉滿福堡', 50),
  am('m-mega', '無敵豬肉滿福堡加蛋', 80),
  am('m-muffin', '滿福堡', 52),
  am('m-veg', '青蔬滿福堡', 60),
  am('m-pork-egg', '豬肉蛋堡', 64),
  am('m-ham-egg', '火腿蛋堡', 52),
  am('m-cheese-egg', '吉事蛋堡', 34),
  am('m-bagel-mush', '蕈菇嫩蛋焙果堡', 91),
  am('m-bagel-tomato', '番茄嫩蛋焙果堡', 71),
  am('m-bagel', '現烤焙果', 57),
  am('m-big', '雞塊鬆餅大早餐', 111),
  am('m-pork-cake', '豬肉鬆餅', 71),
  am('m-cake', '鬆餅（3 片）', 57),
  // 不分時段的主餐，早上搭早餐配餐。twin 是 10:30 後的同一項
  am('m-chicken', '麥香雞', 48, { twin: 'mcchicken' }),
  am('m-fish', '麥香魚', 52, { twin: 'fish' }),
  am('m-dbl-fish', '雙層麥香魚', 92, { twin: 'dbl-fish' }),
  am('m-nug6', '麥克雞塊（6 塊）', 68, { twin: 'nug6' }),
  am('m-nug10', '麥克雞塊（10 塊）', 109, { twin: 'nug10' }),

  m('combo50', '1+1 銅板組合', 50, 'combo', { time: 'day', choose: 'combo50' }),
  m('combo69', '1+1 星級組合', 69, 'combo', { time: 'day', choose: 'combo69' }),

  m('happy', '快樂兒童餐', 99, 'kids', { time: 'day', choose: 'kids', note: '含讀本' }),
  m('happy-nobook', '兒童餐（不含讀本）', 89, 'kids', { time: 'day', choose: 'kids', note: '讀本售完時供應', unsure: '價格可能不同，以門市為準' }),

  m('box-chicken', '原味麥脆雞腿分享盒', 453, 'share', { time: 'day', contents: '麥脆雞腿 6 塊＋大薯 2 包' }),
  m('box-chicken-s', '辣味麥脆雞腿分享盒', 453, 'share', { time: 'day', contents: '辣味麥脆雞腿 6 塊＋大薯 2 包' }),
  m('box-wing-s', '勁辣香雞翅分享盒', 264, 'share', { time: 'day', contents: '勁辣香雞翅 12 塊＋大薯 1 包' }),
  m('box-nug20', '麥克雞塊分享盒（20 塊）', 220, 'share', { time: 'day', contents: '麥克雞塊 20 塊＋大薯 1 包' }),
  m('box-nug30', '麥克雞塊分享盒（30 塊）', 313, 'share', { time: 'day', contents: '麥克雞塊 30 塊＋大薯 1 包' }),
  m('box-mix', '雞塊雞腿分享盒', 546, 'share', { time: 'day', contents: '麥脆雞腿 6 塊＋麥克雞塊 10 塊＋大薯 2 包' }),

  m('fries-s', '薯條（小）', 40, 'side', { time: 'day' }),
  m('fries-m', '薯條（中）', 50, 'side', { time: 'day' }),
  m('fries-l', '薯條（大）', 66, 'side', { time: 'day' }),
  m('hash', '薯餅', 37, 'side', { time: 'morning' }),
  m('nug4', '麥克雞塊（4 塊）', 48, 'side'),
  m('wing-s', '勁辣香雞翅（2 塊）', 49, 'side', { time: 'day' }),
  m('wing-s6', '勁辣香雞翅（6 塊）', 130, 'side', { time: 'day' }),
  m('side-salad', '四季沙拉', 55, 'side', { time: 'day' }),
  m('fruit', '水果袋', 42, 'side'),
  m('soup-s', '玉米湯（小）', 48, 'side'),
  m('soup-l', '玉米湯（大）', 58, 'side'),

  m('cone', '蛋捲冰淇淋', 18, 'dessert'),
  m('cone-l', '大蛋捲冰淇淋', 32, 'dessert'),
  m('oreo', 'OREO 冰炫風', 59, 'dessert'),
  m('oreo2', '雙倍 OREO 冰炫風', 65, 'dessert'),
  m('apple-pie', '蘋果派', 40, 'dessert'),
  m('croissant', '可頌（原味／巧克力榛果）', 50, 'dessert', { note: '限部分門市' }),
  m('cinnamon', '肉桂捲', 50, 'dessert', { note: '限部分門市' }),

  m('cola-s', '可樂（小）', 33, 'drink'),
  m('cola-m', '可樂（中）', 38, 'drink'),
  m('zero-s', '可樂 Zero（小）', 33, 'drink'),
  m('zero-m', '可樂 Zero（中）', 38, 'drink'),
  m('sprite-s', '雪碧（小）', 33, 'drink'),
  m('sprite-m', '雪碧（中）', 38, 'drink'),
  m('lemon-s', '檸檬風味冰紅茶（小）', 33, 'drink'),
  m('lemon-m', '檸檬風味冰紅茶（中）', 41, 'drink'),
  m('black-s', '無糖冰紅茶（小）', 35, 'drink'),
  m('black-m', '無糖冰紅茶（中）', 43, 'drink'),
  m('green-s', '無糖冰綠茶（小）', 35, 'drink'),
  m('green-m', '無糖冰綠茶（中）', 43, 'drink'),
  m('tea-hot', '熱紅茶', 38, 'drink'),
  m('milktea-hot', '熱奶茶', 50, 'drink'),
  m('milktea-ice', '冰奶茶', 50, 'drink'),
  m('honey-tea', '冰蜂蜜紅茶', 58, 'drink'),
  m('honey-milk', '蜂蜜奶茶（冰／熱）', 68, 'drink'),
  m('caramel-milk', '焦糖冰奶茶', 68, 'drink'),
  m('milk', '鮮乳', 33, 'drink'),
  m('oj', '台灣鮮榨柳丁汁', 68, 'drink'),
  m('water', '礦泉水', 50, 'drink'),

  m('americano', '經典美式（冰／熱）', 50, 'coffee'),
  m('americano-g', '金選美式（冰／熱）', 60, 'coffee'),
  m('americano-gl', '金選美式（大，冰）', 70, 'coffee', { unsure: '價格可能不同，以門市為準' }),
  m('latte', '經典那堤（中，冰／熱）', 77, 'coffee'),
  m('latte-l', '經典那堤（大，冰／熱）', 92, 'coffee', { unsure: '有些門市可能沒賣' }),
  m('latte-g', '金選那堤（冰／熱）', 87, 'coffee'),
  m('capp-hot', '經典卡布奇諾（熱）', 61, 'coffee', { unsure: '價格可能不同，以門市為準' }),
  m('capp-ice', '經典卡布奇諾（冰）', 77, 'coffee'),

  m('add-ball', '五七地瓜球（套餐加購價）', 50, 'addon', { until: UNTIL, needs: 'set', time: 'day' }),
  m('add-vip', '得來速 VIP 卡 +10 元三選一', 10, 'addon', { choose: 'vip', max: 1, note: '限得來速，不限金額' }),
  m('add-sauce', '雞塊沾醬', 7, 'addon', { unsure: '價格可能不同，以門市為準' }),
  m('add-bag', '塑膠袋', 3, 'addon'),
]

const reds50 = ['mcchicken', 'cheeseburger', 'nug4', 'wing-s', 'fries-s', 'apple-pie', 'cone-l']
const reds69 = ['mcdouble', 'nug6', 'oreo', 'fish', 'fried1']
export const ONE_PLUS_ONE = {
  tiers: [{ price: 50, reds: reds50 }, { price: 69, reds: reds69 }],
  whites: ['cola-s', 'zero-s', 'sprite-s', 'lemon-s', 'black-s', 'green-s', 'tea-hot'],
}

// 加肉片：每個漢堡限加一份。價格與適用品項來自 PTT fastfood 板 2024/12 價目表，還沒有近期來源，畫面上標「以門市為準」
const PATTIES = [
  { name: '牛肉片', price: 20, art: 'patty', items: ['bigmac', 'dbl-cheese', 'mcdouble'] },
  { name: '安格斯牛肉片', price: 55, art: 'patty', items: ['qp', 'dbl-qp', 'blt-angus', 'mush-angus'] },
  { name: '豬肉片', price: 20, art: 'patty', items: ['m-sausage', 'm-sausage-egg', 'm-mega', 'm-pork-egg', 'm-pork-cake'] },
  { name: '麥香雞片', price: 30, art: 'mcchicken', items: ['mcchicken', 'm-chicken'] },
  { name: '麥香魚片', price: 40, art: 'fish', items: ['fish', 'm-fish'] },
  { name: '勁辣雞腿排', price: 55, art: 'spicy-thigh', items: ['spicy-thigh'] },
]
export const pattyOf = (id) => PATTIES.find((p) => p.items.includes(id))
export const hasOptions = (item) => !!(item.set || item.choose || pattyOf(item.id))

// 甜心卡：買 A 區任一項，送 B 區任一項
export const SWEET_CARD = {
  from: '2026-03-18',
  until: '2027-03-31',
  a: ['latte-g', 'americano-g', 'latte', 'capp-ice', 'capp-hot', 'americano', 'honey-tea', 'honey-milk', 'caramel-milk',
    'milktea-ice', 'cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'nug4', 'nug6', 'nug10', 'm-nug6', 'm-nug10', 'fries-l',
    'soup-l', 'oreo', 'oreo2'],
  b: ['americano', 'cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'hash', 'fries-s', 'cone', 'tea-hot', 'milktea-hot'],
}

export const SET_DRINKS = ['cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'tea-hot', 'milktea-hot',
  'milktea-ice', 'americano', 'americano-g', 'americano-gl', 'honey-tea', 'honey-milk', 'caramel-milk', 'capp-hot', 'capp-ice', 'latte',
  'latte-g', 'soup-s', 'soup-l', 'oj', 'water']
// 早餐配餐的飲料和補差價規則與超值全餐相同（官網早餐頁：38 元冷／熱飲可補差額升級其他冷／熱飲）
export const MORNING_DRINKS = SET_DRINKS

const nameOf = (id) => ITEMS.find((i) => i.id === id).name
export const CHOICES = {
  combo50: [
    { label: '紅區', options: reds50.map(nameOf) },
    { label: '白區', options: ONE_PLUS_ONE.whites.map(nameOf) },
  ],
  combo69: [
    { label: '紅區', options: reds69.map(nameOf) },
    { label: '白區', options: ONE_PLUS_ONE.whites.map(nameOf) },
  ],
  kids: [
    { label: '主餐', options: ['漢堡', '陽光鱈魚堡', '麥克雞塊（4 塊）'] },
    { label: '配餐', options: ['薯條（小）', '玉米杯', '水果袋'] },
    { label: '飲料', options: ['鮮乳', '蘋果綜合果汁', '可樂（小）', '可樂 Zero（小）', '雪碧（小）', '檸檬風味冰紅茶（小）', '無糖冰紅茶（小）', '無糖冰綠茶（小）', '柳丁汁'] },
  ],
  vip: [{ label: '選一項', options: ['蛋捲冰淇淋', '薯餅', '薯條（小）'] }],
}

// 兒童餐飲料要加價的選項
export const KIDS_EXTRA = { '無糖冰紅茶（小）': 2, '無糖冰綠茶（小）': 2, 柳丁汁: 35 }

// 選項名稱對應的插圖；不在菜單上單賣的品項另外指定
const EXTRA_ART = { 陽光鱈魚堡: 'fish', 玉米杯: 'corn-cup', 蘋果綜合果汁: 'apple-juice', 柳丁汁: 'oj' }
export const artOfName = (name) => EXTRA_ART[name] ?? ITEMS.find((i) => i.name === name)?.id
