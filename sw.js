/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
self.window = self;
importScripts('vault.js?v=f7613b631f', "config.js?v=f7613b631f");
const ROOT = new URL('./', self.location).pathname, GAMES = ROOT + 'games/';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.pathname.startsWith(GAMES) || !/^(GET|HEAD)$/.test(e.request.method)) return;
  e.respondWith(serve(e.request, u));
});
const seen = new Map();
async function find(id, nav) {
  let it = (await VAULT.list()).find(i => i.m.game.id === id);
  if (it && nav && Date.now() - (seen.get(id) || 0) > 60000) {
    seen.set(id, Date.now());
    try {
      const m = await Promise.race([VAULT.manifest(ROOT, it.vid, it.key), new Promise((_, ng) => setTimeout(ng, 4000))]);
      if (!m) { await VAULT.drop(it.vid); return null; }
      it = { ...it, m }; await VAULT.put(it);
    } catch {}
  }
  return it;
}
const GUARD = '<script>(function(){if(navigator.standalone===true||["standalone","fullscreen","minimal-ui","window-controls-overlay"].some(function(m){return matchMedia("(display-mode: "+m+")").matches}))return;document.documentElement.style.display="none";window.stop();location.replace(' + JSON.stringify(ROOT + '#library') + ')})()</scr' + 'ipt>';
const CFG = self.PORTAL_CONFIG || {};
const VISIT = it => !CFG.supabaseUrl ? '' : '<script>(function(){try{var n=performance.getEntriesByType("navigation")[0];if(n&&n.type!=="navigate"||document.referrer.indexOf(location.origin+' + JSON.stringify(GAMES + it.m.game.id + '/') + ')===0)return;var k="playroom_person",p=localStorage.getItem(k);if(!p){p=crypto.randomUUID();localStorage.setItem(k,p)}fetch(' + JSON.stringify(CFG.supabaseUrl + '/rest/v1/rpc/add_game_visit') + ',{method:"POST",keepalive:true,headers:{apikey:' + JSON.stringify(CFG.supabaseAnonKey) + ',Authorization:"Bearer "+' + JSON.stringify(CFG.supabaseAnonKey) + ',"Content-Type":"application/json"},body:JSON.stringify({p_game_id:' + JSON.stringify(it.m.game.id) + ',p_visitor_id:p,p_mine:' + !!it.owner + '})})["catch"](function(){})}catch(e){}})()</scr' + 'ipt>';
function guard(data, it) {
  const s = new TextDecoder().decode(data), m = /<head(\s[^>]*)?>/i.exec(s) || /<!doctype[^>]*>/i.exec(s), i = m ? m.index + m[0].length : 0;
  return new TextEncoder().encode(s.slice(0, i) + GUARD + VISIT(it) + s.slice(i)).buffer;
}
async function serve(req, u) {
  const [id, ...rest] = decodeURIComponent(u.pathname.slice(GAMES.length)).split('/');
  const nav = req.mode === 'navigate';
  const it = id && await find(id, nav);
  if (!it) return fetch(req);
  if (!rest.length) return Response.redirect(u.pathname + '/' + u.search, 302);
  const t = it.m.game.releaseAt;
  if (t && Date.now() < Date.parse(t)) return nav ? Response.redirect(ROOT, 302) : new Response('', { status: 404 });
  let path = rest.join('/');
  if (!path || path.endsWith('/')) path += 'index.html';
  let f;
  try { f = await VAULT.file(ROOT, it, path); }
  catch { return new Response(nav ? 'ゲームを読み込めませんでした。通信を確かめて、開き直してください。' : '', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  if (!f) return new Response('', { status: 404 });
  if (nav && !/^i?frame$/.test(req.destination) && /^text\/html/.test(f.type)) f.data = guard(f.data, it);
  const h = { 'Content-Type': f.type, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' }, n = f.data.byteLength;
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (r && (r[1] || r[2])) {
    const a = r[1] ? +r[1] : Math.max(0, n - r[2]), b = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1;
    if (a > b) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
    return new Response(f.data.slice(a, b + 1), { status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': b - a + 1 } });
  }
  return new Response(f.data, { headers: { ...h, 'Content-Length': n } });
}
