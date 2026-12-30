/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
(() => {
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href');
      let m;
      if ((m = h.match(/^\.\/(#.*)?$/))) a.setAttribute('href', 'index.html' + (m[1] || ''));
      else if ((m = h.match(/^(terms|feedback)(#.*)?$/))) a.setAttribute('href', m[1] + '.html' + (m[2] || ''));
    });
    return;
  }
  const p = location.pathname;
  const clean = p.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  if (clean !== p) history.replaceState(history.state, '', clean + location.search + location.hash);
})();
