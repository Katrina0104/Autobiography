/* About：大學成績變化（資料來源：元智大學歷年成績表，2026/9/10 列印）
   新學期成績出來後，在 GRADES 加一行即可，圖表與數字會自動更新 */
var GRADES = [
  { term: '大一上', avg: 83.00, rank: 30, size: 58 },
  { term: '大一下', avg: 88.43, rank: 20, size: 57 },
  { term: '大二上', avg: 94.63, rank:  7, size: 54 },
  { term: '大二下', avg: 92.42, rank:  6, size: 49 },
  { term: '大三上', avg: 95.88, rank:  6, size: 47 },
  { term: '大三下', avg: 95.77, rank:  9, size: 45 }
];
var OVERALL = { avg: 91.07, rank: 11, size: 45, upTo: '1142' };   // 歷年（計算到 1142）
// GPA（英文成績單，2026/9/24 列印；4.0 制，按學年計）
var GPA = { cumulative: 3.87, scale: 4.0, years: [ ['大一', 3.66], ['大二', 4.00], ['大三', 4.00] ] };
