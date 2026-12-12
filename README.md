# Katrina Lin 作品集網站

這是林姿穎（Katrina）的個人作品集靜態網站原始碼，內容涵蓋 VR 低溫治療訓練模擬、VQA-Project 等專案介紹，以及大學成績變化的資料視覺化。

## 檔案結構

```
index.html            頁面結構（只有 HTML，沒有內嵌 CSS / JS）

css/                  樣式，依載入順序排列
  base.css            色彩變數（深色金屬配色）、reset、排版、共用標題樣式
  header.css          上方選單、Hero 主視覺、頭像
  about.css           About 區塊、標籤、大學成績圖表
  projects.css        精選專案 3D 輪播、GameJam、課堂作品
  timeline.css        經歷時間軸、頁尾
  metal.css           拉絲金屬背景、科技格線、卡片的金屬質感
  reveal.css          捲動淡入動畫的外觀
  cursor.css          粒子球滑鼠浮標的外觀

js/                   互動功能，依載入順序排列
  data/grades.js      成績資料（每學期更新只要改這個檔案）
  grade-chart.js      讀取成績資料，畫出統計數字、折線圖、數據表
  carousel.js         精選專案的 3D 旋轉輪播、照片放大與投影片介紹
  reveal.js           捲動淡入動畫的觸發時機（含教學註解）
  cursor.js           粒子球滑鼠浮標的動作（含教學註解）

files/                可下載的檔案（中、英文成績單 PDF）
images/               頁面使用的照片與作品截圖
```

## 分層原則

- **HTML** 只放內容與結構，不寫 `style="..."`，外觀一律用 class 交給 CSS。
- **CSS** 依頁面區塊分檔；`base.css` 定義的顏色變數（`--accent` 等）其他檔案都共用。
  修飾用的 class（例如 `.chip--accent`）要寫在它修飾的元件**之後**，才不會被覆蓋。
- **JS** 把「資料」和「畫圖的程式」分開：成績數字在 `js/data/grades.js`，
  `grade-chart.js` 只負責把資料畫出來，所以更新成績不用碰程式邏輯。

## 本機預覽

```powershell
py -m http.server 8765
```

然後打開 http://localhost:8765 。
