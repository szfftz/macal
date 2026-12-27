// 台灣麥當勞門市價（新台幣）。整理日期 2026-12-28，非官方資料。
// 主要來源：cashfeel.com.tw（2026-12-16 更新）、cpok.tw/69899（2026-05-27 調價後）。
// 兩邊不一致時，5/27 有調漲的品項採調價後數字，其餘採較新的 cashfeel。
export const DATA_DATE = '2026-12-28'

export const CATEGORIES = [
  { id: 'beef', name: '牛肉堡', period: 'day' },
  { id: 'chicken', name: '雞肉．魚堡', period: 'day' },
  { id: 'salad', name: '沙拉', period: 'day' },
  { id: 'limited', name: '期間限定', period: 'day' },
  { id: 'breakfast', name: '早餐', period: 'morning' },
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
  { id: 'A', name: '經典配餐', surcharge: 70, contents: '中薯＋飲料', fries: true, drink: true },
  { id: 'B', name: '清爽配餐', surcharge: 75, contents: '四季沙拉＋飲料', drink: true },
  { id: 'C', name: '勁脆配餐', surcharge: 89, contents: '炸雞腿 1 塊＋飲料', drink: true },
  { id: 'D', name: '炫冰配餐', surcharge: 104, contents: 'OREO 冰炫風＋小薯＋飲料', drink: true },
  { id: 'E', name: '豪吃配餐', surcharge: 104, contents: '6 塊雞塊＋小薯＋飲料', drink: true },
]
export const MORNING_TIERS = [
  { id: 'MA', name: '雞塊配餐', surcharge: 65, contents: '麥克雞塊＋飲料', drink: true },
  { id: 'MB', name: '薯餅配餐', surcharge: 45, contents: '薯餅＋飲料', drink: true },
  { id: 'MC', name: '美式咖啡配餐', surcharge: 35, contents: '美式咖啡' },
  { id: 'MD', name: '指定飲料配餐', surcharge: 25, contents: '飲料', drink: true },
]
export const SET_DRINK_CREDIT = 38 // 套餐內含飲料的額度，超過補差價、不足不退
export const LARGE_FRIES_UPGRADE = { price: 16, estimated: true } // 大薯 66 − 中薯 50

const m = (id, name, price, cat, extra = {}) => ({ id, name, price, cat, ...extra })
const day = (id, name, price, cat, extra) => m(id, name, price, cat, { set: 'day', ...extra })
const am = (id, name, price, extra) => m(id, name, price, 'breakfast', { set: 'morning', time: 'morning', ...extra })
const UNTIL = '2027-01-19'

export const ITEMS = [
  day('bigmac', '大麥克', 78, 'beef'),
  day('dbl-cheese', '雙層牛肉吉事堡', 72, 'beef'),
  day('qp', '四盎司牛肉堡', 92, 'beef'),
  day('dbl-qp', '雙層四盎司牛肉堡', 132, 'beef'),
  day('spicy-qp', '辣味四盎司牛肉堡', 132, 'beef'),
  day('blt-angus', 'BLT 安格斯牛肉堡', 122, 'beef'),
  day('mush-angus', '蕈菇安格斯牛肉堡', 132, 'beef'),
  day('parm-angus', '帕瑪森安格斯牛肉堡', 127, 'beef'),
  m('hamburger', '漢堡', 36, 'beef', { time: 'day' }),
  m('cheeseburger', '吉事漢堡', 48, 'beef', { time: 'day' }),

  day('mcchicken', '麥香雞', 48, 'chicken'),
  day('nug6', '麥克雞塊（6 塊）', 68, 'chicken'),
  day('nug10', '麥克雞塊（10 塊）', 109, 'chicken'),
  day('spicy-thigh', '勁辣雞腿堡', 78, 'chicken'),
  day('grilled', '嫩煎雞腿堡', 83, 'chicken'),
  day('fried2', '麥脆雞腿（2 塊）', 126, 'chicken', { note: '原味或辣味' }),
  day('cajun', '肯瓊勁脆雞腿堡', 99, 'chicken'),
  day('smoky', '煙燻勁脆雞腿堡', 99, 'chicken'),
  day('bbq', '炭燒醬烤雞腿堡', 99, 'chicken'),
  day('blt-grill', 'BLT 香烙烤雞腿堡', 129, 'chicken'),
  day('blt-pan', 'BLT 嫩煎雞腿堡', 187, 'chicken'),
  day('parm-chef', '帕瑪森主廚雞腿堡', 192, 'chicken'),
  day('mush-chef', '蕈菇主廚雞腿堡', 197, 'chicken'),
  day('fish', '麥香魚', 52, 'chicken'),
  day('dbl-fish', '雙層麥香魚', 92, 'chicken'),

  day('caesar', '凱撒辣脆雞沙拉', 112, 'salad'),
  day('italian', '義式烤雞沙拉', 112, 'salad'),
  day('q-grill', '藜麥香烙烤雞沙拉', 159, 'salad'),
  day('q-spicy', '藜麥辣脆雞沙拉', 139, 'salad'),
  day('q-cod', '藜麥鱈魚沙拉', 139, 'salad'),
  day('quinoa', '藜麥沙拉', 109, 'salad'),

  day('mentai-angus', '明太子鮭魚安格斯牛肉堡', 149, 'limited', { until: UNTIL, tiers: ['A'] }),
  day('mentai-salmon', '明太子雙鮭堡', 149, 'limited', { until: UNTIL, tiers: ['A'] }),
  day('mentai-chicken', '明太子鮭魚辣雞堡', 149, 'limited', { until: UNTIL, tiers: ['A'] }),
  day('big-arch', 'Big Arch 霸牛堡', 169, 'limited', { until: UNTIL, tiers: ['A'] }),
  m('sweet-ball', '五七地瓜球', 59, 'limited', { until: UNTIL, time: 'day' }),
  m('seaweed-fries', '海苔搖搖薯條', 69, 'limited', { time: 'day' }),
  m('blackforest', '黑森林冰炫風', 69, 'limited', { time: 'day' }),
  m('choco-pie', '巧克力三角派', 50, 'limited', { time: 'day' }),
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
  am('m-cake', '鬆餅（3 片）', 57, { unsure: '另一來源為 99 元' }),
  am('m-chicken', '麥香雞（早餐時段）', 48),
  am('m-fish', '麥香魚（早餐時段）', 52),
  am('m-nug6', '麥克雞塊 6 塊（早餐時段）', 68),
  am('m-nug10', '麥克雞塊 10 塊（早餐時段）', 109),

  m('combo50', '1+1 銅板組合', 50, 'combo', { time: 'day', choose: 'combo50' }),
  m('combo69', '1+1 星級組合', 69, 'combo', { time: 'day', choose: 'combo69' }),

  m('happy', '快樂兒童餐', 99, 'kids', { time: 'day', choose: 'kids', note: '含讀本' }),
  m('happy-nobook', '兒童餐（不含讀本）', 79, 'kids', { time: 'day', choose: 'kids', note: '讀本售完時供應' }),

  m('box-chicken', '原味麥脆雞腿分享盒', 453, 'share', { time: 'day' }),
  m('box-chicken-s', '辣味麥脆雞腿分享盒', 453, 'share', { time: 'day' }),
  m('box-wing-s', '勁辣香雞翅分享盒', 264, 'share', { time: 'day' }),
  m('box-wing', '酥嫩雞翅分享盒', 264, 'share', { time: 'day' }),
  m('box-nug20', '麥克雞塊分享盒（20 塊）', 220, 'share', { time: 'day', unsure: '另一來源為 214 元' }),
  m('box-nug30', '麥克雞塊分享盒（30 塊）', 313, 'share', { time: 'day', unsure: '另一來源為 204 元' }),
  m('box-mix', '雞塊雞腿分享盒', 546, 'share', { time: 'day', unsure: '另一來源為 494 元' }),
  m('box-qp', '四盎司牛肉堡分享盒', 430, 'share', { time: 'day' }),

  m('fries-s', '薯條（小）', 40, 'side', { time: 'day' }),
  m('fries-m', '薯條（中）', 50, 'side', { time: 'day' }),
  m('fries-l', '薯條（大）', 66, 'side', { time: 'day' }),
  m('hash', '薯餅', 37, 'side', { time: 'morning' }),
  m('sweet-potato', '金黃地瓜條', 66, 'side', { time: 'day' }),
  m('nug4', '麥克雞塊（4 塊）', 48, 'side'),
  m('wing-s', '勁辣香雞翅（2 塊）', 49, 'side', { time: 'day' }),
  m('wing', '酥嫩雞翅（2 塊）', 49, 'side', { time: 'day' }),
  m('side-salad', '四季沙拉', 55, 'side', { time: 'day' }),
  m('fruit', '水果袋', 42, 'side'),
  m('soup-s', '玉米湯（小）', 48, 'side'),
  m('soup-l', '玉米湯（大）', 58, 'side'),

  m('cone', '蛋捲冰淇淋', 18, 'dessert'),
  m('cone-l', '大蛋捲冰淇淋', 32, 'dessert'),
  m('oreo', 'OREO 冰炫風', 59, 'dessert'),
  m('oreo2', '雙倍 OREO 冰炫風', 65, 'dessert'),
  m('apple-pie', '蘋果派', 40, 'dessert'),

  m('cola-s', '可樂（小）', 33, 'drink'),
  m('cola-m', '可樂（中）', 38, 'drink'),
  m('zero-s', '可樂 Zero（小）', 33, 'drink'),
  m('zero-m', '可樂 Zero（中）', 38, 'drink'),
  m('sprite-s', '雪碧（小）', 33, 'drink'),
  m('sprite-m', '雪碧（中）', 38, 'drink'),
  m('lemon-s', '檸檬風味冰紅茶（小）', 33, 'drink'),
  m('lemon-m', '檸檬風味冰紅茶（中）', 41, 'drink', { unsure: '另一來源為 38 元' }),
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
  m('perrier', '沛綠雅', 68, 'drink'),

  m('americano', '經典美式（冰／熱）', 50, 'coffee', { unsure: '另一來源冰的為 67 元' }),
  m('americano-g', '金選美式（冰／熱）', 60, 'coffee'),
  m('latte', '經典那堤（中，冰／熱）', 77, 'coffee'),
  m('latte-l', '經典那堤（大，冰／熱）', 92, 'coffee'),
  m('latte-g', '金選那堤（冰／熱）', 87, 'coffee'),
  m('capp-hot', '經典卡布奇諾（熱）', 61, 'coffee', { unsure: '另一來源為 80 元' }),
  m('capp-ice', '經典卡布奇諾（冰）', 77, 'coffee'),
  m('espresso', '義式濃縮', 58, 'coffee'),

  m('add-ball', '五七地瓜球（套餐加購價）', 50, 'addon', { until: UNTIL, needs: 'set', time: 'day' }),
  m('add-plush', '奶昔大哥毛毛包（加購價）', 149, 'addon', { note: '原價 199，售完為止' }),
  m('add-vip', '得來速 VIP 卡 +10 元三選一', 10, 'addon', { choose: 'vip', max: 1, note: '限得來速，不限金額' }),
  m('add-sauce', '雞塊沾醬', 7, 'addon'),
  m('add-bag', '塑膠袋', 3, 'addon'),
]

const reds50 = ['mcchicken', 'cheeseburger', 'nug4', 'wing-s', 'wing', 'fries-s', 'apple-pie', 'cone-l']
const reds69 = ['nug6', 'fish', 'oreo']
export const ONE_PLUS_ONE = {
  tiers: [{ price: 50, reds: reds50 }, { price: 69, reds: reds69 }],
  whites: ['cola-s', 'zero-s', 'sprite-s', 'lemon-s', 'black-s', 'green-s', 'tea-hot', 'soup-s'],
}

// 甜心卡：買 A 區任一項，送 B 區任一項
export const SWEET_CARD = {
  price: 39,
  from: '2026-03-18',
  until: '2027-03-31',
  maxPerOrder: 3,
  a: ['latte-g', 'americano-g', 'latte', 'capp-ice', 'capp-hot', 'americano', 'honey-tea', 'honey-milk', 'caramel-milk',
    'milktea-ice', 'cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'nug4', 'nug6', 'nug10', 'fries-l',
    'soup-l', 'oreo', 'oreo2'],
  b: ['americano', 'cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'hash', 'fries-s', 'cone', 'tea-hot', 'milktea-hot'],
}

export const SET_DRINKS = ['cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'tea-hot', 'milktea-hot',
  'milktea-ice', 'americano', 'americano-g', 'honey-tea', 'honey-milk', 'caramel-milk', 'capp-hot', 'capp-ice', 'latte',
  'latte-g', 'soup-l', 'oj']
// 早餐配餐的飲料補差價規則查不到，只列不需補差價的
export const MORNING_DRINKS = ['cola-m', 'zero-m', 'sprite-m', 'lemon-m', 'black-m', 'green-m', 'tea-hot']

const nameOf = (id) => ITEMS.find((i) => i.id === id).name
export const CHOICES = {
  combo50: [
    { label: '紅區', options: reds50.map(nameOf) },
    { label: '白區', options: ONE_PLUS_ONE.whites.map(nameOf) },
  ],
  combo69: [
    { label: '紅區', options: ['麥克雙牛堡', ...reds69.map(nameOf), '麥脆雞腿（1 塊）'] },
    { label: '白區', options: ONE_PLUS_ONE.whites.map(nameOf) },
  ],
  kids: [
    { label: '主餐', options: ['漢堡', '陽光鱈魚堡', '麥克雞塊（4 塊）'] },
    { label: '配餐', options: ['薯條（小）', '玉米杯', '水果袋'] },
    { label: '飲料', options: ['鮮乳', '蘋果綜合果汁', '柳丁汁'] },
  ],
  vip: [{ label: '選一項', options: ['蛋捲冰淇淋', '薯餅', '薯條（小）'] }],
}
