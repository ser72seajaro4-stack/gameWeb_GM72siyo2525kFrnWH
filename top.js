/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
window.TOP = (() => {
  const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const btn = $('.menu-btn'), menu = $('.menu');
  const open = (on, focus) => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); if (on && focus) { const c = $('#code'); if (c && !c.disabled) c.focus(); } };
  btn.addEventListener('click', () => open(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('.menu>a')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
  document.addEventListener('click', e => { if (e.target.closest('[data-menu]')) open(true, true); else if (!menu.hidden && !e.target.closest('.gnav,.code-wait,.ask') && document.contains(e.target)) open(false); });
  function hold(f) { const l = $('#library'), a = l.getBoundingClientRect().top; f(); const d = l.getBoundingClientRect().top - a; if (d && (scrollY > 200 || location.hash === '#library')) scrollBy({ top: d, behavior: 'instant' }); }
  let land = location.hash === '#library';
  for (const n of ['pointerdown', 'wheel', 'keydown']) addEventListener(n, () => { land = false; }, { once: true, passive: true });
  const arrive = () => { if (!land) return; land = false; requestAnimationFrame(() => $('#library').scrollIntoView({ behavior: 'instant' })); };
  const grid = $('#grid'), lines = () => [...grid.querySelectorAll('.line')], POS = 'playroom_line'; let pos = {};
  try { pos = JSON.parse(sessionStorage.getItem(POS)) || {}; } catch {}
  const spot = i => (history.state && history.state.folder || '') + '/' + i;
  const save = () => { try { sessionStorage.setItem(POS, JSON.stringify(pos)); } catch {} };
  grid.addEventListener('scroll', e => { const i = lines().indexOf(e.target); if (i >= 0) { pos[spot(i)] = Math.round(e.target.scrollLeft); save(); } }, { passive: true, capture: true });
  document.addEventListener('change', e => { if (e.target.id === 'sort') { pos = {}; save(); } }, true);
  const shelf = () => queueMicrotask(() => lines().forEach((l, i) => { const v = pos[spot(i)]; if (v) l.scrollLeft = v; }));
  const feat = $('#feat'); let sig = '', now = 0, picks = [];
  const day = () => Math.floor((nowMs() + 9 * 3600000) / 86400000);
  const mix = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  const pick = l => { const d = day(); return l.filter(g => !isLocked(g) && g.coverUrl).map(g => [mix(d + '/' + g.id), g]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]); };
  function go(i) {
    now = (i + picks.length) % picks.length; const g = picks[now];
    feat.querySelectorAll('.amb img,.feat-art img').forEach((e, k) => e.classList.toggle('on', k % picks.length === now));
    feat.querySelectorAll('.feat-pick button').forEach((b, k) => b.setAttribute('aria-pressed', k === now));
    feat.querySelector('h2').innerHTML = titleHtml(g); feat.querySelector('p').textContent = g.description || '';
    const a = feat.querySelector('.feat-play'); a.href = gameUrl(g); a.setAttribute('aria-label', g.title + 'を遊ぶ');
  }
  function draw(games) {
    const l = pick(games), s = l.map(g => g.id + g.coverUrl).join();
    if (s !== sig) {
      const keep = picks[now] && picks[now].id; sig = s; picks = l;
      hold(() => {
        feat.hidden = !l.length; if (!l.length) { feat.innerHTML = ''; return; }
        const im = l.map(g => `<img src="${esc(g.coverUrl)}" alt="">`).join('');
        feat.innerHTML = `<div class="amb" aria-hidden="true">${im}</div><div class="feat-art">${im}</div><div class="feat-info"><small>今日のおすすめ</small><h2></h2><a class="feat-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l16 9-16 9z"/></svg></a><p></p></div><div class="feat-pick"${l.length < 2 ? ' hidden' : ''}>${l.map(g => `<button type="button" aria-label="${esc(g.title)}"><img src="${esc(g.coverUrl)}" alt=""></button>`).join('')}</div>`;
        go(Math.max(0, l.findIndex(g => g.id === keep)));
      });
    }
    marks(games); shelf();
    if (games.length) arrive();
  }
  feat.addEventListener('click', e => { const b = e.target.closest('.feat-pick button'); if (b) go([...b.parentNode.children].indexOf(b)); });
  let x0 = 0, y0 = 0;
  feat.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  feat.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - x0; if (picks.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(t.clientY - y0) * 1.5) go(now + (dx < 0 ? 1 : -1)); });
  const rank = $('#ranking'), LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
  let order = [], mine = new Map();
  async function load() {
    if (!configured) return;
    try {
      const r = await fetch('rank/list.json?v=23596da07f'); if (!r.ok) return;
      const all = new Map((await r.json()).map(g => [g.id, g])), ids = await rpc('get_game_ranking', { p_game_ids: [...all.keys()] });
      order = ids.map(i => all.get(i)).filter(Boolean).slice(0, 10);
    } catch { return; }
    if (!order.length) return;
    rank.querySelector('ol').innerHTML = order.map((g, i) => `<li><button type="button" data-id="${esc(g.id)}"><b${i < 3 ? ' class="m"' : ''}>${i + 1}</b><span class="pic"><img src="rank/${esc(g.id)}.jpg?v=23596da07f" alt="" loading="lazy">${LOCK}</span><span><strong>${titleHtml(g)}</strong><small></small></span></button></li>`).join('');
    rank.hidden = false; marks(games);
  }
  function marks(l) {
    mine = new Map(l.map(g => [g.id, g]));
    rank.querySelectorAll('button[data-id]').forEach(b => { const g = mine.get(b.dataset.id), ok = g && !isLocked(g); b.classList.toggle('lock', !ok); b.querySelector('small').textContent = ok ? '▶ 遊ぶ' : g ? '公開前' : PLAYROOM_CODE.app ? 'コード未入力' : 'ホーム画面から遊べます'; });
  }
  const ask = $('.ask'), say = (t, p, b) => { ask.querySelector('h3').textContent = t; ask.querySelector('p').textContent = p; const g = ask.querySelector('.go'); g.textContent = b; g.hidden = !b; ask.showModal(); };
  rank.addEventListener('click', e => {
    const b = e.target.closest('button[data-id]'); if (!b) return;
    const g = mine.get(b.dataset.id), t = b.querySelector('strong').textContent;
    if (g && !isLocked(g)) location.href = gameUrl(g);
    else if (g) say(t, 'このゲームは、まだ公開前です。', '');
    else if (PLAYROOM_CODE.app) say(t, 'ゲームコードがまだ入力されていません。コードを入れると遊べます。', 'コードを入力する');
    else say(t, 'ゲームは、ホーム画面に追加した（PCではインストールした）PLAYROOMから遊べます。', '追加のしかたを見る');
  });
  ask.addEventListener('click', e => { if (e.target === ask || e.target.closest('button')) ask.close(); if (e.target.closest('.go')) open(true, true); });
  const hero = $('.hero'), cv = $('.deco canvas'), x = cv.getContext('2d'); let P = [], raf = 0, w = 0, k = 0, t0 = 0, seen = true;
  function fit() {
    document.documentElement.style.setProperty('--hh', hero.offsetTop + hero.offsetHeight + 'px');
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, K = cv.clientHeight; if (!W || W === w && K === k) return;
    w = W; k = K; cv.width = w * d; cv.height = k * d; x.setTransform(d, 0, 0, d, 0, 0);
    P = Array.from({ length: Math.min(120, Math.round(w * k / 5200)) }, () => ({ x: Math.random() * w, y: Math.random() * k, r: Math.random() ** 3 * 2 + .6, v: Math.random() * 9 + 4, s: Math.random() * 6.3, f: Math.random() * .9 + .5 }));
    if (still) dust(0);
  }
  function dust(t) {
    const dt = Math.min(.05, Math.max(0, t - t0) / 1000); t0 = t; x.clearRect(0, 0, w, k);
    for (const p of P) {
      p.y -= p.v * dt; p.x += Math.sin(t / 2600 + p.s) * 5 * dt; if (p.y < -8) { p.y = k + 8; p.x = Math.random() * w; }
      const a = (.35 + .65 * Math.abs(Math.sin(t / 1000 * p.f + p.s))) * Math.min(1, p.y / 60, (k - p.y) / 200); if (a <= 0) continue;
      const R = p.r * 4, g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
      g.addColorStop(0, `rgba(255,236,190,${a})`); g.addColorStop(.22, `rgba(232,193,112,${a * .8})`); g.addColorStop(1, 'rgba(214,165,80,0)');
      x.fillStyle = g; x.fillRect(p.x - R, p.y - R, R * 2, R * 2);
    }
    if (!still && seen) raf = requestAnimationFrame(dust);
  }
  fit(); addEventListener('resize', fit);
  if (!still) new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(dust); }).observe(cv);
  return { draw, load, open };
})();
