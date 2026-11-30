# 稽核照片對照表（成功牛排）— GitHub Pages 靜態網站

## 這是什麼
員工用手機打開的網站：依稽核表項目顯示「合格示範／常見扣分示範」照片，
並讀「苗栗每日工作事項」試算表的「今日待辦」，自動列出今天的清潔事項與對應照片。
網站放在 GitHub Pages，不使用 Apps Script，也不要出現任何 AI 相關字樣；不設定分享預覽（無 og 標籤），並加 noindex。

## 檔案
- index.html：頁面與樣式（蘋果式玻璃質感、淺／深色自動切換、彈性動畫，修改時保持一致）
- app.js：全部邏輯（今日事項比對、照片顯示、管理模式上傳／刪除）
- items.js：稽核項目 ITEMS（148 項，「*」開頭＝重點 10 分）與 ALIAS（事項名稱 → 稽核大項別名）
- config.js：今日待辦分頁「發布到網路」的 CSV 連結（sheetCsv）。GitHub 帳號與 repo 由網址自動判斷，自訂網域才需填 owner／repo／branch
- photos.json、photos/、photos/t/：照片清單、原圖（最長邊 1280）、縮圖（360）
- tools/make_manifest.py：手動放照片後重新產生 photos.json 與縮圖

## 規則
- 項目編號 = ITEMS 展開後由上往下從 1 起算；「五、其他清潔事項（稽核表以外）」是 #144–#148。
- 照片檔名：3 位數編號 + ok／bad + _時間戳.jpg（例：042ok_20261201-010101-123.jpg）。
- 今日事項比對：先以事項名稱（『』內）對應稽核大項（完全相同優先，其次包含），名稱不同的用 ALIAS 補。
- 管理模式：右上角「管理」貼入 GitHub 細粒度權杖（只限此 repo、Contents 讀寫），存在手機 localStorage；
  上傳＝寫入 photos/、photos/t/ 並更新 photos.json。員工端不顯示任何編輯功能。權杖不得寫進程式或 repo。
- 不改動既有功能：今日事項比對、照片顯示、管理模式新增／刪除。
- 改完要檢查 app.js 語法（node 的 new Function），並用本機伺服器載入頁面確認沒有錯誤。
