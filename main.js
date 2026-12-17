/* Berrio — main script (vanilla JS, no build step) */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const money = n => '$' + n.toFixed(2);
const safe = fn => { try { fn(); } catch (e) { console.error(e); } };

/* ============ cup illustration (inline SVG) ============ */
let uid = 0;
function cupSVG(o = {}) {
  const { c1 = '#ff9bb0', c2 = '#ff6f8e', level = 0.62, ice = true, mint = false, chia = false, cream = false, berry = true } = o;
  const id = 'cp' + (++uid), top = 40, bot = 246, y = Math.round(bot - (bot - top - 12) * level);
  const glass = 'M38 36 L162 36 L149 238 Q148 248 138 248 L62 248 Q52 248 51 238 Z';
  const iceCubes = ice ? `
    <g fill="rgba(255,255,255,.42)" stroke="rgba(255,255,255,.95)" stroke-width="1.6">
      <rect x="62" y="${y - 10}" width="30" height="30" rx="6" transform="rotate(-14 77 ${y + 5})"/>
      <rect x="108" y="${y + 10}" width="28" height="28" rx="6" transform="rotate(12 122 ${y + 24})"/>
      <rect x="78" y="${y + 46}" width="26" height="26" rx="6" transform="rotate(-6 91 ${y + 59})"/>
    </g>` : '';
  const chiaDots = chia ? Array.from({ length: 22 }, (_, i) => `<circle cx="${58 + (i * 37) % 86}" cy="${y + 14 + (i * 53) % (bot - y - 30)}" r="2.2" fill="#3a2a2a" opacity=".75"/>`).join('') : '';
  const creamTop = cream ? `
    <g transform="translate(0 ${y < 80 ? 0 : -6})">
      <ellipse cx="100" cy="34" rx="58" ry="14" fill="#fff"/><ellipse cx="100" cy="22" rx="44" ry="13" fill="#fff"/>
      <ellipse cx="100" cy="11" rx="30" ry="11" fill="#fff"/><path d="M100 -6c8 4 10 10 0 14-10-4-8-10 0-14Z" fill="#fff"/>
      <ellipse cx="86" cy="22" rx="12" ry="4" fill="#ffe6ea" opacity=".9"/>
    </g>` : '';
  const mintTop = mint ? `
    <g transform="translate(138 22) rotate(18)"><ellipse cx="0" cy="-14" rx="11" ry="20" fill="#37b36b" transform="rotate(-24)"/><ellipse cx="14" cy="-8" rx="10" ry="18" fill="#2b9a58" transform="rotate(30)"/><path d="M0 0v-26" stroke="#1e7a42" stroke-width="1.6" transform="rotate(-24)"/></g>` : '';
  const berryTop = berry ? `<use href="#i-berry" x="${cream ? 78 : 118}" y="${cream ? -22 : -16}" width="${cream ? 40 : 48}" height="${cream ? 45 : 54}" transform="rotate(${cream ? 0 : 14} 130 10)"/>` : '';
  return `<svg viewBox="0 -30 200 290" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Juice cup">
  <defs>
    <clipPath id="${id}c"><path d="${glass}"/></clipPath>
    <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <pattern id="${id}s" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="16" height="16" fill="#fff"/><rect width="8" height="16" fill="#e5283c"/></pattern>
  </defs>
  <path d="${glass}" fill="rgba(255,255,255,.55)"/>
  <g clip-path="url(#${id}c)">
    <path d="M20 ${y} Q45 ${y - 10} 70 ${y} T120 ${y} T170 ${y} T220 ${y} V270 H20Z" fill="url(#${id}l)"/>
    <path d="M20 ${y + 6} Q45 ${y - 4} 70 ${y + 6} T120 ${y + 6} T170 ${y + 6} T220 ${y + 6} V270 H20Z" fill="#fff" opacity=".18"/>
    <ellipse cx="100" cy="${y + 4}" rx="62" ry="6" fill="#fff" opacity=".22"/>
    ${chiaDots}${iceCubes}
  </g>
  <g transform="rotate(9 118 100)"><rect x="112" y="-16" width="11" height="236" rx="5.500" fill="url(#${id}s)"/></g>
  <g clip-path="url(#${id}c)"><path d="M44 52 L56 52 L66 226 L58 226 Z" fill="#fff" opacity=".5"/><path d="M140 56 L146 56 L140 200 L136 200 Z" fill="#fff" opacity=".3"/></g>
  <path d="${glass}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3"/>
  <path d="${glass}" fill="none" stroke="rgba(180,40,60,.18)" stroke-width="1"/>
  <ellipse cx="100" cy="36" rx="62" ry="6.500" fill="rgba(255,255,255,.35)" stroke="rgba(255,255,255,.95)" stroke-width="2"/>
  ${creamTop}${mintTop}${berryTop}
</svg>`;
}

/* ============ cart ============ */
const cart = new Map();
const cartBtn = $('#cartBtn'), cartCount = $('#cartCount'), drawer = $('#drawer'), scrim = $('#scrim');
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function addToCart(item) {
  const cur = cart.get(item.id); cart.set(item.id, cur ? { ...cur, qty: cur.qty + 1 } : { ...item, qty: 1 });
  renderCart(); cartBtn.classList.remove('bump'); void cartBtn.offsetWidth; cartBtn.classList.add('bump');
  toast(item.name + ' added to cart 🍓');
}
function renderCart() {
  const list = $('#drList'); let total = 0, count = 0;
  list.innerHTML = '';
  if (!cart.size) list.innerHTML = '<div class="dr-empty"><svg viewBox="0 0 100 112"><use href="#i-berry"/></svg><p>Your cart is empty.<br>Add something berry nice!</p></div>';
  cart.forEach((it, id) => {
    total += it.price * it.qty; count += it.qty;
    const row = document.createElement('div'); row.className = 'dr-item';
    row.innerHTML = `<div class="th"><svg viewBox="0 0 100 112"><use href="#i-berry"/></svg></div>
      <div class="in"><b>${it.name}</b><small>${it.note || ''}</small>
      <div class="qty"><button aria-label="Less">−</button><span>${it.qty}</span><button aria-label="More">+</button></div></div>
      <div class="pr">${money(it.price * it.qty)}</div>`;
    const [minus, plus] = $$('button', row);
    minus.onclick = () => { it.qty > 1 ? it.qty-- : cart.delete(id); renderCart(); };
    plus.onclick = () => { it.qty++; renderCart(); };
    list.appendChild(row);
  });
  $('#drTotal').textContent = money(total);
  cartCount.textContent = count; cartCount.classList.toggle('has', count > 0);
}
function openCart(on) { drawer.classList.toggle('on', on); scrim.classList.toggle('on', on); drawer.setAttribute('aria-hidden', !on); document.body.classList.toggle('lock', on); }
cartBtn.onclick = () => openCart(true); $('#cartClose').onclick = scrim.onclick = () => openCart(false);
$('#checkout').onclick = () => { if (!cart.size) return toast('Your cart is empty'); openCart(false); cart.clear(); renderCart(); toast('Thanks! This is a demo checkout — connect your payment/WhatsApp here.'); };
addEventListener('keydown', e => { if (e.key === 'Escape') openCart(false); });

/* ============ flavor cards ============ */
const FLAVORS = [
  { id: 'milk', name: 'Classic Strawberry Milk', desc: 'Fresh berries, cold creamy milk and a crown of ice.', price: 6.50, tag: 'Bestseller', c1: '#ffa6b8', c2: '#ff7894', bg: ['#ffd5dc', '#ffeef0'], o: {} },
  { id: 'lemo', name: 'Strawberry Lemonade', desc: 'Zesty lemon meets sweet berries. Sunshine in a glass.', price: 5.95, tag: 'Dairy free', c1: '#ff8f85', c2: '#ffb26b', bg: ['#ffe0d3', '#fff3ec'], o: { level: .66 } },
  { id: 'blast', name: 'Berry Blast Smoothie', desc: 'Strawberry, banana and yogurt blended thick and silky.', price: 6.95, tag: 'New', c1: '#f7b0cf', c2: '#e873a8', bg: ['#fbd6e6', '#fff0f6'], o: { chia: true } },
  { id: 'mint', name: 'Strawberry Mint Cooler', desc: 'Muddled mint, a squeeze of lime and crushed ice.', price: 5.75, tag: 'Refreshing', c1: '#ff6f8c', c2: '#ff3f62', bg: ['#ffd0d8', '#ffeef1'], o: { mint: true } },
  { id: 'fizz', name: 'Watermelon Berry Fizz', desc: 'Juicy watermelon and strawberry with a sparkling twist.', price: 6.25, tag: 'Dairy free', c1: '#ff5675', c2: '#ff2b50', bg: ['#ffc9d3', '#ffe9ed'], o: { level: .7, mint: true } },
  { id: 'shake', name: 'Strawberry Cream Shake', desc: 'Thick, dreamy shake topped with whipped cream.', price: 7.50, tag: 'Treat', c1: '#ffc7d4', c2: '#ff98b0', bg: ['#ffe3e8', '#fff7f8'], o: { cream: true, ice: false, level: .56, berry: false } },
];
safe(() => {
  const host = $('#cards');
  host.innerHTML = FLAVORS.map((f, i) => `
  <article class="card3d tilt rv" style="--d:${(i % 3) * .12}s"><div class="tin">
    <span class="tag">${f.tag}</span>
    <div class="card-art" style="--c1:${f.bg[0]};--c2:${f.bg[1]}">
      <svg class="pop p1" viewBox="0 0 100 112"><use href="#i-berry"/></svg>
      <svg class="pop p2" viewBox="0 0 100 112"><use href="#i-berry"/></svg>
      <svg class="pop p3" viewBox="0 0 100 112"><use href="#i-berry"/></svg>
      <div class="cup">${cupSVG({ c1: f.c1, c2: f.c2, ...f.o })}</div>
    </div>
    <h3>${f.name}</h3><p class="desc">${f.desc}</p>
    <div class="card-foot"><span class="price">${money(f.price)}</span><button class="add" data-id="${f.id}">Add <b>+</b></button></div>
  </div></article>`).join('');
  host.addEventListener('click', e => {
    const b = e.target.closest('.add'); if (!b) return;
    const f = FLAVORS.find(x => x.id === b.dataset.id); addToCart({ id: f.id, name: f.name, price: f.price, note: 'Regular' });
  });
});

/* ============ mixer ============ */
safe(() => {
  const BASES = [
    { n: 'Strawberry Milk', c: '#ff9bb0', c2: '#ff6f8e', p: 5.50 },
    { n: 'Lemonade Fizz', c: '#ff8f85', c2: '#ffb26b', p: 5.00 },
    { n: 'Berry Yogurt', c: '#f7b0cf', c2: '#e873a8', p: 5.75 },
    { n: 'Watermelon Splash', c: '#ff5675', c2: '#ff2b50', p: 5.50 },
  ];
  const SIZES = [{ n: 'Small', ml: '300ml', f: 1, l: .5 }, { n: 'Medium', ml: '450ml', f: 1.25, l: .62 }, { n: 'Large', ml: '600ml', f: 1.5, l: .74 }];
  const EXTRAS = [{ k: 'ice', n: 'Extra ice', p: 0, on: true }, { k: 'mint', n: 'Fresh mint', p: 0.50 }, { k: 'chia', n: 'Chia seeds', p: 0.75 }, { k: 'cream', n: 'Whipped cream', p: 1.00 }];
  const st = { b: 0, s: 1, x: { ice: true } };
  const baseEl = $('#mxBase'), sizeEl = $('#mxSize'), exEl = $('#mxExtra'), cup = $('#mxCup');
  baseEl.innerHTML = BASES.map((b, i) => `<button class="chip" data-i="${i}" style="--c:${b.c}"><i></i>${b.n}</button>`).join('');
  sizeEl.innerHTML = SIZES.map((s, i) => `<button class="chip" data-i="${i}">${s.n} <small>${s.ml}</small></button>`).join('');
  exEl.innerHTML = EXTRAS.map(x => `<button class="chip" data-k="${x.k}">${x.n}${x.p ? ` <small>+${money(x.p)}</small>` : ''}</button>`).join('');
  const price = () => Math.round((BASES[st.b].p * SIZES[st.s].f + EXTRAS.reduce((a, x) => a + (st.x[x.k] ? x.p : 0), 0)) * 4) / 4;
  function paint(anim) {
    $$('.chip', baseEl).forEach((c, i) => c.classList.toggle('on', i === st.b));
    $$('.chip', sizeEl).forEach((c, i) => c.classList.toggle('on', i === st.s));
    $$('.chip', exEl).forEach(c => c.classList.toggle('on', !!st.x[c.dataset.k]));
    const b = BASES[st.b];
    cup.innerHTML = cupSVG({ c1: b.c, c2: b.c2, level: SIZES[st.s].l, ice: !!st.x.ice, mint: !!st.x.mint, chia: !!st.x.chia, cream: !!st.x.cream, berry: !st.x.cream });
    if (anim) { cup.classList.remove('pop-in'); void cup.offsetWidth; cup.classList.add('pop-in'); }
    $('#mxPrice').textContent = money(price());
  }
  baseEl.onclick = e => { const c = e.target.closest('.chip'); if (c) { st.b = +c.dataset.i; paint(true); } };
  sizeEl.onclick = e => { const c = e.target.closest('.chip'); if (c) { st.s = +c.dataset.i; paint(true); } };
  exEl.onclick = e => { const c = e.target.closest('.chip'); if (c) { st.x[c.dataset.k] = !st.x[c.dataset.k]; paint(true); } };
  $('#mxAdd').onclick = () => {
    const ex = EXTRAS.filter(x => st.x[x.k]).map(x => x.n).join(', ');
    const note = SIZES[st.s].n + (ex ? ' · ' + ex : '');
    addToCart({ id: 'custom-' + st.b + st.s + Object.keys(st.x).filter(k => st.x[k]).sort().join(''), name: 'Custom ' + BASES[st.b].n, price: price(), note });
  };
  paint(false);
  // 3D tilt of the cup on mouse move
  const stage = $('#mxStage');
  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    cup.style.setProperty('--ry', (px * 26) + 'deg'); cup.style.setProperty('--rx', (-py * 18) + 'deg');
    $$('.mx-b', stage).forEach(b => { const d = +b.dataset.depth || 30; b.style.translate = `${px * -d}px ${py * -d}px`; });
  });
  stage.addEventListener('pointerleave', () => { cup.style.setProperty('--ry', '0deg'); cup.style.setProperty('--rx', '0deg'); $$('.mx-b', stage).forEach(b => b.style.translate = '0 0'); });
});

/* ============ reviews 3D ring ============ */
safe(() => {
  const REV = [
    { n: 'Emily K.', r: 'Regular', t: 'The strawberry milk tastes like actual strawberries, not candy. I come every weekend now!' },
    { n: 'Tyler R.', r: 'Student', t: 'The lemonade fizz saved my summer. So cold, so fresh, and the cup looks amazing in photos.' },
    { n: 'Sarah M.', r: 'Mom of two', t: 'My kids beg for the Berry Blast. I love that it is made with real fruit and no artificial colours.' },
    { n: 'Brandon A.', r: 'Office team', t: 'We ordered 20 cups for a team meeting. Everyone loved it, delivery was on time and still ice cold.' },
    { n: 'Chloe T.', r: 'Foodie', t: 'Build-your-own is genius. Watermelon base with mint and chia — I am obsessed.' },
    { n: 'Mason F.', r: 'Gym buddy', t: 'Light, refreshing and not too sweet. The best post-workout drink in town, hands down.' },
  ];
  const ring = $('#ring'), n = REV.length; let idx = 0, drag = null, auto;
  ring.innerHTML = REV.map(r => `<article class="rc"><div><div class="stars">${'<svg><use href="#i-star"/></svg>'.repeat(5)}</div><p>“${r.t}”</p></div><div class="who"><span class="av">${r.n[0]}</span><div><b>${r.n}</b><small>${r.r}</small></div></div></article>`).join('');
  const cards = $$('.rc', ring);
  let base = 0;
  function layout() {
    const w = cards[0].offsetWidth, R = Math.round((w / 2 + 28) / Math.tan(Math.PI / n));
    cards.forEach((c, i) => c.style.transform = `rotateY(${i * 360 / n}deg) translateZ(${R}px)`);
    ring.dataset.r = R; setRot();
  }
  function setRot() { ring.style.transform = `translateZ(-${ring.dataset.r}px) rotateY(${-idx * 360 / n + base}deg)`; }
  const go = d => { idx += d; base = 0; setRot(); restart(); };
  $('#rNext').onclick = () => go(1); $('#rPrev').onclick = () => go(-1);
  const restart = () => { clearInterval(auto); if (!reduce) auto = setInterval(() => go(1), 4500); };
  const scene = $('#ringScene');
  scene.addEventListener('pointerdown', e => { drag = e.clientX; ring.style.transition = 'none'; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', e => { if (drag === null) return; base = (e.clientX - drag) * .25; setRot(); });
  const end = () => { if (drag === null) return; drag = null; ring.style.transition = ''; const d = Math.round(-base / (360 / n)); idx += d; base = 0; setRot(); restart(); };
  scene.addEventListener('pointerup', end); scene.addEventListener('pointercancel', end);
  addEventListener('resize', layout); layout(); restart();
});

/* ============ nav, reveal, counters, misc ============ */
safe(() => {
  $('#yr').textContent = new Date().getFullYear();
  const burger = $('#burger'), links = $('#links');
  burger.onclick = () => { const o = !links.classList.contains('open'); links.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
  $$('a', links).forEach(a => a.addEventListener('click', () => { links.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));
  $('#news').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('Welcome to the Berry Club! 🍓'); });

  // marquee
  const words = ['Real strawberries', 'Ice cold', 'Poured fresh', 'Zero artificial colours', 'Sip the summer'];
  $$('.mq-in').forEach((el, k) => {
    const set = words.map(w => `<span>${w}<svg viewBox="0 0 100 112"><use href="#i-berry"/></svg></span>`).join('');
    el.innerHTML = set + set + set + set;
  });

  // reveal on view
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  // counters
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, suf = el.dataset.suf || '', t0 = performance.now();
    (function tick(t) { const p = clamp((t - t0) / 1600, 0, 1), v = to * (1 - Math.pow(1 - p, 4)); el.textContent = v.toFixed(dec) + suf; if (p < 1) requestAnimationFrame(tick); })(t0);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => co.observe(el));

  // tilt cards
  if (fine) $$('.tilt').forEach(el => {
    const tin = $('.tin', el);
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; el.classList.add('hov'); tin.style.setProperty('--ry', (px * 16) + 'deg'); tin.style.setProperty('--rx', (-py * 14) + 'deg'); });
    el.addEventListener('pointerleave', () => { el.classList.remove('hov'); tin.style.setProperty('--ry', '0deg'); tin.style.setProperty('--rx', '0deg'); });
  });

  // join section: mouse parallax of berries
  const join = $('#joinIn');
  if (fine) join.addEventListener('pointermove', e => {
    const r = join.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    $$('.jb', join).forEach(b => { const d = +b.dataset.depth; b.style.translate = `${-px * d}px ${-py * d}px`; });
  });
});

/* ============ hero image sequence ============ */
const FRAMES = 192, frames = new Array(FRAMES);
const seq = $('#seq'), sctx = seq.getContext('2d');
let loaded = 0;
const fpath = i => `assets/frames/f${String(i + 1).padStart(3, '0')}.webp`;
function loadFrames() {
  return new Promise(res => {
    const done = () => { loaded++; const pct = Math.round(loaded / FRAMES * 100); $('#ldPct').textContent = pct; $('#ldFill').style.clipPath = `inset(${100 - pct}% 0 0 0)`; if (loaded >= FRAMES) res(); };
    // first frame first, then in order
    for (let i = 0; i < FRAMES; i++) { const im = new Image(); im.decoding = 'async'; im.onload = im.onerror = done; im.src = fpath(i); frames[i] = im; }
    setTimeout(res, 9000);
  });
}
let sw = 0, sh = 0, lastDrawn = -1, cur = 0;
function sizeSeq() {
  const dpr = 1;
  sw = seq.width = Math.round(innerWidth * dpr); sh = seq.height = Math.round(innerHeight * dpr); lastDrawn = -1;
}
const bmp = new Map(), pend = new Set();
function want(i) {
  if (i < 0 || i >= FRAMES || bmp.has(i) || pend.has(i)) return;
  const im = frames[i]; if (!im || !im.naturalWidth) return;
  pend.add(i);
  createImageBitmap(im).then(b => { pend.delete(i); bmp.set(i, b); }).catch(() => pend.delete(i));
}
let lastWant = -99;
function drawFrame(i) {
  if (Math.abs(i - lastWant) >= 1) {      // keep a window of pre-decoded frames around the playhead
    lastWant = i;
    for (let k = i - 6; k <= i + 18; k++) want(k);
    for (const [k, b] of bmp) if (k < i - 24 || k > i + 40) { b.close(); bmp.delete(k); }
  }
  let src = bmp.get(i), exact = !!src;
  if (!src) { for (let d = 1; d <= 8 && !src; d++) src = bmp.get(i - d) || bmp.get(i + d); }
  if (!src) { const im = frames[i]; if (!im || !im.naturalWidth) return; src = im; }
  const portrait = sw < sh * 0.9;
  const key = i + (portrait ? ':' + Math.round(Math.min(cur, 0.07) * 400) : '') + (exact ? '' : 'x');
  if (key === lastDrawn && exact) return;
  const iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height;
  const s = portrait ? sh * 0.8 / ih : Math.max(sw / iw, sh / ih), w = iw * s, h = ih * s;
  // on phones the glass starts on the left of the frame, then moves to the centre — follow it
  let dx = (sw - w) / 2;
  if (portrait) { const q = clamp(cur / 0.07, 0, 1), fx = lerp(0.27, 0.5, q * q * (3 - 2 * q)); dx = clamp(sw / 2 - fx * w, sw - w, 0); }
  sctx.drawImage(src, dx, (sh - h) / 2, w, h); lastDrawn = key;
}

/* ============ buttery smooth scrolling (mouse wheel) ============ */
const smoothOK = !reduce && fine;
let sTarget = scrollY, sLast = scrollY;
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
function smoothTick(dt) {
  if (!smoothOK) return;
  if (Math.abs(scrollY - sLast) > 2) sTarget = scrollY;            // scrollbar drag / keyboard / anchor: follow it
  const d = sTarget - scrollY;
  if (Math.abs(d) > 0.4) { const next = scrollY + d * (1 - Math.exp(-dt * 6)); scrollTo(0, next); sLast = scrollY; } else { sLast = scrollY; }
}
if (smoothOK) {
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || e.target.closest('.drawer')) return;
    if (document.body.classList.contains('lock')) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    sTarget = clamp((Math.abs(sTarget - scrollY) < 1 ? scrollY : sTarget) + dy, 0, maxScroll());
  }, { passive: false });
  addEventListener('keydown', e => {
    const k = e.key, tag = (e.target.tagName || '').toLowerCase(); if (['input', 'textarea', 'select'].includes(tag)) return;
    const map = { ArrowDown: 90, ArrowUp: -90, PageDown: innerHeight * .85, PageUp: -innerHeight * .85, ' ': e.shiftKey ? -innerHeight * .85 : innerHeight * .85, Home: -1e9, End: 1e9 };
    if (!(k in map)) return; e.preventDefault(); sTarget = clamp(sTarget + map[k], 0, maxScroll());
  });
}
// anchor links
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href'); if (id.length < 2) { if (id === '#') e.preventDefault(); return; }
  const el = document.querySelector(id); if (!el) return;
  e.preventDefault();
  const top = id === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - (el.classList.contains('sec') ? 40 : 0);
  if (smoothOK) { sTarget = clamp(top, 0, maxScroll()); } else scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
});

/* ============ master loop ============ */
const hero = $('#top'), word = $('#heroWord'), intro = $('#intro'), caps = $$('.cap'), dots = $$('#dots li'), hint = $('#hint');
const anat = $('#anatomy'), steps = $$('#anSteps li'), bar = $('#bar'), nav = $('#nav');
const mouse = { x: 0, y: 0 };
const mqs = $$('.mq-in'), fb = $('.f-big'), footEl = $('#footer');
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
let curY = 0, lastT = performance.now(), back = null, an = null, stl = [];

function sectionProgress(el) { const r = el.getBoundingClientRect(); return clamp(-r.top / (el.offsetHeight - innerHeight), 0, 1); }

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastT) / 1000, .05); lastT = now; const t = now / 1000;
  smoothTick(dt);
  const y = scrollY; curY = lerp(curY, y, reduce ? 1 : (smoothOK ? .5 : .16));

  // progress bar + nav hide
  bar.style.transform = `scaleX(${clamp(y / (document.documentElement.scrollHeight - innerHeight), 0, 1)})`;

  // hero
  const hr = hero.getBoundingClientRect();
  if (hr.bottom > 0 && hr.top < innerHeight) {
    const p = sectionProgress(hero); cur = lerp(cur, p, reduce ? 1 : .12);
    drawFrame(clamp(Math.round(cur * (FRAMES - 1)), 0, FRAMES - 1));
    word.style.transform = `translate3d(0,${-cur * 10}vh,0) scale(${1 + cur * .45})`;
    word.style.opacity = String(1 - clamp((cur - .8) / .2, 0, 1) * .7);
    const io = 1 - clamp((cur - .045) / .05, 0, 1);
    intro.style.opacity = io; intro.style.setProperty('--iy', ((1 - io) * -30) + 'px'); intro.style.setProperty('--is', 1 - (1 - io) * .06); intro.style.pointerEvents = io < .2 ? 'none' : 'auto';
    hint.style.opacity = 1 - clamp(cur / .04, 0, 1);
    let active = -1;
    caps.forEach((c, i) => { const on = cur >= +c.dataset.from && cur < +c.dataset.to; c.classList.toggle('on', on); c.classList.toggle('out', !on && cur >= +c.dataset.to); if (on) active = i; });
    dots.forEach((d, i) => d.classList.toggle('on', i === active));
  }

  // anatomy
  if (an) { const ar = anat.getBoundingClientRect(); if (ar.bottom > -50 && ar.top < innerHeight + 50) {
    const p = sectionProgress(anat); an.update(p, t, mouse);
    const si = clamp(Math.floor(p * 4), 0, 3); steps.forEach((s, i) => s.classList.toggle('on', i === si));
  } }

  // scroll-linked 3D lean on grids, marquee, footer
  stl.forEach(el => { const r = el.getBoundingClientRect(), c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; el.style.setProperty('--sx', clamp(c * 9, -9, 9).toFixed(2) + 'deg'); });
  mqs.forEach(el => { const dir = +el.dataset.dir, off = (y * .35 * dir) % (el.scrollWidth / 4); el.style.transform = `translate3d(${dir < 0 ? -off : off - el.scrollWidth / 4}px,0,0)`; });
  if (fb) { const r = footEl.getBoundingClientRect(); fb.style.setProperty('--fy', clamp((r.top - innerHeight) * .05, -40, 0) + 'px'); }

  // WebGL backdrop
  if (back) back.update(curY, t, dt, mouse);
}
const links_open = () => $('#links').classList.contains('open');

/* ============ boot ============ */
let layoutH = 0;
function relayout() { if (!back) return; back.resize(); layoutH = document.documentElement.scrollHeight; back.layout(layoutH); an && an.resize(); sizeSeq(); }

(async function boot() {
  sizeSeq(); stl = $$('[data-st]');
  const loading = loadFrames();
  // 3D scene (loaded in parallel; if WebGL fails the site still works)
  const sceneReady = import('./scene3d.js').then(m => {
    try { back = m.initBackdrop($('#bg3d')); } catch (e) { console.warn('Backdrop 3D disabled', e); $('#bg3d').remove(); }
    try { an = m.initAnatomy($('#anCanvas')); } catch (e) { console.warn('Anatomy 3D disabled', e); }
  }).catch(e => console.warn('3D unavailable', e));
  await Promise.all([loading, sceneReady]);
  lastDrawn = -1; drawFrame(0);
  relayout();
  requestAnimationFrame(frame);
  $('#loader').classList.add('done');
  document.body.classList.add('ready');
  let lastW = innerWidth;
  addEventListener('resize', () => { clearTimeout(relayout.t); relayout.t = setTimeout(() => { if (innerWidth !== lastW) { lastW = innerWidth; relayout(); } else { back && back.resize(); an && an.resize(); sizeSeq(); } }, 200); });
  // document height can change once fonts/layout settle
  document.fonts && document.fonts.ready.then(() => setTimeout(relayout, 300));
  setTimeout(() => { if (document.documentElement.scrollHeight !== layoutH) relayout(); }, 1500);
})();
