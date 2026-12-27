# macal 維護指南（給 LLM）

主標「macal」，副標「非官方麥當勞門市價試算」，Vue 3 + Vite，純前端。網站：https://szfftz.github.io/macal/

## 更新優惠券（最常做的事）

使用者會給 APP 券的截圖或文字。只改 `src/data/coupons.js` 的 `PRESETS`：

```js
{ id: 'w0104-fries', kind: 'app', type: 'bogo', buy: 'fries-l', until: '2027-01-10', note: '' }
```

| type | 意思 | 必填欄位 |
|---|---|---|
| `bogo` | 單點買一送一 | `buy` |
| `buyget` | 買 X 送 Y | `buy`、`get` |
| `price` | 單品特價 | `buy`、`price` |
| `setget` | 買超值全餐送 Y | `get` |
| `amsetget` | 買早餐套餐送 Y | `get` |
| `spend` | 滿額送 Y | `min`、`get` |

- `buy` 和 `get` 填 `src/data/menu.js` 的品項 id。`get` 是陣列，多項代表擇一。
- `id` 每次都用新的，不可重複使用舊的，否則會沿用使用者上次的勾選。
- `kind`：APP 券用 `app`，問卷禮用 `survey`。
- `until` 是最後可用日 `YYYY-MM-DD`，過期會自動隱藏。更新時直接刪掉過期的券，不必保留舊優惠。
- 限平日、限歡樂送等程式沒有處理的條件，寫在 `note`。歡樂送專用券不要加，這裡只算門市價。
- 券預設不勾選，使用者在網站上只勾自己有的。網站不提供登錄表單，不要加回來。
- 優惠券沒有獨立分頁：畫面最上面的 `MyDeals.vue` 勾「有甜心卡」「有 APP」，勾了 APP 才能打開面板選券。
- 目前時段用不到的券（`couponUsable`）不能勾、不計算，不必手動處理。
- 優惠券不放說明文字，`note` 預設留空，只有「限平日」這類會影響能不能用的條件才寫，而且要短。
- `note` 和 `unsure` 會直接顯示給一般使用者看，只寫點餐時用得到的事，不要寫資料來源、查證過程或整理方式。
- 使用者把截圖放在專案資料夾時，加完券就刪掉截圖，不可 commit。
- 截圖看不清楚就問，不要猜。不要做自動抓券或排程。

## 更新價格與菜單

改 `src/data/menu.js`，同時更新 `DATA_DATE`、檔頭來源註解和 README 的日期。

- 至少比對兩個近期來源。仍有出入的加 `unsure: '價格可能不同，以門市為準'`，不要自己挑一個當定論。
- 核對時不能只看價格，每個可以選的清單（套餐飲料、兒童餐、1+1、甜心卡 A／B 區）也要逐項比對有沒有缺。
- 內容物、份數一定要查到至少兩個近期來源才寫。查不到就不要加那個品項，不可猜測或用示意圖代替。
- 限定品項加 `until`；停售的直接刪除。
- 新品項要在 `src/lib/art.js` 的 `ART` 加自繪插圖，否則測試會失敗。不要使用官方照片、商標或角色。
- 插圖風格：圓潤、有表情（`face`）。深色底用 `faceOn`，分享盒用 `box`（白色提把紙盒），份數照實畫，內容物寫在 `contents`。配餐小圖填在 `items`。標題和按鈕不放圖示，餐點本身才放。
- 甜心卡分類、A／B 區標籤只在勾選「有甜心卡」時出現。
- 不分時段的品項不要填 `time`，畫面上也不註記。主餐早晚都賣時，早餐那份用 `twin` 指向 10:30 後的 id，價格要一起改。
- 甜心卡 A／B 區在 `SWEET_CARD`，1+1 在 `ONE_PLUS_ONE`，配餐加價在 `DAY_TIERS` 與 `MORNING_TIERS`。

## 儲存

`src/App.vue` 把這一餐、優惠設定、想吃的清單、優惠券和目前分頁存在 localStorage（`macal-v1`）。刪除品項時，載入會自動略過已不存在的 id。供應時段不存，每次依台北時間預選。

## 計算規則

- `src/lib/pricing.js`、`src/lib/coupons.js`：自己點。`src/lib/finder.js`：幫我省，在 Web Worker 執行（`?worker&inline` 包進主檔，不可改成獨立檔案，否則發布後開著的舊畫面會算不出來）。換時段時，想吃的清單會保留，沒賣的由 `wantsNow` 排除並標示。
- 套餐飲料：含 $38 額度，超過補差價；美式系列是固定加價（`SET_DRINK_UPGRADE`），早餐配餐規則與可換飲料相同（`MORNING_DRINKS` = `SET_DRINKS`）。兒童餐飲料加價在 `KIDS_EXTRA`。
- 加肉片在 `menu.js` 的 `PATTIES`，每個漢堡限一份，加了就不湊 1+1、不用券。目前只有 2024/12 的來源，且 2026/11/25 起特製服務縮減，不確定還能不能加；拿到 APP「特製」畫面後更新，不能加就移除，能加就拿掉對話框裡的提醒。
- 選了券但還沒折到時，`couponHints` 會算出狀態，畫面要讓人直接加入免費品項，不能默默不算。
- 1+1 只有 10:30 後供應，甜心卡看期限，都由 `usableOpts` 處理。
- VIP 卡那筆要有其他消費：分開結帳時會留一樣餐點不套優惠，`coupons.js` 與 `finder.js` 都有處理。
- 同一筆結帳：甜心卡不限組數，與 1+1 擇一；APP 券限一張，不與甜心卡併用；VIP 卡不與其他優惠併用。分開結帳才可疊加。
- 分開結帳沒有勾選項：`comparePay`（幫我省在 worker 裡）兩種都算，分開比較便宜才由 `SplitOffer.vue` 提醒，按「套用」才分筆，不要改回勾選。
- 改規則時兩邊要一起改，測試會檢查結果一致。

## 照著點餐

`src/lib/guide.js` 依試算結果拆成幾筆結帳（`splitBills`），再產生每一步的動作與要念的話（`guideSteps`），畫面在 `OrderGuide.vue`。

- APP 券與問卷禮：APP「回饋優惠」選券、按「兌換」、出示 QR Code，櫃檯和點餐機都能掃。
- 甜心卡：櫃檯出示卡片；點餐機要先在 APP「甜心卡專區」領券再掃 QR Code。會員 QR Code 在點餐前掃。
- 流程整理自 2026 年的新聞與整理文，APP 改版時要更新文字。優惠規則改了，這裡也要一起改，測試會檢查每筆加起來等於應付金額。
- 頁尾的作者與最後更新時間在 `SiteCredit.vue`，時間由 `vite.config.js` 帶入最後一次 commit 的時間。
- 其他餐點一樣一步。勾選進度存在 localStorage（`macal-guide`），餐點或點法變了就從頭開始。

## 發布

每次更新完成、測試通過後，直接 commit、push、deploy，不必再問使用者。發布後開網站確認新版已上線。

```bash
npm test
git add -A && git commit && git push
npm run deploy
```

- repo 屬於 GitHub 帳號 `szfftz`。`npm run deploy` 會自動用它的登入；`git push` 若回 403，改用：
  `GH_TOKEN="$(gh auth token --user szfftz)" git push`
- repo 是公開的，commit 使用已設定好的 noreply 信箱，不要放入個人資料。
- 主要在手機使用，改畫面後要檢查 320、390px 寬度與橫放。
