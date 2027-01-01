/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
(g => {
  const ITER = 1000000, SALT = 'playroom-code-v1', enc = new TextEncoder(), dec = new TextDecoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const digits = s => String(s).normalize('NFKC').replace(/\D/g, '');
  const STORE = 'playroom-vault-2', BEFORE = 'playroom-vault';
  const before = () => new Promise(ok => {
    const r = indexedDB.open(BEFORE);
    r.onupgradeneeded = () => r.transaction.abort();
    r.onerror = () => ok([]);
    r.onsuccess = () => { const d = r.result, end = l => { d.close(); ok(l); }; try { const q = d.transaction('items').objectStore('items').getAll(); q.onsuccess = () => end(q.result); q.onerror = () => end([]); } catch { end([]); } };
  });
  const moved = d => new Promise((ok, ng) => {
    const q = d.transaction('meta').objectStore('meta').get('moved');
    q.onerror = () => ng(q.error);
    q.onsuccess = async () => {
      if (q.result) return ok(d);
      const l = await before(), t = d.transaction(['items', 'meta'], 'readwrite'), s = t.objectStore('items'), m = t.objectStore('meta').get('moved');
      m.onsuccess = () => { if (m.result) return; for (const it of l) s.put(it); t.objectStore('meta').put(1, 'moved'); };
      t.oncomplete = () => ok(d); t.onerror = t.onabort = () => ng(t.error);
    };
  });
  let dbp;
  const db = () => dbp ||= new Promise((ok, ng) => {
    const r = indexedDB.open(STORE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'vid' }); r.result.createObjectStore('meta'); };
    r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { r.result.close(); dbp = null; }; moved(r.result).then(ok, e => { dbp = null; ng(e); }); };
    r.onerror = () => { dbp = null; ng(r.error); };
  });
  const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('items', mode), q = f(t.objectStore('items')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => ng(t.error); }); };
  const items = () => tx('readonly', s => s.getAll());
  const put = it => tx('readwrite', s => s.put(it));
  const drop = vid => tx('readwrite', s => s.delete(vid));
  const MISS = 5, REST = 3600000;
  const meta = async (f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('meta', 'readwrite'), s = t.objectStore('meta'), q = s.get('miss'); let v; q.onsuccess = () => { v = f(q.result || { n: 0, until: 0 }); if (v) s.put(v, 'miss'); else v = q.result || { n: 0, until: 0 }; }; t.oncomplete = () => ok(v); t.onerror = t.onabort = () => ng(t.error); }); };
  const clock = async root => { const r = await Promise.race([fetch(root + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }), new Promise((_, ng) => setTimeout(() => ng(Error('timeout')), 20000))]), t = Date.parse(r.headers.get('date')); if (!t) throw Error('network'); return t; };
  async function rest(root) {
    if (!(await meta(() => null)).until) return 0;
    const now = await clock(root), v = await meta(o => o.until && o.until <= now ? { n: 0, until: 0 } : null);
    return v.until ? Math.min(v.until - now, REST) : 0;
  }
  async function miss(root) {
    const now = await clock(root), v = await meta(o => o.until > now ? null : { n: o.n + 1, until: o.n + 1 >= MISS ? now + REST : 0 });
    return { left: Math.max(0, MISS - v.n), wait: v.until ? v.until - now : 0 };
  }
  async function derive(code) {
    const k = await crypto.subtle.importKey('raw', enc.encode(digits(code)), 'PBKDF2', false, ['deriveBits']);
    const m = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SALT), iterations: ITER }, k, 256);
    const h = await crypto.subtle.importKey('raw', m, 'HKDF', false, ['deriveBits']);
    const d = (info, n) => crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: enc.encode(info) }, h, n);
    return { vid: hex(await d('name', 128)), raw: await d('key', 256) };
  }
  const aes = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const open = (key, buf, label) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: enc.encode(label) }, key, buf.slice(12));
  async function manifest(root, vid, key) {
    const r = await Promise.race([fetch(`${root}vault/${vid}/m`, { cache: 'no-cache' }), new Promise((_, ng) => setTimeout(() => ng(Error('timeout')), 20000))]);
    if (r.status === 404) return null;
    if (!r.ok) throw Error('network');
    return JSON.parse(dec.decode(await open(key, await r.arrayBuffer(), 'm')));
  }
  async function add(root, code, step) {
    const w = await rest(root); if (w) return { left: 0, wait: w };
    const { vid, raw } = await derive(code), key = await aes(raw), m = await manifest(root, vid, key);
    if (!m) return miss(root);
    if (!(await items()).some(i => i.vid === vid)) await meta(() => ({ n: 0, until: 0 }));
    await put({ vid, key, m, at: Date.now() });
    return m.game ? [m.game] : expand(root, m, vid, step);
  }
  async function expand(root, m, owner, step) {
    const have = new Set((await items()).map(i => i.vid)), out = [];
    for (const [i, e] of m.list.entries()) {
      step && step(i + 1, m.list.length);
      if (have.has(e.vid)) continue;
      const key = await aes(unb64(e.key)), x = await manifest(root, e.vid, key);
      if (x) { await put({ vid: e.vid, key, m: x, at: Date.now() + i, owner }); out.push(x.game); }
    }
    return out;
  }
  async function refresh(root) {
    const gone = [];
    await Promise.all((await items()).map(async it => {
      let m; try { m = await manifest(root, it.vid, it.key); } catch { return; }
      if (!m) { await drop(it.vid); if (it.m.game && !it.owner) gone.push(it.m.game.title); return; }
      await put({ ...it, m });
    }));
    for (const it of await items()) if (!it.m.game) try { await expand(root, it.m, it.vid); } catch {}
    const packs = new Set((await items()).flatMap(i => i.m.game ? Object.values(i.m.files).flatMap(f => f[0]).map(n => `${root}vault/${i.vid}/${n}`) : []));
    const c = await caches.open(STORE);
    for (const q of await c.keys()) if (!packs.has(new URL(q.url).pathname)) await c.delete(q);
    return gone;
  }
  const FREE = [{"id":"yorimichi-2027","vid":"280f068c4f0f91f885cfe47e1a434eb4","key":"xJL1L5liKunb87VHxKvm9xzJMn9rTct5QuQfo4lJ4dQ="}];
  const isFree = id => FREE.some(f => f.id === id);
  async function free(root) {
    const have = new Set((await items()).map(i => i.vid));
    await Promise.all(FREE.filter(f => f.vid && !have.has(f.vid)).map(async f => {
      try { const key = await aes(unb64(f.key)), m = await manifest(root, f.vid, key); if (m) await put({ vid: f.vid, key, m, at: Date.now() }); } catch {}
    }));
  }
  const list = async () => (await items()).filter(i => i.m.game).sort((a, b) => a.at - b.at);
  const mem = new Map();
  function pack(root, vid, name) {
    const url = `${root}vault/${vid}/${name}`;
    let p = mem.get(url);
    if (!p) {
      p = (async () => {
        const c = await caches.open(STORE);
        let r = await c.match(url);
        if (!r) {
          r = await fetch(url);
          if (!r.ok) throw Error('pack ' + r.status);
          try { await c.put(url, r.clone()); } catch {}
        }
        return r.blob();
      })();
      p.catch(() => mem.delete(url));
    }
    mem.delete(url); mem.set(url, p);
    if (mem.size > 8) mem.delete(mem.keys().next().value);
    return p;
  }
  async function file(root, it, path) {
    const f = it.m.files[path];
    if (!f) return null;
    const [name, off, len, type] = f;
    const src = Array.isArray(name) ? new Blob(await Promise.all(name.map(n => pack(root, it.vid, n)))) : await pack(root, it.vid, name);
    const buf = await src.slice(off, off + len).arrayBuffer();
    return { type, data: await open(it.key, buf, path) };
  }
  g.VAULT = { digits, free, isFree, add, rest, refresh, list, drop, items, put, manifest, file };
})(self);
