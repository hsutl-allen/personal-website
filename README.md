# ALLEN HSU 研究站

低軌道（LEO）衛星研究網站，由徐子倫建立。網址：https://hsutl-allen.pages.dev

## 管理後台（需登入）

打開 https://hsutl-allen.pages.dev/admin/ ，按「使用 GitHub 登入」。只有對這個 GitHub 存放庫有寫入權限的帳號才能儲存變更。

登入後可以：

- **文章**：新增、編輯、刪除文章，上傳圖片，或先存成草稿。
- **頁面**：修改「研究主題」「關於」等頁面，也可以新增頁面（網址為 /代稱/）。
- **網站設定 → 選單與首頁文字**：增減或調整選單順序、修改首頁的標題、介紹、數據列、研究主題卡片與頁尾文字。

按「發布」後，後台會把變更存到 GitHub，Cloudflare 約一分鐘後自動更新網站。

## 檔案結構

    build.js            建置程式（不需安裝套件）
    data/site.json      選單與首頁文字（後台「網站設定」）
    pages/              一般頁面（後台「頁面」），每個 .md 會變成 /檔名/
    posts/              文章（後台「文章」），每篇一個 .md 檔
    images/             上傳的圖片
    assets/             樣式、前端程式、Markdown 轉換器
    admin/              管理後台（Decap CMS）設定
    functions/api/      GitHub 登入流程（Cloudflare Pages Functions）

## Cloudflare Pages 設定

- 建置命令：node build.js
- 輸出目錄：dist
- 環境變數：GITHUB_CLIENT_ID、GITHUB_CLIENT_SECRET（GitHub OAuth App 的金鑰，登入功能需要）
- 本機預覽：執行 node build.js 後打開 dist 資料夾
