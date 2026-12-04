# ✈️ SkyPort HK · 香港機場實況通

香港國際機場（HKG）即時航班實況看板：離港／抵港逐班狀態、登機閘口、行李認領轉盤、接機大堂，配一幅可點擊嘅 T1＋中場客運廊互動閘口地圖，同安檢後步行時間估算。

**Live：** https://skyport-hk.vercel.app

![SkyPort HK 桌面版](docs/screenshot-desktop.png)

## 功能

- **即時離港／抵港看板** — 時間、航班編號＋聯號（codeshare）、目的地／出發地、登記櫃位、閘口、行李帶、接機大堂、即時狀態（準時／預備登機／現正登機／最後召集／截止登機／已啟航／預計／已著陸／已到閘口／取消／轉飛）。
- **真實官方數據** — 直接接駁香港機場管理局（HKIA）實時航班 API，香港時間自動取今日航班，伺服器快取 30 秒，前端每 30 秒自動更新。
- **互動航廈地圖** — 自製 SVG 閘口分佈圖，覆蓋 T1 東／東北／西客運廊、北衛星客運廊、中場客運廊及 T2（1–36、40–50、60–71、201–230 共 89 個閘口）。點擊航班或閘口即高亮位置，顯示安檢後步行時間、是否需要乘搭無人駕駛列車（APM）及該閘口今日航班。
- **我的航班** — 一鍵釘選航班（存於 `localStorage`），頂部卡片實時顯示倒數、閘口、行李帶同狀態。
- **搜尋與篩選** — 支援航班編號（含聯號）、城市中英文名、IATA 代碼、航空公司中英文名，以及「全部／即將起飛或抵港／延誤或取消」狀態篩選。
- **全繁體中文**，輔以清晰英文航空標籤；免登入、無廣告、一開即用。
- **響應式** — 桌面 1440×900、手機電腦版 980×1400、手機直屏 390×844 全部無水平爆版。

<p align="center">
  <img src="docs/screenshot-mobile.png" alt="SkyPort HK 手機版" width="390" />
</p>

## 技術

- [Next.js 15](https://nextjs.org/) App Router + React 19 + TypeScript（strict）
- Tailwind CSS 3（自訂瑞士航空風設計系統：深海藍 `#0B1E36`、暖白紙感 `#F7F8FA`、狀態綠／琥珀／紅）
- API Route（`app/api/flights/route.ts`）＋ `vercel.json` 指定 `hkg1` 香港節點，上游快取 30 秒
- Vitest 單元測試（57 個，覆蓋 API parser、IATA／航空公司對照、狀態分類、搜尋篩選、步行估算、釘選儲存）
- Playwright 真實瀏覽器驗收測試（三個 viewport、0 console error、0 水平爆版、互動測試）

## 數據來源

香港機場管理局航班資料 REST API：

```
https://www.hongkongairport.com/flightinfo-rest/rest/flights/past?date=YYYY-MM-DD&arrival=false&lang=zh_HK&cargo=false
https://www.hongkongairport.com/flightinfo-rest/rest/flights/past?date=YYYY-MM-DD&arrival=true&lang=zh_HK&cargo=false
```

`/api/flights` 會以 `Asia/Hong_Kong` 時區取當日日期、揀選當日分組（API 同時會回傳前一晚嘅深夜航班）、整理成統一格式，並附上 `lastUpdatedTime`。畫面所示時間全部為香港時間（HKT）。

## 開發

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm run test       # vitest run（57 tests）
npm run build
npm start
```

Playwright 驗收（需先 `npm run build` 並啟動伺服器）：

```bash
BASE_URL=http://127.0.0.1:3000 SHOT_DIR=./downloads python3 scripts/e2e.py
```

## 專案結構

```
app/
  api/flights/route.ts   HKIA 代理＋30 秒快取
  layout.tsx, page.tsx, globals.css, icon.svg
components/
  SkyportApp.tsx         儀表板狀態與版面
  Header.tsx             頂欄、HKT 時鐘
  Controls.tsx           方向切換、搜尋、狀態篩選
  BoardPanel.tsx         虛擬滾動航班看板（自動定位到現在）
  FlightRow.tsx          看板列（桌面 6 欄／手機兩行）
  CompactBoard.tsx       另一方向嘅精簡看板
  TerminalMap.tsx        互動 SVG 航廈地圖＋閘口卡
  PinnedFlights.tsx      我的航班（localStorage）
lib/
  flights.ts             正規化、搜尋、篩選、倒數
  status.ts              狀態文字 → 代碼／顏色／延誤分鐘
  terminal.ts            閘口幾何、步行與 APM 估算
  airports.ts            136 個 IATA 機場中英文對照
  airlines.ts            83 間航空公司 ICAO／IATA／中英文對照
  pins.ts                釘選資料模型與儲存格式
scripts/e2e.py           Playwright 三視口驗收
```

## 步行時間估算

由 T1 安檢閘口起計，按客運廊同閘口位置估算：東客運廊約 4–9 分鐘；東北客運廊 5–10 分鐘；西客運廊、北衛星及中場客運廊需乘 APM，總時間約 9–16 分鐘。數字屬規劃參考，實際時間會因步速、列車班次及機場安排而異。

## 備註

- 航班資料由香港機場管理局提供，僅供參考；實際航班、閘口及行李帶安排以機場及航空公司現場公佈為準。
- 本專案與香港機場管理局無隸屬關係。
- 地圖為示意圖，用嚟表達各客運廊同閘口嘅相對位置，並非精確建築圖則。

## License

[MIT](LICENSE) © 2026 Jacky
