/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
window.SHELF = (() => {
  const KEY = 'playroom_shelf', $ = s => document.querySelector(s);
  let app, mem = null, editing = false, d = null, sheet, topY = 0, dragged = 0, sayT = 0;
  const key = e => typeof e === 'string' ? 'g:' + e : 'f:' + e.id;
  const at = () => history.state && history.state.folder || null;
  const folderOf = (s, id) => s.top.find(e => typeof e !== 'string' && e.id === id);
  const boxOf = (s, id) => s.top.find(e => typeof e !== 'string' && e.items.includes(id)) || null;
  function read() {
    let raw = mem; if (!raw) try { raw = JSON.parse(localStorage.getItem(KEY)); } catch {}
    const seen = new Set(), one = x => typeof x === 'string' && !seen.has(x) && !!seen.add(x), top = [];
    for (const e of raw && Array.isArray(raw.top) ? raw.top : []) {
      if (typeof e === 'string') { if (one(e)) top.push(e); }
      else if (e && typeof e.id === 'string' && !seen.has('/' + e.id)) { seen.add('/' + e.id); top.push({ id: e.id, name: String(e.name || 'フォルダ').slice(0, 20), items: (Array.isArray(e.items) ? e.items : []).filter(one) }); }
    }
    for (const g of app.games()) if (one(g.id)) top.push(g.id);
    return { top };
  }
  function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); mem = null; } catch { mem = s; } }
  const change = f => { const s = read(), r = f(s); write(s); return r; };
  const here = s => { const f = at() && folderOf(s, at()); return f ? f.items : s.top; };
  function view() {
    const s = read(), m = new Map(app.games().map(g => [g.id, g])), pick = l => l.map(i => m.get(i)).filter(Boolean), f = at() && folderOf(s, at());
    const list = f ? pick(f.items).map(game => ({ game })) : s.top.map(e => typeof e === 'string' ? { game: m.get(e) } : { folder: e, games: pick(e.items) }).filter(e => e.folder || e.game);
    return { folder: f || null, list };
  }
  function order(keys) { change(s => { const l = here(s), m = new Map(l.map(e => [key(e), e])), q = keys.map(k => m.get(k)).filter(Boolean), on = new Set(q); const n = l.map(e => on.has(e) ? q.shift() : e); l.splice(0, l.length, ...n); }); }
  function step(k, to) {
    const ks = view().list.map(e => key(e.folder || e.game.id)), i = ks.indexOf(k); if (i < 0) return;
    ks.splice(i, 1); ks.splice(to === 'first' ? 0 : to === 'last' ? ks.length : Math.max(0, i + to), 0, k); order(ks);
  }
  function put(s, id, to) {
    const from = boxOf(s, id), f = to && folderOf(s, to); if (from === (f || null) || (to && !f)) return;
    if (from) from.items.splice(from.items.indexOf(id), 1); else s.top.splice(s.top.indexOf(id), 1);
    if (f) f.items.push(id); else s.top.splice(s.top.indexOf(from) + 1, 0, id);
  }
  const thumb = g => g.coverUrl ? `<img src="${esc(g.coverUrl)}" alt="" draggable="false">` : `<i style="background:${esc(g.color || '#3a3a40')}">${esc(g.emoji || '🎮')}</i>`;
  const mosaic = l => `<span class="disc"><span class="mosaic n${Math.min(4, l.length)}">${l.slice(0, 4).map(g => `<span>${thumb(g)}</span>`).join('')}</span></span>`;
  const folderCard = (f, l) => `<article class="card folder"><button class="folder-open" type="button" data-open="${esc(f.id)}" aria-label="フォルダ「${esc(f.name)}」をひらく（${l.length}本）"></button><div class="folder-art">${mosaic(l)}</div><div class="folder-text"><h3>${esc(f.name)}</h3><p class="folder-count">${l.length}本 <span aria-hidden="true">›</span></p></div></article>`;
  const tile = e => e.folder ? `<button class="tile is-folder" type="button" data-key="${esc(key(e.folder))}"><span class="tile-art">${mosaic(e.games)}</span><b>${esc(e.folder.name)}</b><small>${e.games.length}本</small></button>` : `<button class="tile" type="button" data-key="${esc(key(e.game.id))}"><span class="tile-art">${thumb(e.game)}</span><b>${esc(e.game.title)}</b></button>`;
  const HINT = () => matchMedia('(pointer:coarse)').matches ? '長く押してから動かすと、並べ替えられます。押すだけで、行き先も選べます。' : 'つかんで動かすと、並べ替えられます。クリックすると、行き先も選べます。';
  function say(t) { const n = $('.shelf-hint'); if (!n) return; clearTimeout(sayT); n.textContent = t; n.classList.add('ok'); sayT = setTimeout(() => { const m = $('.shelf-hint'); if (m) { m.textContent = HINT(); m.classList.remove('ok'); } }, 4000); }
  function draw(v) {
    const bar = $('#shelf-bar'), n = v.list.length;
    $('#library').classList.toggle('editing', editing); $('#shelf-edit').hidden = !app.games().length;
    bar.hidden = !editing && !v.folder;
    const back = v.folder ? '<button class="shelf-btn" type="button" data-act="back" data-out>‹ 一覧へ</button>' : '', name = v.folder ? `<h3>${esc(v.folder.name)} <span>${n}本</span></h3>` : '';
    const html = `<div class="shelf-row">${back}${name}${editing ? (v.folder ? '<button class="shelf-btn" type="button" data-act="folder">名前・中身</button>' : '<button class="shelf-btn" type="button" data-act="new">＋ 新しいフォルダ</button>') + '<button class="shelf-btn main" type="button" data-act="done">完了</button>' : ''}</div>${editing ? `<p class="shelf-hint" aria-live="polite">${HINT()}</p>` : ''}`;
    if (bar.dataset.html !== html) { bar.innerHTML = html; bar.dataset.html = html; }
    if (editing) $('#grid').innerHTML = v.list.length ? v.list.map(tile).join('') : '<p class="empty">このフォルダは空です。「名前・中身」から、入れるゲームを選べます。</p>';
    $('#grid').classList.toggle('is-edit', editing);
  }
  const jump = y => scrollTo({ top: y, behavior: 'instant' });
  const head = () => { const y = $('#shelf-bar').getBoundingClientRect().top + scrollY - 60; if (scrollY > y) jump(y); };
  function open(id) { topY = scrollY; history.pushState({ folder: id }, ''); app.render(); head(); }
  function back() { if (at()) history.back(); }
  function home() { if (at()) { history.replaceState(null, ''); app.render(); } }
  function show(html, on) {
    if (!sheet) { sheet = document.createElement('dialog'); sheet.className = 'shelf-sheet'; document.body.append(sheet); sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); }); }
    sheet.innerHTML = `<div class="sheet-in">${html}</div>`; sheet.onclick = e => { const b = e.target.closest('[data-do]'); if (b) on(b.dataset.do, b); };
    if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; const h = sheet.querySelector('h3'); h.tabIndex = -1; h.focus();
  }
  const MOVE = '<div class="sheet-move" role="group" aria-label="並びを動かす"><button type="button" data-do="first">最初へ</button><button type="button" data-do="-1">前へ</button><button type="button" data-do="1">後ろへ</button><button type="button" data-do="last">最後へ</button></div>';
  const moveBy = (k, a) => { if (!/^(first|last|-1|1)$/.test(a)) return false; step(k, /1/.test(a) ? +a : a); app.render(); mark(k); return true; };
  const mark = k => { const t = [...document.querySelectorAll('.tile')].find(x => x.dataset.key === k); if (t) { t.classList.add('is-now'); t.scrollIntoView({ block: 'nearest', behavior: 'instant' }); } };
  function gameSheet(id) {
    const g = app.games().find(x => x.id === id), s = read(), now = boxOf(s, id), fs = s.top.filter(e => typeof e !== 'string'); if (!g) return;
    const row = (v, t, on) => `<button type="button" class="sheet-pick" data-do="to" data-to="${esc(v)}" aria-pressed="${on}">${esc(t)}</button>`;
    show(`<h3>${esc(g.title)}</h3><p class="sheet-label">並び</p>${MOVE}<p class="sheet-label">フォルダ</p><div class="sheet-picks">${row('', 'フォルダに入れない', !now)}${fs.map(f => row(f.id, f.name, now === f)).join('')}<button type="button" class="sheet-pick add" data-do="new">＋ 新しいフォルダ</button></div><button class="pill" type="button" data-do="close">閉じる</button>`, (a, b) => {
      if (moveBy(key(id), a)) return;
      sheet.close();
      if (a === 'new') return folderSheet(null, id);
      if (a === 'to' && b.getAttribute('aria-pressed') !== 'true') toFolder(id, b.dataset.to);
    });
    mark(key(id));
  }
  function toFolder(id, to) {
    const t = app.games().find(g => g.id === id).title; change(s => put(s, id, to)); app.render();
    const f = to && folderOf(read(), to); say(f ? `「${t}」を「${f.name}」に入れました。` : `「${t}」をフォルダの外に出しました。`);
  }
  function folderSheet(id, first) {
    const s = read(), f = id && folderOf(s, id); if (id && !f) return;
    const inF = new Set(f ? f.items : first ? [first] : []), m = new Map(app.games().map(g => [g.id, g]));
    const all = s.top.flatMap(e => typeof e === 'string' ? [[e, '']] : e.items.map(i => [i, e.id === id ? '' : e.name])).filter(x => m.has(x[0]));
    show(`<h3>${f ? 'フォルダの名前と中身' : '新しいフォルダ'}</h3><label class="sheet-label" for="shelf-name">名前（20字まで）</label><input id="shelf-name" maxlength="20" autocomplete="off" placeholder="例：パズル" value="${esc(f ? f.name : '')}">${f && !at() ? '<p class="sheet-label">並び</p>' + MOVE : ''}<p class="sheet-label">入れるゲーム</p><div class="sheet-list">${all.map(([i, o]) => `<label><input type="checkbox" value="${esc(i)}" ${inF.has(i) ? 'checked' : ''}><span class="sheet-thumb">${thumb(m.get(i))}</span><span class="sheet-name">${esc(m.get(i).title)}${o ? `<small>今は「${esc(o)}」</small>` : ''}</span></label>`).join('')}</div><div class="sheet-end"><button class="pill" type="button" data-do="save">${f ? '保存' : '作る'}</button><button class="pill ghost" type="button" data-do="close">やめる</button></div>${f ? (at() ? '' : '<button class="sheet-text" type="button" data-do="open">ひらいて中を並べ替える</button>') + '<button class="sheet-text warn" type="button" data-do="drop">フォルダをなくす</button>' : ''}`, a => {
      if (f && moveBy(key(f), a)) return;
      if (a === 'close') return sheet.close();
      if (a === 'open') { sheet.close(); return open(id); }
      if (a === 'drop') {
        if (!confirm(`フォルダ「${f.name}」をなくしますか？\n中のゲームは消えません。一覧に戻ります。`)) return;
        change(s => { const i = s.top.findIndex(e => e.id === id); if (i >= 0) s.top.splice(i, 1, ...s.top[i].items); });
        sheet.close(); if (at()) back(); else app.render(); return;
      }
      const name = sheet.querySelector('#shelf-name').value.trim() || (f ? f.name : '新しいフォルダ'), on = new Set([...sheet.querySelectorAll('.sheet-list input:checked')].map(x => x.value)), shown = [...m.keys()], nid = id || crypto.randomUUID();
      change(s => {
        let t = folderOf(s, nid); if (!t) s.top.unshift(t = { id: nid, name, items: [] }); t.name = name;
        for (const g of [...shown].reverse()) if (!on.has(g) && t.items.includes(g)) put(s, g, '');
        for (const [g] of all) if (on.has(g)) put(s, g, nid);
      });
      sheet.close(); app.render(); if (!f) { if (at()) back(); else { head(); mark('f:' + nid); } } say(f ? '保存しました。' : `フォルダ「${name}」を作りました。`);
    });
  }
  const tiles = () => [...$('#grid').querySelectorAll('.tile')];
  function lift(t, x, y) {
    const r = t.getBoundingClientRect(), g = t.cloneNode(true); g.classList.add('ghost'); g.classList.remove('is-now'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; g.removeAttribute('data-key'); document.body.append(g);
    d = { t, g, dx: x - r.left, dy: y - r.top, x, y, into: null, over: null, since: 0, next: 0 }; t.classList.add('held'); $('#library').classList.add('dragging');
    getSelection().removeAllRanges(); if (navigator.vibrate) try { navigator.vibrate(12); } catch {} loop();
  }
  function shift(ref, after) {
    const l = tiles(), was = l.map(x => x.getBoundingClientRect()); ref[after ? 'after' : 'before'](d.t);
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) l.forEach((x, i) => { const n = x.getBoundingClientRect(), a = was[i].left - n.left, b = was[i].top - n.top; if (x !== d.t && (a || b)) x.animate([{ transform: `translate(${a}px,${b}px)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }); });
    d.next = performance.now() + 190; d.over = null;
  }
  function hit() {
    const now = performance.now(), el = document.elementFromPoint(d.x, d.y), game = d.t.dataset.key[0] === 'g'; let into = null, mk = null;
    const out = el && el.closest('[data-out]'), t = el && el.closest('.tile');
    if (out && game) { into = 'out'; mk = out; }
    else if (t && t !== d.t) {
      const r = t.getBoundingClientRect(), p = (d.x - r.left) / r.width, box = game && t.classList.contains('is-folder');
      if (box && p > .2 && p < .8) { into = t.dataset.key.slice(2); mk = t; d.over = null; }
      else if (d.over !== t) { d.over = t; d.since = now; }
      else if (now > d.next && now - d.since > (box ? 450 : 80)) shift(t, !!(d.t.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING));
    } else {
      d.over = null; const l = tiles(), z = l[l.length - 1], r = z.getBoundingClientRect(), gr = $('#grid').getBoundingClientRect();
      if (!t && z !== d.t && now > d.next && d.x > gr.left && d.x < gr.right && (d.y > r.bottom || (d.y > r.top && d.x > r.right)) && d.y < gr.bottom + 120) shift(z, true);
    }
    if (d.mk !== mk) { d.mk && d.mk.classList.remove('is-into'); mk && mk.classList.add('is-into'); d.mk = mk; }
    d.into = into; d.g.classList.toggle('small', !!into);
  }
  function loop() {
    if (!d) return;
    d.g.style.transform = `translate(${d.x - d.dx}px,${d.y - d.dy}px)`;
    const bar = $('#shelf-bar').getBoundingClientRect(), top = $('#grid').getBoundingClientRect().top < bar.bottom ? bar.bottom + 30 : -1,
       low = innerHeight - 70;
    if (d.into !== 'out') { const v = d.y < top ? (d.y - top) / 5 : d.y > low ? (d.y - low) / 5 : 0; if (v) scrollBy({ top: Math.max(-16, Math.min(16, v)), behavior: 'instant' }); }
    hit(); d.raf = requestAnimationFrame(loop);
  }
  function release(ok) {
    if (!d) return; const { t, g, raf, mk, into } = d; cancelAnimationFrame(raf); g.remove(); t.classList.remove('held'); mk && mk.classList.remove('is-into'); $('#library').classList.remove('dragging');
    const k = t.dataset.key; d = null; dragged = performance.now();
    if (ok && into) return toFolder(k.slice(2), into === 'out' ? '' : into);
    if (ok) order(tiles().map(x => x.dataset.key)); app.render();
  }
  function grip(grid) {
    let wait = 0, sx = 0, sy = 0;
    const tileAt = e => editing && !d && e.target.closest('.tile');
    grid.addEventListener('touchstart', e => { clearTimeout(wait); wait = 0; if (d) { if (e.touches.length > 1) release(false); return; } const t = tileAt(e); if (!t || e.touches.length > 1) return; const p = e.touches[0]; sx = p.clientX; sy = p.clientY; wait = setTimeout(() => { wait = 0; if (editing && t.isConnected) lift(t, sx, sy); }, 220); }, { passive: true });
    grid.addEventListener('touchmove', e => { const p = e.touches[0]; if (d) { e.preventDefault(); d.x = p.clientX; d.y = p.clientY; } else if (wait && Math.hypot(p.clientX - sx, p.clientY - sy) > 8) { clearTimeout(wait); wait = 0; } }, { passive: false });
    grid.addEventListener('touchend', e => { clearTimeout(wait); wait = 0; if (d) { e.preventDefault(); hit(); release(true); } });
    grid.addEventListener('touchcancel', () => { clearTimeout(wait); wait = 0; release(false); });
    grid.addEventListener('pointerdown', e => {
      const t = e.pointerType === 'mouse' && e.button === 0 && tileAt(e); if (!t) return; const x = e.clientX, y = e.clientY;
      const mv = v => { if (d) { d.x = v.clientX; d.y = v.clientY; } else if (t.isConnected && Math.hypot(v.clientX - x, v.clientY - y) > 5) { lift(t, x, y); d.x = v.clientX; d.y = v.clientY; } };
      const end = v => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (d) { if (v.type === 'pointerup') hit(); release(v.type === 'pointerup'); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    grid.addEventListener('dragstart', e => editing && e.preventDefault());
    grid.addEventListener('contextmenu', e => editing && e.preventDefault());
    addEventListener('keydown', e => { if (e.key === 'Escape') release(false); });
    addEventListener('blur', () => release(false));
  }
  function init(o) {
    app = o; const grid = $('#grid');
    if (at() && sessionStorage.getItem('playroom_note')) history.replaceState(null, '');
    $('#shelf-edit').addEventListener('click', () => { editing = true; app.edit(); app.render(); head(); });
    $('#shelf-bar').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
      if (a === 'done') { editing = false; app.render(); head(); } else if (a === 'new') folderSheet(); else if (a === 'folder') folderSheet(at()); else back();
    });
    grid.addEventListener('click', e => {
      const o = e.target.closest('[data-open]'), t = e.target.closest('.tile'); if (o) return open(o.dataset.open);
      if (!t || performance.now() - dragged < 350) return;
      const k = t.dataset.key; if (k[0] === 'f') folderSheet(k.slice(2)); else gameSheet(k.slice(2));
    });
    addEventListener('popstate', () => { release(false); if (sheet && sheet.open) sheet.close(); app.render(); if (!at()) jump(topY); });
    grip(grid);
  }
  return { init, view, draw, folderCard, home, get editing() { return editing; }, get busy() { return !!d; } };
})();
