# 發財靈籤 - 樂透選號 (Caishen)

傳統民俗儀式感與現代前端技術結合的樂透選號網頁應用（目前 **v1.6.1**）。選號結果**僅供娛樂參考**，不會提高中獎機率。

## 特色

- 大樂透、威力彩、今彩 539，以及自定義範圍選號
- 求籤儀式會把籤詩帶到後續選號結果（不改變隨機機率）
- 一次可產生 1 或 5 組號碼，五組以甲乙丙丁戊分組檢視；歷史紀錄支援手動對獎
- 時辰真實表：查今日或指定日的十二時辰、台灣真太陽時（台北／台中／高雄經度）、農曆干支生肖、黃黑道十二天神，以及各時辰值神的傳統宜忌考量（職司、宜、忌與簡述）。宜忌隨值神而變，與黃曆「宜／忌」欄不是同一套。表格依寬度完整展開，此刻列以金線標示。僅供民俗計時參考，與選號、開獎無關
- 正式 Tailwind 建置與 PWA 離線快取。介面使用系統字型（微軟正黑體、蘋方、新細明體）

## 技術棧

- React 19 + TypeScript（`strict`）
- Vite 6 + Tailwind CSS v4（`@tailwindcss/vite`）
- CSS 動畫與 Web Audio API。背景音樂是本地 MP3，開啟音效時才下載；無法播放時改走程序化後備
- `lunar-typescript` 跟時辰頁一起動態載入。農曆、干支與黃黑道輪值由此計算；十二天神宜忌考量為專案內建通書常見說法
- Vite PWA（時辰頁 chunk 一併預快取，離線仍可查表）、Vitest、ESLint

## 環境需求

- Node.js 20 或以上

## 指令

```bash
npm install
npm run dev
npm run test
npm run lint
npm run typecheck
npm run build
```

開發伺服器預設為 `http://localhost:3000`。

## 專案結構

- `src/App.tsx`：頁面切換、音效開關與全局佈局；時辰頁在進入時才載入
- `src/lib/`：不放回抽號、分享、歷史紀錄、求籤進度、音效、時辰與真太陽時、農曆、黃黑道與十二天神宜忌
- `src/components/lottery/`：選號卡、自定義、歷史與對獎
- `src/components/shichen/`：時辰真實表（含 `lunar-typescript`）
- `src/components/ritual/`：求籤儀式
- `src/components/layout/`：燈籠、金浪、粒子等裝飾；支援 `prefers-reduced-motion`，分頁隱藏時暫停常駐動畫
- `public/`：PWA 圖示、本地紋理與背景音樂

## 免責聲明

本專案提供的選號功能純屬娛樂用途，結果僅供參考。時辰、真太陽時、黃黑道與宜忌為民俗查閱，各家黃曆、通書可能不同，不會改變中獎機率。請理性購買樂透，切勿過度投注。

LUCKY LAB © 2026 | 祝您財星高照，馬到成功！
