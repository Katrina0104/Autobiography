/* 粒子球滑鼠浮標
   1. 把粒子平均撒在一顆球的表面
   2. 每一格畫面讓球自轉，再把 3D 位置換算成畫面上的 2D 位置
   3. 每顆粒子追滑鼠的速度不同：快速移動時散成尾巴，停下來又聚成球 */
(() => {
  const COUNT = 90;         // 粒子數量
  const RADIUS = 17;        // 平常的球半徑（px）
  const RADIUS_LINK = 28;   // 移到可以點的東西上時的半徑
  const RADIUS_PRESS = 9;   // 按住滑鼠時的半徑
  const SPIN = 1.3;         // 自轉速度（每秒幾弧度）
  const BURST = 420;        // 點擊時往外噴的力道

  // 觸控裝置沒有滑鼠；開了「減少動態效果」的人維持原本的箭頭
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const CLICKABLE = 'a, button, summary, .fc-item';
  const root = document.documentElement;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dot = document.createElement('div');
  canvas.className = 'cursor-canvas';
  dot.className = 'cursor-dot';
  canvas.setAttribute('aria-hidden', 'true');
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(canvas, dot);

  // 顏色直接用 base.css 的變數，改配色時浮標會一起變
  const css = getComputedStyle(root);
  const color = name => css.getPropertyValue(name).trim();
  // 每 6 顆一輪：紫、白、紫、橘、紫、白。混入白色，移到紫色按鈕上才看得見
  const colors = ['--accent', '--ink', '--accent', '--accent-2', '--accent', '--ink'].map(color);

  // 黃金角螺旋：讓點平均分布在球面上，不會擠在兩極
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const particles = Array.from({ length: COUNT }, (_, i) => {
    const y = 1 - 2 * (i + 0.5) / COUNT;
    const ring = Math.sqrt(1 - y * y);
    return {
      ux: Math.cos(i * GOLDEN) * ring, uy: y, uz: Math.sin(i * GOLDEN) * ring,  // 球面上的位置
      cx: 0, cy: 0,                       // 這顆粒子目前追到的中心點
      bx: 0, by: 0,                       // 點擊噴開的位移
      vx: 0, vy: 0,                       // 點擊噴開的速度
      follow: 9 + Math.random() * 17,     // 追滑鼠的速度，越大越緊
      color: colors[i % colors.length],
    };
  });

  const mouse = { x: 0, y: 0, over: false, down: false };
  let radius = RADIUS, angle = 0, last = 0, frame = 0;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);   // 高解析螢幕也清楚
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.05);   // 距離上一格幾秒，不同更新率的螢幕速度才會一樣
    last = now;
    angle += SPIN * dt;
    const target = mouse.down ? RADIUS_PRESS : mouse.over ? RADIUS_LINK : RADIUS;
    radius += (target - radius) * (1 - Math.exp(-12 * dt));
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const friction = Math.exp(-5 * dt), back = Math.exp(-6 * dt);

    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of particles) {
      const ease = 1 - Math.exp(-p.follow * dt);
      p.cx += (mouse.x - p.cx) * ease;
      p.cy += (mouse.y - p.cy) * ease;
      p.vx *= friction; p.vy *= friction;
      p.bx = (p.bx + p.vx * dt) * back;
      p.by = (p.by + p.vy * dt) * back;

      // 繞直軸自轉，再稍微往前傾，才看得出是一顆球
      const x = p.ux * cos + p.uz * sin;
      const z0 = p.uz * cos - p.ux * sin;
      const y = p.uy * 0.92 - z0 * 0.39;
      const z = p.uy * 0.39 + z0 * 0.92;
      const depth = (z + 1) / 2;          // 0 = 最後面，1 = 最前面

      ctx.globalAlpha = 0.2 + 0.8 * depth;   // 越前面越亮、越大
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.cx + p.bx + x * radius, p.cy + p.by + y * radius, 0.6 + 1.1 * depth, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  }

  function show() {
    for (const p of particles) {          // 直接聚在滑鼠旁，不要從角落飛過來
      p.cx = mouse.x; p.cy = mouse.y;
      p.bx = p.by = p.vx = p.vy = 0;
    }
    root.classList.add('has-orb');
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function hide() {
    cancelAnimationFrame(frame);          // 看不到時就停止計算，省電
    frame = 0;
    mouse.down = false;
    root.classList.remove('has-orb');
  }

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return hide();
    mouse.x = e.clientX; mouse.y = e.clientY;
    dot.style.transform = `translate(${mouse.x}px, ${mouse.y}px)`;
    if (!frame) show();
  }, { passive: true });

  addEventListener('pointerover', e => {
    mouse.over = e.target instanceof Element && !!e.target.closest(CLICKABLE);
  });

  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return hide();
    mouse.down = true;
    for (const p of particles) {
      const a = Math.random() * Math.PI * 2, power = BURST * (0.4 + Math.random());
      p.vx = Math.cos(a) * power;
      p.vy = Math.sin(a) * power;
    }
  });
  addEventListener('pointerup', () => { mouse.down = false; });
  addEventListener('pointercancel', () => { mouse.down = false; });
  root.addEventListener('pointerleave', hide);
  addEventListener('blur', () => { mouse.down = false; });
  addEventListener('resize', resize);
  resize();
})();
