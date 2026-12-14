# ALLEN HSU 研究站

低軌道（LEO）衛星研究網站，由徐子倫建立。網址：https://hsutl-allen.pages.dev

## 發布新文章

**最簡單的方法：** 打開網站的「＋ 發布文章」頁面（/write/），寫好後按「發布到 GitHub」，在 GitHub 按 **Commit changes**，約一分鐘後上線。

**直接在 GitHub 新增：** 在 posts 資料夾按 Add file → Create new file，檔名用「日期-英文代稱.md」，例如 2026-12-20-laser-isl.md，內容格式如下：

    ---
    title: 文章標題
    date: 2026-12-20
    category: 研究筆記
    summary: 一兩句話的摘要
    ---

    ## 小標題

    內文用 Markdown 撰寫……

- 想先存著不公開：在開頭加一行 draft: true
- 想加封面圖：加一行 cover: 圖片網址
- 圖片可以放在 images 資料夾，用 ![說明](/images/檔名.jpg) 引用

## 修改網站內容

| 想改的內容 | 檔案 |
| --- | --- |
| 研究主題頁 | pages/research.md |
| 關於頁 | pages/about.md |
| 首頁文字、選單、網站名稱 | build.js 開頭的 SITE、NAV、AREAS 與 home() |
| 顏色與版面 | assets/style.css |
| 動畫、計算器、發布頁功能 | assets/app.js |

## 檔案結構

    build.js        建置程式（不需安裝套件）
    assets/         樣式、前端程式、Markdown 轉換器
    pages/          研究主題、關於頁
    posts/          文章（每篇一個 .md 檔）
    images/         圖片（可選）

## Cloudflare Pages 設定

- 建置命令：node build.js
- 輸出目錄：dist
- 本機預覽：執行 node build.js 後打開 dist 資料夾
