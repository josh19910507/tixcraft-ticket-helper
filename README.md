# 拓元售票準備助手（tixcraft-ticket-helper）

追蹤想買的拓元售票活動，在開賣前把準備工作做到位：開賣倒數、座位與票價優先順序、檢查清單，開賣當天照步驟手動購票。

> 這是**手動購票的準備工具**，不會自動搶票，也不會繞過排隊或驗證機制。

## 功能

- **活動追蹤**：新增／編輯／刪除活動（名稱、場地、開賣時間、售票連結、張數、備註），狀態可標記為準備中／買到了／沒搶到／封存
- **開賣倒數**：首頁顯示下一場即將開賣活動的天／時／分／秒倒數，每秒更新
- **座位／票價優先順序**：每場活動可排多個座位區與票價，上移／下移調整順序，並自動試算總價（票價 × 張數）
- **開賣前檢查清單**：新增活動時自動建立預設清單（登入帳號、確認付款方式、張數與優先順序、網路與裝置、備案場次），可勾選、新增自訂項目、刪除、全部重置，並顯示完成進度
- **開賣當天紀錄**：記錄排隊狀況、訂單資訊與結果，附時間戳記
- **開賣當天步驟**：靜態指引，從開賣前 15 分鐘到付款完成

## 資料儲存

所有資料存在瀏覽器的 **localStorage**（key：`tixcraft-ticket-helper:v1`），不會上傳到任何伺服器。換瀏覽器或清除瀏覽資料後，紀錄會消失，請留意。

## 技術棧

- [Vue 3](https://vuejs.org/)（`<script setup>` SFC）
- [Vite](https://vite.dev/)（rolldown-vite）建置
- 無其他相依套件、無外部圖片／字型／CDN

## 開發

```bash
npm install     # 安裝相依套件
npm run dev     # 啟動開發伺服器
npm run build   # 建置正式版到 dist/
npm run preview # 本機預覽建置結果
```

## 專案結構

```text
index.html        入口頁（含 meta description）
src/
  main.js         應用程式進入點
  App.vue         主畫面（活動、倒數、優先順序、清單、紀錄）
  style.css       全站樣式
public/
  _redirects      Netlify SPA rewrite 設定
```

## 部署到 Netlify

1. 把這個 repo 推上 GitHub。
2. 在 Netlify 選擇 **Add new site → Import an existing project**，連結 GitHub repo。
3. 建置指令填 `npm run build`，發佈目錄填 `dist`（Netlify 通常會自動偵測 Vite）。
4. 部署完成後即可使用；之後每次推上 main 分支，Netlify 會自動重新部署。

`public/_redirects` 已包含 `/* /index.html 200`，確保直接開啟子路徑不會 404。
