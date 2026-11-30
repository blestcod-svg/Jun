# 稽核照片對照表（GitHub Pages 版）

員工手機打開就能看「今日事項」與每個稽核項目的合格／扣分照片。
你自己打開網站，按右上角「管理」解鎖後，就能直接在網頁上新增、刪除照片。

## 發布（只需做一次）
1. 建立公開的 GitHub repo，把這個資料夾所有檔案放進去（含 .nojekyll、photos 資料夾）。
2. Settings → Pages → Source 選「Deploy from a branch」，Branch 選 main、資料夾 /(root)。
3. 約一分鐘後，網址是 https://帳號.github.io/repo名稱/（帳號與 repo 網頁會自動判斷，不用改設定檔）

## 解鎖管理（每支手機只需一次）
1. GitHub → 右上頭像 → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token
2. Repository access 選「Only select repositories」，只選這個 repo
3. Permissions → Repository permissions → Contents 設為「Read and write」→ 產生並複製
4. 打開網站，按「🔒 管理」，貼上權杖。權杖只存在你這支手機，員工看不到管理按鈕。

## 檔案
- index.html／app.js／items.js：網頁與稽核項目（共 148 項）
- config.js：今日待辦的 CSV 連結
- photos.json＋photos/＋photos/t/：照片清單、原圖、縮圖
- tools/make_manifest.py：手動放照片後重新產生清單（一般用不到）

## 注意
知道網址的人都看得到網頁與照片（免費方案需公開 repo）。照片請避開客人臉孔、帳單等內容。
權杖等同密碼，不要傳給別人；若遺失手機，到 GitHub 把該權杖刪除即可。
