# macal

非官方麥當勞門市價試算

台灣麥當勞門市價格試算，用 Vue 3 + Vite 製作。非官方專案，與麥當勞無關，餐點插圖皆為自繪。

- **菜單試算**：單點、超值全餐、早餐配餐、1+1、分享盒、兒童餐、加購，自動套用甜心卡與 1+1 的最省配法
- **幫我找最省**：選想吃的東西，算出花費最低的買法
- **我有的優惠**：在最上面勾選有沒有甜心卡和 APP，再選手上的優惠券，納入計算

## 指令

```bash
npm install
npm run serve    # 開發伺服器
npm test         # 計算邏輯測試
npm run build    # 輸出到 dist/
npm run deploy   # 測試、打包並發布到 GitHub Pages（用 gh 裡 repo 擁有者的登入）
```

## 更新資料

- 價格、套餐與甜心卡品項：`src/data/menu.js`
- 優惠券：`src/data/coupons.js`

價格整理於 2026-12-28，由 baliman.tw、matis.cc、sekainomys.com、money101.com.tw、cashfeel.com.tw、cpok.tw、dailydietitian.com.tw 交叉比對。實際售價與優惠規則以門市和 APP 為準。
