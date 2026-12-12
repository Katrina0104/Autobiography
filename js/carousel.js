/* 3D ring carousel for 精選專案 */
(function(){
  var root = document.querySelector('[data-carousel]');
  if(!root) return;
  var stage = root.querySelector('.fc-stage');
  var items = Array.prototype.slice.call(stage.querySelectorAll('.fc-item'));
  var n = items.length;
  if(!n) return;
  var dotsBox = root.querySelector('.fc-dots');
  var countEl = root.querySelector('.fc-count');
  var STEP = 40 * Math.PI / 180;          // angle between cards on the ring
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pos = 0, target = 0, raf = 0, current = -1;

  function pad(v){ return (v < 10 ? '0' : '') + v; }
  function offset(i, p){                  // shortest signed distance on the loop
    var o = (i - p) % n;
    if(o < -n/2) o += n;
    if(o >= n/2) o -= n;
    return o;
  }
  function idx(v){ return ((Math.round(v) % n) + n) % n; }

  var dots = items.map(function(el, i){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fc-dot';
    b.setAttribute('role', 'tab');
    var t = el.querySelector('.feat-title');
    b.setAttribute('aria-label', t ? t.textContent : ('專案 ' + (i+1)));
    b.addEventListener('click', function(){ goTo(i); });
    dotsBox.appendChild(b);
    return b;
  });

  // title caption over each photo
  items.forEach(function(el){
    var vis = el.querySelector('.feat-visual');
    var t = el.querySelector('.feat-title'), tag = el.querySelector('.feat-tag');
    if(!vis || !t) return;
    var cap = document.createElement('div');
    cap.className = 'fc-cap';
    cap.innerHTML = (tag ? '<small></small>' : '') + '<span></span>';
    if(tag) cap.querySelector('small').textContent = tag.textContent;
    cap.querySelector('span').textContent = t.textContent;
    vis.appendChild(cap);
  });

  // info panel (shown only after clicking the front photo)
  var detail = root.querySelector('.fc-detail');
  var detailBody = root.querySelector('.fc-detail-body');
  function fillDetail(){
    var body = items[current].querySelector('.feat-body');
    detailBody.innerHTML = '';
    if(body){ var c = body.cloneNode(true); c.removeAttribute('style'); detailBody.appendChild(c); }
  }
  function openDetail(){
    fillDetail();
    detail.hidden = false;
    stage.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function(){
      detail.scrollIntoView({ block:'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  }
  function closeDetail(){ detail.hidden = true; stage.setAttribute('aria-expanded', 'false'); }
  function toggleDetail(){ if(detail.hidden) openDetail(); else closeDetail(); }
  root.querySelector('.fc-close').addEventListener('click', function(){ closeDetail(); stage.focus(); });

  function fitHeight(){
    var h = 0;
    items.forEach(function(el){ h = Math.max(h, el.offsetHeight); });
    stage.style.height = (h + 40) + 'px';
  }

  function render(){
    var w = items[0].offsetWidth;
    var R = w / (2 * Math.tan(STEP / 2)) * 1.06;
    items.forEach(function(el, i){
      var o = offset(i, pos), a = o * STEP, ao = Math.abs(o);
      el.style.transform =
        'translateX(-50%) translateX(' + (R * Math.sin(a)).toFixed(1) + 'px) ' +
        'translateZ(' + (R * Math.cos(a) - R).toFixed(1) + 'px) rotateY(' + a.toFixed(4) + 'rad)';
      el.style.opacity = ao > 1.4 ? Math.max(0, 1 - (ao - 1.4) * 2.5) : 1;
      el.style.zIndex = String(100 - Math.round(ao * 10));
      el.style.setProperty('--dim', Math.min(ao, 1) * 0.45);
    });
    var c = idx(pos);
    if(c !== current){
      current = c;
      items.forEach(function(el, i){
        var on = i === c;
        el.setAttribute('aria-hidden', on ? 'false' : 'true');
        dots[i].setAttribute('aria-selected', on ? 'true' : 'false');
      });
      countEl.textContent = pad(c + 1) + ' / ' + pad(n);
      if(!detail.hidden) fillDetail();     // panel follows the ring while open
    }
  }

  function tick(){
    var d = target - pos;
    if(reduce || Math.abs(d) < 0.001){ pos = target; render(); raf = 0; return; }
    pos += d * 0.14;
    render();
    raf = requestAnimationFrame(tick);
  }
  function animate(){ if(!raf) raf = requestAnimationFrame(tick); }
  function go(delta){ target = Math.round(target) + delta; animate(); }
  function goTo(i){ target = Math.round(target) + offset(i, Math.round(target)); animate(); }

  root.querySelectorAll('.fc-btn').forEach(function(b){
    b.addEventListener('click', function(){ go(+b.getAttribute('data-dir')); });
  });

  stage.addEventListener('keydown', function(e){
    if(e.key === 'ArrowRight'){ e.preventDefault(); go(1); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault(); go(-1); }
    else if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleDetail(); }
    else if(e.key === 'Escape'){ closeDetail(); }
  });

  // drag / swipe
  var drag = null;
  stage.addEventListener('pointerdown', function(e){
    if(e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, start: pos, moved: false, id: e.pointerId,
             card: e.target.closest('.fc-item') };
  });
  stage.addEventListener('pointermove', function(e){
    if(!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if(!drag.moved){
      if(Math.abs(dx) < 6) return;
      if(Math.abs(e.clientY - drag.y) > Math.abs(dx)){ drag = null; return; } // vertical scroll
      drag.moved = true;
      stage.classList.add('is-dragging');
      try{ stage.setPointerCapture(e.pointerId); }catch(_){}
      cancelAnimationFrame(raf); raf = 0;
    }
    pos = target = drag.start - dx / (items[0].offsetWidth * 0.85);
    render();
  });
  function endDrag(e){
    if(!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    stage.classList.remove('is-dragging');
    if(d.moved){
      var dx = e.clientX - d.x;
      target = Math.round(pos);
      if(target === Math.round(d.start) && Math.abs(dx) > 40) target -= Math.sign(dx);
      animate();
    } else if(d.card){
      var i = items.indexOf(d.card);
      if(i !== idx(target)) goTo(i);       // click a side photo to bring it forward
      else toggleDetail();                 // click the front photo to show its info
    }
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // horizontal trackpad / shift+wheel
  var wheelAcc = 0, wheelLock = 0;
  stage.addEventListener('wheel', function(e){
    var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if(!dx) return;
    e.preventDefault();
    var now = Date.now();
    if(now < wheelLock) return;
    wheelAcc += dx;
    if(Math.abs(wheelAcc) > 50){ go(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; wheelLock = now + 450; }
  }, { passive:false });

  window.addEventListener('resize', function(){ fitHeight(); render(); });
  window.addEventListener('load', function(){ fitHeight(); render(); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ fitHeight(); render(); });
  fitHeight();
  render();
})();
