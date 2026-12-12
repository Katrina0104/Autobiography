/* 精選專案的 3D 旋轉輪播
   轉動時是一圈 3D 照片；轉到定位後，正面的照片 zoom in 放大，
   旁邊的照片留在原地變暗，介紹像投影片一樣放映出來。
   每一格畫面只靠兩個數字決定長相：
     pos  = 轉到第幾張（0、1、2…，轉動中會有小數）
     zoom = 放大的程度（0 = 3D 環，1 = 投影片） */
(() => {
  const root = document.querySelector('[data-carousel]');
  if (!root) return;
  const stage = root.querySelector('.fc-stage');
  const introBox = root.querySelector('.fc-intros');
  const items = [...stage.querySelectorAll('.fc-item')];
  const n = items.length;
  if (!n) return;

  const STEP = 40 * Math.PI / 180;   // 相鄰兩張照片在環上的夾角
  const RING_SCALE = 0.72;           // 在環上時，照片是放大後的幾倍大
  const GAP = 20;                    // 放大的照片和介紹的間距（px），要和 CSS 的 --gap 一樣
  const SPIN_SPEED = 9;              // 轉動的速度
  const ZOOM_IN = 5;                 // 放大的速度，越小越慢
  const ZOOM_OUT = 12;               // 縮回的速度
  const stacked = matchMedia('(max-width: 1080px)');   // 窄螢幕：介紹排在照片下面
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pos = 0, target = 0, zoom = 0;
  let open = true;                   // 使用者要不要看放大版（點照片可切換）
  let seen = !('IntersectionObserver' in window);     // 輪播是否已經捲進畫面
  let drag = null, current = -1, raf = 0, last = 0;

  const idx = v => ((Math.round(v) % n) + n) % n;
  function offset(i, p) {            // 第 i 張離正面幾格，走最短的方向
    let o = (i - p) % n;
    if (o < -n / 2) o += n;
    if (o >= n / 2) o -= n;
    return o;
  }

  // 每張照片加上標題，並把介紹搬到投影片區
  const intros = items.map(el => {
    const cap = document.createElement('div');
    const small = document.createElement('small');
    const title = document.createElement('span');
    cap.className = 'fc-cap';
    small.textContent = el.querySelector('.feat-tag').textContent;
    title.textContent = el.querySelector('.feat-title').textContent;
    cap.append(small, title);
    el.querySelector('.feat-visual').append(cap);

    const body = el.querySelector('.feat-body');
    body.classList.add('fc-intro');
    // 幫每一行編號，CSS 用 --i 讓它們一行接一行出現
    body.querySelectorAll(':scope > :not(.feat-points), .feat-points > li')
      .forEach((line, i) => line.style.setProperty('--i', i));
    body.tabIndex = 0;                 // 讓鍵盤也能捲動介紹
    body.setAttribute('role', 'region');
    body.setAttribute('aria-label', title.textContent + ' 介紹');
    body.addEventListener('scroll', () => markMore(body), { passive: true });
    introBox.append(body);
    return body;
  });

  // 下面還有沒看到的字，就提示可以往下捲
  function markMore(el) {
    el.classList.toggle('has-more', el.scrollHeight - el.clientHeight - el.scrollTop > 8);
  }

  function render() {
    const w = items[0].offsetWidth;
    const radius = w * RING_SCALE / (2 * Math.tan(STEP / 2)) * 1.06;
    const side = radius * Math.sin(STEP);            // 旁邊的照片離中間多遠
    // 放大後「照片＋介紹」整組置中：照片往左移，旁邊兩張從整組的左右兩側露出來
    let shift = 0, spread = 0;
    if (!stacked.matches) {
      const panel = introBox.offsetWidth + GAP;
      shift = panel / 2;
      const group = (w + panel) / 2;
      const spare = stage.clientWidth / 2 - group - w * RING_SCALE * 0.3;   // 兩側剩下的空位
      spread = group - side + Math.max(0, spare);                           // 有空位就再往外露多一點
    }
    items.forEach((el, i) => {
      const o = offset(i, pos), away = Math.abs(o), a = o * STEP;
      const z = zoom * Math.max(0, 1 - away);        // 只有正面那張會放大
      const scale = RING_SCALE + (1 - RING_SCALE) * z;
      const near = Math.min(away, 1);
      const x = radius * Math.sin(a) + zoom * (Math.sign(o) * near * spread - (1 - near) * shift);
      const depth = radius * Math.cos(a) - radius;
      el.style.transform =
        `translate(-50%, -50%) translateX(${x.toFixed(1)}px) translateZ(${depth.toFixed(1)}px) ` +
        `rotateY(${a.toFixed(4)}rad) scale(${scale.toFixed(4)})`;
      el.style.opacity = away > 1.4 ? Math.max(0, 1 - (away - 1.4) * 2.5) : 1;   // 轉到背面才消失
      el.style.zIndex = 100 - Math.round(away * 10);
      el.style.setProperty('--dim', near * (0.45 + 0.27 * zoom));   // 停下來後旁邊的照片再暗一點
      el.style.setProperty('--zoom', z);
    });

    const c = idx(pos);
    if (c !== current) {
      current = c;
      items.forEach((el, i) => el.setAttribute('aria-hidden', i !== c));
    }
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!drag) pos += (target - pos) * (1 - Math.exp(-SPIN_SPEED * dt));
    if (Math.abs(target - pos) < 0.001) pos = target;

    // 停在定位、沒有在拖曳時才放大
    const settled = !drag && Math.abs(target - pos) < 0.02;
    const zoomTo = open && seen && settled ? 1 : 0;
    zoom += (zoomTo - zoom) * (1 - Math.exp(-(zoomTo ? ZOOM_IN : ZOOM_OUT) * dt));
    if (Math.abs(zoomTo - zoom) < 0.002) zoom = zoomTo;
    if (reduce) { if (!drag) pos = target; zoom = open && seen && !drag ? 1 : 0; }

    render();
    // 照片放大到一半時，介紹開始放映
    intros.forEach((el, i) => {
      const on = i === current && zoomTo === 1 && zoom > 0.45;
      if (on && !el.classList.contains('is-on')) { el.scrollTop = 0; markMore(el); }   // 每次都從頭開始看
      el.classList.toggle('is-on', on);
    });
    raf = !drag && pos === target && zoom === zoomTo ? 0 : requestAnimationFrame(tick);
  }
  function animate() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function go(delta) { target = Math.round(target) + delta; open = true; animate(); }
  function goTo(i) { go(offset(i, Math.round(target))); }
  function toggle() { open = !open; animate(); }

  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    else if (e.key === 'Escape') { open = false; animate(); }
  });

  // 拖曳、滑動
  let press = null;
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    press = { x: e.clientX, y: e.clientY, start: pos, id: e.pointerId, card: e.target.closest('.fc-item') };
  });
  stage.addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    if (!drag) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - press.y) > Math.abs(dx)) { press = null; return; }   // 其實是要上下捲動
      drag = press;
      stage.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch { /* 不支援也沒關係 */ }
    }
    pos = target = drag.start - dx / (items[0].offsetWidth * RING_SCALE * 0.85);
    animate();
  });
  function release(e) {
    if (!press || e.pointerId !== press.id) return;
    const { x, start, card } = press, dragged = !!drag;
    press = drag = null;
    stage.classList.remove('is-dragging');
    if (dragged) {
      const dx = e.clientX - x;
      target = Math.round(pos);
      if (target === Math.round(start) && Math.abs(dx) > 40) target -= Math.sign(dx);
      open = true;
      animate();
    } else if (card && e.type === 'pointerup') {
      const i = items.indexOf(card);
      if (i !== idx(target)) goTo(i);    // 點旁邊的照片：轉到正面
      else toggle();                     // 點正面的照片：放大或縮回
    }
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  // 觸控板左右滑、Shift + 滾輪
  let wheelAcc = 0, wheelLock = 0;
  stage.addEventListener('wheel', e => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;
    e.preventDefault();
    const now = Date.now();
    if (now < wheelLock) return;
    wheelAcc += dx;
    if (Math.abs(wheelAcc) > 50) { go(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; wheelLock = now + 450; }
  }, { passive: false });

  // 第一次捲到輪播時才放大，才看得到過程
  if (!seen) {
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      setTimeout(() => { seen = true; animate(); }, reduce ? 0 : 600);   // 先讓人看到 3D 環
    }, { threshold: 0.6 });
    io.observe(stage);
  }

  addEventListener('resize', () => { render(); intros.forEach(markMore); });
  render();
})();
