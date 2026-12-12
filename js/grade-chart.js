/* 大學成績圖表：讀取 js/data/grades.js 的資料，畫出統計數字、折線圖與數據表 */
(function(){
  var fig = document.getElementById('grade-chart');
  if(!fig || !GRADES.length) return;
  var NS = 'http://www.w3.org/2000/svg';
  var n = GRADES.length;
  function pct(d){ return d.rank / d.size * 100; }

  // ---- headline numbers ----
  function setStat(key, main, sub){
    var dd = fig.querySelector('[data-stat="' + key + '"]');
    if(!dd) return;
    dd.textContent = main;
    if(sub){ var s = document.createElement('small'); s.textContent = sub; dd.appendChild(s); }
  }
  var first = GRADES[0], latest = GRADES[n-1];
  var delta = latest.avg - first.avg;
  setStat('gpa', GPA.cumulative.toFixed(2) + ' / ' + GPA.scale.toFixed(1),
          GPA.years.map(function(y){ return y[0] + ' ' + y[1].toFixed(2); }).join('・'));
  setStat('overall', OVERALL.avg.toFixed(2), '計算到 ' + OVERALL.upTo);
  setStat('rank', OVERALL.rank + ' / ' + OVERALL.size, '前 ' + Math.round(OVERALL.rank / OVERALL.size * 100) + '%');
  setStat('delta', (delta >= 0 ? '+' : '') + delta.toFixed(2), first.term + ' → ' + latest.term);

  // ---- data table ----
  var tb = fig.querySelector('.grade-table tbody');
  GRADES.forEach(function(d){
    var tr = document.createElement('tr');
    [d.term, d.avg.toFixed(2), d.rank + ' / ' + d.size, '前 ' + Math.round(pct(d)) + '%'].forEach(function(v){
      var td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
    });
    tb.appendChild(tr);
  });

  // ---- reusable line chart (drawn in real pixels so text stays readable) ----
  function lineChart(box, cfg){
    var svg = box.querySelector('svg'), tip = box.querySelector('.grade-tip');
    var W, H, m, pw, ph, pts = [], dots = [], cross;
    function x(i){ return m.l + (n === 1 ? pw / 2 : i * pw / (n - 1)); }
    // invert: smaller value drawn higher (used for rank)
    function y(v){ var t = (v - cfg.min) / (cfg.max - cfg.min); return m.t + (cfg.invert ? t : 1 - t) * ph; }
    function el(tag, attrs){
      var e = document.createElementNS(NS, tag);
      for(var k in attrs) e.setAttribute(k, attrs[k]);
      svg.appendChild(e); return e;
    }
    function draw(){
      W = Math.max(240, Math.round(box.clientWidth));
      H = 210;
      m = { t:24, r:20, b:32, l:46 };
      pw = W - m.l - m.r; ph = H - m.t - m.b;
      svg.innerHTML = '';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('width', W); svg.setAttribute('height', H);
      svg.setAttribute('aria-label', cfg.desc);
      cfg.ticks.forEach(function(v){
        el('line', { class:'grid', x1:m.l, x2:W - m.r, y1:y(v), y2:y(v) });
        el('text', { class:'axis-text', x:m.l - 8, y:y(v) + 4, 'text-anchor':'end' }).textContent = cfg.tick(v);
      });
      GRADES.forEach(function(d, i){
        el('text', { class:'x-text', x:x(i), y:H - 8, 'text-anchor':'middle' }).textContent = d.term.replace('大', '');
      });
      pts = GRADES.map(function(d, i){ return [x(i), y(cfg.value(d))]; });
      var path = pts.map(function(p, i){ return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      var base = y(cfg.invert ? cfg.max : cfg.min);
      el('path', { class:'area', d: path + ' L' + pts[n-1][0] + ' ' + base + ' L' + pts[0][0] + ' ' + base + ' Z' });
      cross = el('line', { class:'cross', y1:m.t, y2:m.t + ph, x1:0, x2:0, visibility:'hidden' });
      el('path', { class:'line', d:path });
      dots = pts.map(function(p){ return el('circle', { class:'dot', cx:p[0], cy:p[1], r:4.5 }); });
      // direct labels: first and latest semester only
      [0, n-1].forEach(function(i){
        var below = cfg.labelBelow && cfg.labelBelow(i);
        var t = el('text', { class:'label', x:pts[i][0], y:pts[i][1] + (below ? 18 : -10), 'text-anchor': i === 0 ? 'start' : 'end' });
        t.textContent = cfg.label(GRADES[i]);
      });
      tip.hidden = true;
    }
    function show(i){
      cross.setAttribute('x1', pts[i][0]); cross.setAttribute('x2', pts[i][0]);
      cross.setAttribute('visibility', 'visible');
      dots.forEach(function(c, k){ c.classList.toggle('is-active', k === i); });
      tip.innerHTML = '';
      cfg.tipLines(GRADES[i], GRADES[i-1]).forEach(function(line){
        var div = document.createElement('div'); div.textContent = line; tip.appendChild(div);
      });
      tip.style.left = Math.min(Math.max(pts[i][0], 70), W - 70) + 'px';
      tip.style.top = pts[i][1] + 'px';
      tip.hidden = false;
    }
    function hide(){
      if(cross) cross.setAttribute('visibility', 'hidden');
      dots.forEach(function(c){ c.classList.remove('is-active'); });
      tip.hidden = true;
    }
    function nearest(clientX){
      var px = clientX - svg.getBoundingClientRect().left, best = 0;
      pts.forEach(function(p, i){ if(Math.abs(p[0] - px) < Math.abs(pts[best][0] - px)) best = i; });
      return best;
    }
    svg.addEventListener('pointermove', function(e){ show(nearest(e.clientX)); });
    svg.addEventListener('pointerdown', function(e){ show(nearest(e.clientX)); });
    svg.addEventListener('pointerleave', hide);
    var lastW = 0;
    function redraw(){ var w = Math.round(box.clientWidth); if(w && w !== lastW){ lastW = w; draw(); } }
    window.addEventListener('resize', redraw);
    redraw();
  }

  lineChart(fig.querySelector('[data-chart="avg"]'), {
    desc: '各學期學業平均：' + GRADES.map(function(d){ return d.term + ' ' + d.avg.toFixed(2); }).join('、'),
    value: function(d){ return d.avg; },
    min: 76, max: 100, ticks: [80, 85, 90, 95, 100],
    tick: function(v){ return String(v); },
    label: function(d){ return d.avg.toFixed(2); },
    labelBelow: function(){ return true; },
    tipLines: function(d, prev){
      var out = [d.term, '學業平均 ' + d.avg.toFixed(2)];
      if(prev){ var c = d.avg - prev.avg; out.push((c >= 0 ? '▲ +' : '▼ ') + c.toFixed(2) + ' 較上學期'); }
      return out;
    }
  });

  lineChart(fig.querySelector('[data-chart="rank"]'), {
    desc: '各學期班排名：' + GRADES.map(function(d){ return d.term + ' ' + d.rank + '/' + d.size; }).join('、'),
    value: pct,
    min: 0, max: 68, invert: true, ticks: [10, 30, 50],
    tick: function(v){ return '前' + v + '%'; },
    label: function(d){ return '前' + Math.round(pct(d)) + '%'; },
    labelBelow: function(){ return true; },
    tipLines: function(d){
      return [d.term, '班排名 ' + d.rank + ' / ' + d.size, '前 ' + Math.round(pct(d)) + '%'];
    }
  });
})();
