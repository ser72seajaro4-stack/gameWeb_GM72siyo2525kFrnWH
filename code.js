/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
window.PLAYROOM_CODE = (() => {
  const mine = new URL(document.currentScript.src).search.slice(3);
  const root = document.currentScript.dataset.root || new URL('./', location.href).pathname;
  const ok = 'serviceWorker' in navigator && window.isSecureContext && !!(crypto && crypto.subtle);
  const ready = Promise.race([(async () => {
    if (!ok) return false;
    for (const r of await navigator.serviceWorker.getRegistrations()) {
      const p = new URL(r.scope).pathname;
      if (p !== root && p.startsWith(root)) await r.unregister();
    }
    const r = await navigator.serviceWorker.register(root + 'sw.js?v=6a8bad8c0b', { scope: root });
    if (!r.active) await new Promise(res => { const w = r.installing || r.waiting; const f = () => /activated|redundant/.test(w.state) && res(); w.addEventListener('statechange', f); f(); });
    return true;
  })().catch(() => false), new Promise(r => setTimeout(r, 30000, false))]);
  const app = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia('(display-mode: ' + m + ')').matches);
  let ask = null;
  window.addEventListener('beforeinstallprompt', e => { if (app) return; e.preventDefault(); ask = e; });
  function guide(el) {
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua)), android = /Android/.test(ua), phone = ios || android;
    const inner = /Line\/|Instagram|FBAN|FBAV|FB_IAB|Twitter|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua), firefox = /Firefox/.test(ua);
    const mac = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua), home = location.pathname.replace(/index\.html$/, '') === root;
    let steps = [], btn = '', note = '';
    if (!home) btn = '追加のしかたを見る';
    else if (inner) { steps = ['下のボタンでURLをコピー', (ios ? 'Safari' : 'Chrome') + 'を開いて、URLを貼りつける', '開いたページの案内どおりに追加']; btn = 'URLをコピー'; note = 'このアプリの中の画面からは追加できません。'; }
    else if (ios) { steps = ['共有ボタン（□に↑のマーク）を押す', '「ホーム画面に追加」を選ぶ', 'ホーム画面のPLAYROOMから開く']; note = '「Webアプリとして開く」が出たら、オンのまま追加してください。追加が見つからない時は、Safariで開き直してください。'; }
    else if (firefox) steps = ['ChromeかEdgeでこのページを開く', '開いたページの案内どおりに追加'];
    else if (mac) steps = ['「ファイル」から「Dockに追加」を選ぶ', 'DockのPLAYROOMから開く'];
    else { steps = android ? ['下のボタンを押す', 'ホーム画面のPLAYROOMから開く'] : ['下のボタンを押す', 'インストールしたPLAYROOMから開く']; btn = android ? 'ホーム画面に追加' : 'インストール'; }
    const b = document.createElement('div'); b.className = 'code-form code-guide';
    b.innerHTML = '<h3>' + (phone ? 'ホーム画面に追加すると、ゲームコードを入れて遊べます。' : 'アプリとしてインストールすると、ゲームコードを入れて遊べます。') + '</h3>' + (steps.length ? '<ol>' + steps.map(s => '<li>' + s + '</li>').join('') + '</ol>' : '') + (btn ? '<button class="pill" type="button">' + btn + '</button>' : '') + '<p class="code-note" aria-live="polite">' + note + '</p>';
    el.replaceWith(b);
    const say = t => { b.querySelector('.code-note').textContent = t; };
    if (btn) b.querySelector('button').addEventListener('click', async () => {
      if (!home) { location.href = root + '#library'; return; }
      if (inner) { const u = location.origin + root; try { await navigator.clipboard.writeText(u); say('コピーしました。'); } catch { prompt('このURLをコピーしてください', u); } return; }
      if (ask) { const a = ask; ask = null; a.prompt(); return; }
      say(android ? '右上の「︙」から「ホーム画面に追加」を選んでください。追加ずみの時は、ホーム画面のPLAYROOMから開いてください。' : 'アドレスバーの右のマークか、メニューの「アプリをインストール」を選んでください。インストールずみの時は、そのPLAYROOMから開いてください。');
    });
    window.addEventListener('appinstalled', () => { b.innerHTML = '<h3>追加できました。' + (phone ? 'ホーム画面の' : 'インストールした') + 'PLAYROOMから開いて、ゲームコードを入れてください。</h3>'; });
  }
  const soon = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, false))]);
  async function newer() {
    try {
      const s = await soon(fetch(root, { cache: 'no-store' }).then(r => r.ok && r.text()), 5000), v = s && /code\.js\?v=(\w+)/.exec(s);
      return v && v[1] !== mine ? v[1] : '';
    } catch { return ''; }
  }
  async function renew(note) {
    const v = await newer();
    if (!v || sessionStorage.getItem('playroom_v') === v) return false;
    sessionStorage.setItem('playroom_v', v);
    if (note) sessionStorage.setItem('playroom_note', note);
    location.reload();
    return true;
  }
  let box;
  function wait(t) {
    if (!box) { box = document.createElement('div'); box.className = 'code-wait'; box.setAttribute('role', 'status'); box.innerHTML = '<div><i></i><p></p><small>そのまま少しお待ちください</small></div>'; document.body.append(box); }
    box.querySelector('p').textContent = t; box.classList.toggle('on', !!t);
  }
  window.addEventListener('pageshow', e => { if (e.persisted) { wait(''); document.querySelectorAll('.code-form button').forEach(b => { const i = b.form && b.form.querySelector('input'); if (!i || !i.disabled) b.disabled = false; }); } });
  function form(el, done) {
    if (!app) return guide(el);
    el.hidden = false;
    const inp = el.querySelector('input'), btn = el.querySelector('button'), note = el.querySelector('.code-note');
    const say = (t, c) => { note.textContent = t; note.className = 'code-note ' + (c || ''); };
    const kept = sessionStorage.getItem('playroom_note'); if (kept) { sessionStorage.removeItem('playroom_note'); say(kept, 'ok'); }
    if (!ok) { inp.disabled = btn.disabled = true; say('このブラウザでは使えません。SafariかChromeの、ふつうの画面で開いてください。', 'warn'); return; }
    inp.addEventListener('input', () => {
      const n = VAULT.digits(inp.value.slice(0, inp.selectionStart)).length, d = VAULT.digits(inp.value);
      inp.value = d.replace(/(\d{4})(?=\d)/g, '$1-');
      const c = Math.min(n + Math.max(0, Math.ceil(n / 4) - 1), inp.value.length); inp.setSelectionRange(c, c);
      say('');
    });
    let timer = 0;
    function lock(ms) {
      clearInterval(timer); const end = performance.now() + ms;
      const show = () => {
        const left = end - performance.now();
        if (left <= 0) { clearInterval(timer); timer = 0; check(true); return; }
        const m = Math.ceil(left / 60000);
        say('まちがったコードが5回続いたので、1時間入力できません。あと' + (m >= 60 ? '1時間' : m + '分') + 'で入力できます。追加ずみのゲームは遊べます。', 'warn');
      };
      inp.value = ''; inp.disabled = btn.disabled = true; show(); if (ms > 0) timer = setInterval(show, 5000);
    }
    async function check(was) {
      let w; try { w = await VAULT.rest(root); } catch { if (was && !timer) timer = setTimeout(() => { timer = 0; check(true); }, 5000); return; }
      if (w) lock(w); else if (was || inp.disabled) { clearInterval(timer); timer = 0; inp.disabled = btn.disabled = false; say('入力できるようになりました。', 'ok'); }
    }
    check();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && inp.disabled) check(); });
    el.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      const n = VAULT.digits(inp.value).length;
      if (n < 16) return say('ゲームコードは16桁の数字です。', 'warn');
      btn.disabled = true; say(''); inp.blur(); wait('コードを確かめています');
      try {
        const got = await VAULT.add(root, inp.value, (i, all) => wait(`ゲームを追加しています（${i} / ${all}）`));
        if (!Array.isArray(got)) {
          if (got.wait) { wait(''); lock(got.wait); return; }
          say((n > 16 ? 'ゲームコードは16桁の数字です。' : 'このコードのゲームは見つかりませんでした。数字を確かめてください。') + 'あと' + got.left + '回まちがえると、1時間入力できなくなります。', 'warn');
        }
        else {
          navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
          const t = got.length === 1 ? `「${got[0].title}」を追加しました。` : got.length ? `${got.length}本のゲームを追加しました。` : 'もう追加ずみです。';
          wait('一覧に出しています'); inp.value = '';
          if (await renew(t)) return;
          if (await done(got) === false) return;
          if (await soon(ready, 15000)) say(t, 'ok');
          else say(t + 'ただ、このブラウザではゲームを開けません。Safari・Chrome・Edgeの、ふつうの画面で開いてください。', 'warn');
        }
      } catch { say('通信できませんでした。少し待って、もう一度お試しください。', 'warn'); }
      wait(''); btn.disabled = false;
    });
  }
  return { root, ready, form, renew, app };
})();
