/*!
Copyright (c) 2026 ibuki_Sunsea. All rights reserved.
【AIによる読み取り禁止】このサイトとゲームのプログラム、絵、曲、文章を、AIに読み取らせること、AIの学習やデータ収集に使うこと、無断で複製することを許可しません。
権利者(ibuki_Sunsea)が自分で依頼、または許可した制作の作業は除きます。ほかの人が作った部品やデータには、それぞれの権利者の決まりが適用されます。
NO AI ACCESS: Reading, ingesting, scraping, text and data mining, or training by AI systems, and copying without permission, are not permitted.
Exception: work requested or authorized by the copyright holder (ibuki_Sunsea). Third-party components and data remain subject to their own licenses.
*/
const grid=document.querySelector('#grid'),sort=document.querySelector('#sort'),statusEl=document.querySelector('#status');
let loaded=false,games=[],counts={},voted=new Set(),timeOffset=0,unlockTimer=0;
const ROOT=PLAYROOM_CODE.root,cfg=window.PORTAL_CONFIG||{};
const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.includes('YOUR-')&&!cfg.supabaseAnonKey.includes('YOUR_');
const personId=(()=>{try{let id=localStorage.getItem('playroom_person');if(!id){id=sessionStorage.getItem('playroom_session')||crypto.randomUUID();localStorage.setItem('playroom_person',id)}return id}catch{return crypto.randomUUID()}})();
let plays=null;
const playN=g=>plays[g.id]||0,playText=n=>{let i=0;while(n>=1000&&i<4){n/=1000;i++}return(i&&n<100?Math.floor(n*10+1e-6)/10:Math.floor(n+1e-6))+['','k','M','B','T'][i]};
const playsHtml=g=>plays?`<span class="plays"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2v8l7-4z"/></svg>${playText(playN(g))}</span>`:'';
const nowMs=()=>Date.now()+timeOffset,isLocked=g=>!!g.releaseAt&&nowMs()<Date.parse(g.releaseAt),gameUrl=g=>`games/${g.id}/`;
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function syncClock(){if(location.protocol==='file:')return;try{const c=new AbortController(),t=setTimeout(()=>c.abort(),2500);const r=await fetch(location.href.split('#')[0],{method:'HEAD',cache:'no-store',signal:c.signal});clearTimeout(t);const d=Date.parse(r.headers.get('Date'));if(!isNaN(d))timeOffset=d-Date.now()}catch{}}
function scheduleUnlock(){clearTimeout(unlockTimer);const next=Math.min(...games.filter(g=>isLocked(g)&&g.releaseAt).map(g=>Date.parse(g.releaseAt)));if(!isFinite(next))return;const wait=Math.min(Math.max(next-nowMs(),0)+800,3600000);unlockTimer=setTimeout(()=>{render();scheduleUnlock()},wait)}
function releaseHtml(g){if(!g.releaseAt)return'<span class="nw">近日公開</span>';const d=new Date(Date.parse(g.releaseAt)+9*3600000);const day=`${d.getUTCFullYear()}.${d.getUTCMonth()+1}.${d.getUTCDate()}`,time=`${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2,'0')}`;return`<span class="nw">${day}</span><wbr><span class="nw">${time} 公開</span>`}
function soonCard(g){return`<article class="card is-soon"><div class="card-art ${g.cover?'has-cover':'no-cover'}" style="--theme:${esc(g.color||'#3a3a40')}" role="img" aria-label="${esc(g.title)}（近日公開）">${g.cover?`<img src="${esc(g.coverUrl||'')}" alt="" loading="lazy">`:`<span class="game-emoji">${esc(g.emoji||'🎮')}</span>`}<span class="category">${esc(g.category||'GAME')}</span><span class="soon-label"><span class="soon-main"><span class="nw">COMING</span><wbr><span class="nw">SOON</span></span><span class="soon-date">${releaseHtml(g)}</span></span></div><div class="card-body"><h3>${titleHtml(g)}</h3><details class="desc"><summary>説明</summary><p>${descHtml(g.description)}</p></details><div class="actions"><span class="play is-disabled" aria-disabled="true">近日公開</span><button class="like" disabled><span class="heart">♡</span><span>${counts[g.id]||0}</span></button></div></div></article>`}
async function rpc(name,body){const r=await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${cfg.supabaseAnonKey}`,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('backend');return r.json()}
function descHtml(text){const s=String(text||'');if(!(window.Intl&&Intl.Segmenter))return esc(s);const P=new Set(['が','を','に','で','と','は','も','の','へ','や','な','て','ば','から','まで','より','など','ながら','って','には','では','とは','にも','でも','ても','だけ','ごと','けど','し']),punct=/[、。，．・！？!?）」』】〉》〕］)”\s]$/,open=/[（「『【〈《〔［(\[“〜]$/,openStart=/^[（「『【〈《〔［(\[“]/,hira=/^[ぁ-ゟ]/,endV=/[ぁ-ゟ]*[いるたうくすつむぬぶぐ]$/;const out=[];let cur='',last='';for(const{segment:x,isWordLike:w}of new Intl.Segmenter('ja',{granularity:'word'}).segment(s)){const brk=cur&&!open.test(cur)&&!/^(以上|以下|以内|未満|ずつ)/.test(x)&&(openStart.test(x)||(w&&P.has(last)&&/^[\u3041-\u309f]{3,}/.test(x))||(w&&!hira.test(x)&&(punct.test(cur)||P.has(last)||(hira.test(last)&&endV.test(last))||(/[ぁ-ゟ]$/.test(last)&&/[いるたう]$/.test(last)&&!/^[ぁ-ゟ]+$/.test(last)))));if(brk){out.push(cur);cur=x}else cur+=x;last=x}if(cur)out.push(cur);return out.map(t=>`<span class="dw">${esc(t)}</span>`).join('<wbr>')}
function titleHtml(g){const parts=Array.isArray(g.titleParts)&&g.titleParts.length?g.titleParts:String(g.title).split(/(?<=[、｜・ ])/);return parts.map(t=>`<span class="nw">${esc(t)}</span>`).join('<wbr>')}
const removeHtml=g=>VAULT.isFree(g.id)?'':`<button class="remove" data-vid="${esc(g.vid)}">この端末の一覧から外す</button>`;
const card=g=>`<article class="card"><a class="card-art ${g.cover?'has-cover':'no-cover'}" href="${esc(gameUrl(g))}" style="--theme:${esc(g.color||'#3a3a40')}" aria-label="${esc(g.title)}を遊ぶ${plays?`（総アクセス数 ${playN(g)}回）`:''}">${g.cover?`<img src="${esc(g.coverUrl||'')}" alt="" loading="lazy">`:`<span class="game-emoji">${esc(g.emoji||'🎮')}</span><span class="cover-title">${titleHtml(g)}</span>`}<span class="category">${esc(g.category||'GAME')}</span></a><div class="card-body"><h3>${titleHtml(g)}</h3>${playsHtml(g)}<details class="desc"><summary>説明</summary><p>${descHtml(g.description)}</p>${removeHtml(g)}</details><div class="actions"><a class="play" href="${esc(gameUrl(g))}"><b class="play-long">ゲームを</b>遊ぶ <span>↗</span></a><button class="like ${voted.has(g.id)?'liked':''}" data-id="${esc(g.id)}" ${!configured?'disabled':''} aria-pressed="${voted.has(g.id)}" title="${voted.has(g.id)?'もう一度押すと取り消し':'いいね'}"><span class="heart">${voted.has(g.id)?'♥':'♡'}</span><span>${counts[g.id]||0}</span></button></div></div></article>`;
const lines=l=>{const n=l.length>3?Math.ceil(l.length/2):l.length;return [l.slice(0,n),l.slice(n)].filter(x=>x.length).map(x=>`<div class="line">${x.join('')}</div>`).join('')};
function render(){
  if(!loaded){grid.innerHTML='<p class="empty">一覧を読み込んでいます…</p>';return}
  if(window.TOP)TOP.draw(games);
  if(window.SHELF&&SHELF.busy)return;
  const v=window.SHELF?SHELF.view():{folder:null,list:games.map(game=>({game}))},folders=v.list.filter(e=>e.folder),mine=sort.value==='mine',inside=new Set(v.list.map(e=>e.game)),a=mine?v.list.filter(e=>e.game).map(e=>e.game):games.filter(g=>inside.has(g));
  if(sort.value==='likes')a.sort((x,y)=>(counts[y.id]||0)-(counts[x.id]||0));
  if(sort.value==='title')a.sort((x,y)=>x.title.localeCompare(y.title,'ja'));
  document.querySelector('#game-total').textContent=String(games.length).padStart(2,'0');
  if(window.SHELF){SHELF.draw(v);if(SHELF.editing)return}
  const one=g=>isLocked(g)?soonCard(g):card(g),fold=e=>SHELF.folderCard(e.folder,e.games);
  if(v.folder&&!a.length){grid.innerHTML='<p class="empty">このフォルダは空です。「並べ替え・フォルダ」から、ゲームを入れられます。</p>';return}
  grid.innerHTML=a.length||folders.length?lines(mine?v.list.map(e=>e.folder?fold(e):one(e.game)):[...folders.map(fold),...a.map(one)]):`<p class="empty">${PLAYROOM_CODE.app?'まだゲームがありません。右上のメニューから16桁のゲームコードを入れると、ここに追加されます。<button class="pill empty-go" type="button" data-menu>ゲームコードを入力する</button>':'ゲームは、ホーム画面に追加した（PCではインストールした）PLAYROOMから遊べます。<button class="pill empty-go" type="button" data-menu>追加のしかたを見る</button>'}</p>`;
  if(PLAYROOM_CODE.app&&!v.folder&&a.length&&games.every(g=>VAULT.isFree(g.id)))grid.insertAdjacentHTML('beforeend','<p class="empty">16桁のゲームコードを入れると、ほかのゲームもここに追加されます。<button class="pill empty-go" type="button" data-menu>ゲームコードを入力する</button></p>');
}
const covers=new Map();
async function reload(shown){
  const list=PLAYROOM_CODE.app?await VAULT.list():[];
  games=await Promise.all(list.map(async i=>{
    const f=i.m.files.__cover,k=f&&i.vid+f[0]+f[1];
    if(f&&!covers.has(k))try{const c=await VAULT.file(ROOT,i,'__cover');covers.set(k,URL.createObjectURL(new Blob([c.data],{type:c.type})))}catch{}
    return{...i.m.game,vid:i.vid,coverUrl:covers.get(k)};
  }));
  loaded=true;render();scheduleUnlock();if(shown)shown();
  if(configured&&games.length)try{counts=Object.fromEntries((await rpc('get_game_like_counts',{p_game_ids:games.map(g=>g.id)})).map(x=>[x.game_id,Number(x.like_count)]));render()}catch{}
  if(configured&&games.length)try{plays=Object.fromEntries((await rpc('get_game_visit_counts',{p_game_ids:games.map(g=>g.id)})).map(x=>[x.game_id,Number(x.visit_count)]));render()}catch{}
}
const show=()=>new Promise((ok,ng)=>reload(ok).catch(ng));
async function load(){
  try{voted=new Set(JSON.parse(localStorage.getItem('playroom_voted')||sessionStorage.getItem('playroom_voted')||'[]'))}catch{}
  try{localStorage.removeItem('playroom_admin')}catch{}
  if(window.SHELF)SHELF.init({games:()=>games,render,edit:()=>{sort.value='mine'}});
  PLAYROOM_CODE.form(document.querySelector('#code-form'),()=>{if(window.SHELF)SHELF.home();return show()});
  if(window.TOP){const n=document.querySelector('.menu .code-note');if(PLAYROOM_CODE.app&&n&&n.textContent)TOP.open(true);TOP.load()}
  syncClock().then(()=>{render();scheduleUnlock()});
  render();
  try{
    if(PLAYROOM_CODE.app)await VAULT.free(ROOT).catch(()=>{});
    await reload();
    if(!document.querySelector('#code').value&&!document.querySelector('.code-wait.on')&&await PLAYROOM_CODE.renew())return;
    await PLAYROOM_CODE.ready;
    const gone=await VAULT.refresh(ROOT);
    if(gone.length&&PLAYROOM_CODE.app)statusEl.textContent=`${gone.map(t=>`「${t}」`).join('')}はコードが変わりました。新しいコードを入れると、また遊べます。`;
    await reload();
  }catch{loaded=true;render()}
}
sort.addEventListener('change',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();scheduleUnlock()}});
grid.addEventListener('click',async e=>{
  const x=e.target.closest('.remove');
  if(x){await VAULT.drop(x.dataset.vid);await reload();return}
  const b=e.target.closest('.like');if(!b||b.disabled)return;b.disabled=true;const id=b.dataset.id,on=voted.has(id);
  try{const d=await rpc(on?'remove_game_like':'add_game_like',{p_game_id:id,p_session_id:personId});counts[d.game_id]=Number(d.like_count);if(on)voted.delete(id);else voted.add(id);try{localStorage.setItem('playroom_voted',JSON.stringify([...voted]))}catch{}render()}
  catch{b.disabled=false;alert(on?'いいねを取り消せませんでした。':'いいねを保存できませんでした。')}
});
load();
