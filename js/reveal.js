/* Scroll reveal：捲動到哪裡，內容就從下方淡入
   外觀（淡入、位移、速度）在 css/reveal.css，這裡只決定「什麼時候」播放。

   流程：
   1. 選出要有動畫的元素，加上 .reveal → CSS 把它變透明、往下移
   2. 用 IntersectionObserver 請瀏覽器盯著這些元素
   3. 元素進入畫面時加上 .is-visible → CSS 的 transition 讓它滑回原位 */
(function(){
  // ▼ 可以改改看 ▼
  var STAGGER = 90;        // 同時出現的元素，一個接一個相隔幾毫秒（0 = 全部一起）
  var AMOUNT  = 0.12;      // 元素露出多少比例才播放（0 ~ 1）
  var MARGIN  = '0px 0px -8% 0px';  // 把判定範圍的底邊往上縮 8%，晚一點才觸發

  // 步驟 0：使用者要求減少動態，或瀏覽器太舊 → 直接結束，內容照常顯示
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce || !('IntersectionObserver' in window)) return;

  // 步驟 1：選出元素。「>」代表只選直接的下一層
  // 卡片和時間軸要逐一出現，所以排除包住它們的外框，改選裡面的每一項
  var targets = document.querySelectorAll([
    'section > .wrap > *:not(.sub-block):not(.tl-grid)',
    '.sub-block > *:not(.mini-grid):not(.grid4)',
    '.mini-card',
    '.pcard',
    '.tl-col > *'
  ].join(','));

  // .reveal 由 JS 加上，而不是寫在 HTML：萬一 JS 沒載入，內容也不會一直隱形
  targets.forEach(function(el){ el.classList.add('reveal'); });

  // 步驟 2：元素進出畫面時，瀏覽器會呼叫這個函式
  // 比監聽 scroll 事件省效能，因為不用每捲一下就自己計算位置
  var observer = new IntersectionObserver(function(entries){
    var order = 0;
    entries.forEach(function(entry){
      if(!entry.isIntersecting) return;      // 還沒進入畫面，先跳過
      var el = entry.target;
      el.style.transitionDelay = (order * STAGGER) + 'ms';
      order++;
      el.classList.add('is-visible');        // 步驟 3：開始播放
      observer.unobserve(el);                // 播過就不用再盯著它，所以只會播一次
      cleanUp(el);
    });
  }, { threshold: AMOUNT, rootMargin: MARGIN });

  // 播完後把 class 和延遲拿掉，讓元素完全恢復原狀
  function cleanUp(el){
    el.addEventListener('transitionend', function done(e){
      // 子元素（例如按鈕 hover）的 transitionend 也會往上傳，要排除
      if(e.target !== el || e.propertyName !== 'transform') return;
      el.removeEventListener('transitionend', done);
      el.classList.remove('reveal', 'is-visible');
      el.style.transitionDelay = '';
    });
  }

  targets.forEach(function(el){ observer.observe(el); });
})();
