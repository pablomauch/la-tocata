/* La Tocata · la batea: hojear discos dentro de un cajón de madera real */
import { SP, LS } from './spotify.js?v=0.8.6';

/* coordenadas en la foto de la batea (941×1672) */
const VAR = {   /* último cuadro de los clips de la batea */
  h: { src: 'img/batea-clip-h.jpg', w: 1164, h: 776, rec: { x: 118, y: 396, w: 442, wall: 604 }, focus: [339, 470], Z: 1.22, front: 'polygon(0px 603px,1164px 603px,1164px 776px,0px 776px)' },
  v: { src: 'img/batea-clip-v.jpg', w: 724, h: 1284, rec: { x: 124, y: 694, w: 204, wall: 850 }, focus: [226, 765], Z: 1.85, front: 'polygon(0px 849px,724px 849px,724px 1284px,0px 1284px)' }
};
let V = VAR.v;

const CSS = `
#crate{position:fixed;inset:0;z-index:6;overflow:hidden;opacity:0;pointer-events:none;transition:opacity .5s;color:#f4ede4;background:#120a05}
#crate.on{opacity:1;pointer-events:auto}
#crate .bg{position:absolute;inset:-40px;background:center/cover no-repeat;filter:brightness(.55)}
#crate .bw{position:absolute;left:0;top:0;transform-origin:0 0;touch-action:none}
#crate .bw>img{display:block;width:100%;height:100%;user-select:none;-webkit-user-drag:none}
#crate .fr{position:absolute;inset:0;background:0 0/100% 100% no-repeat;z-index:50;pointer-events:none}
.cr-top{position:absolute;left:0;right:0;top:0;z-index:5;display:flex;align-items:center;gap:8px;padding:max(12px,env(safe-area-inset-top)) 12px 8px;flex-wrap:wrap;background:linear-gradient(#000c,#0000)}
.cr-tabs{display:flex;gap:6px;overflow-x:auto;max-width:100%;scrollbar-width:none}
.cr-b{min-height:44px;padding:0 15px;border-radius:99px;border:1px solid #ffffff2b;background:#0006;color:#f4ede4;font:500 14.5px "DM Sans",sans-serif;cursor:pointer;white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.cr-b[aria-selected=true]{background:#f3dca3;color:#1b0f08;border-color:#f3dca3;font-weight:700}
.cr-b:focus-visible,#cr-pull:focus-visible{outline:2px solid #ff3d7a;outline-offset:3px}
.cr-who{margin-left:auto;font-size:13px;color:#cbbfb2;display:flex;align-items:center;gap:6px}.cr-who button{background:none;border:0;color:#ff8fb0;font:inherit;min-height:44px;cursor:pointer}
.rec{position:absolute;transform-origin:50% 100%;transition:transform .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),filter .5s,opacity .4s;will-change:transform}
.rec .sl{position:absolute;inset:0;background:#2a2420 center/cover no-repeat;filter:brightness(.86) sepia(.18) saturate(.95);border-radius:2px;box-shadow:0 -14px 34px #000b,0 0 0 1px #0006}
.rec .sl::after{content:"";position:absolute;inset:0;border-radius:2px;pointer-events:none;
  background:linear-gradient(#ffd9a01c,#0000 30%,#0000 62%,#000a 100%),radial-gradient(circle at 50% 50%,#0000 0 36%,#ffffff12 37.5% 40%,#0000 41.5%),linear-gradient(100deg,#ffffff1f,#0000 22%,#0000 75%,#0000003d),
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 .55 0 0 0 0 .5 0 0 0 0 .42 0 0 0 .18 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  box-shadow:inset 0 2px 0 #ffffff33,inset 0 0 0 1px #0000005c,inset 0 0 24px #00000055}
.rec.pull{transform:perspective(1600px) rotateX(4deg) translateY(-30%)!important;opacity:0!important}
.cr-msg{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:min(90%,420px);text-align:center;z-index:60;color:#e7dccf;display:grid;gap:10px;padding:18px;border-radius:16px;background:#000a;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.cr-msg[hidden]{display:none}.cr-msg b{font:400 28px/1.1 "Abril Fatface",serif;color:#f3dca3}
.cr-info{position:absolute;left:0;right:0;bottom:0;z-index:6;padding:10px 16px max(14px,env(safe-area-inset-bottom));display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;background:linear-gradient(#0000,#000d 40%)}
.cr-info h3{margin:0;font:400 clamp(22px,3.2vh,30px)/1.1 "Abril Fatface",serif;color:#f3dca3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-info p{margin:2px 0 0;color:#cbbfb2;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-info small{grid-column:1/-1;color:#9d9185;font-size:13px}
#cr-pull{min-height:50px;padding:0 20px;border-radius:99px;border:0;background:#ff3d7a;color:#fff;font:700 15px "DM Sans",sans-serif;cursor:pointer;box-shadow:0 0 26px #ff3d7a66}
.cr-note{position:absolute;left:50%;top:76px;transform:translateX(-50%);z-index:7;padding:9px 16px;border-radius:12px;background:#000c;border:1px solid #ffffff2b;font-size:14.5px;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}
.cr-note.on{opacity:1}
@media (prefers-reduced-motion:reduce){.rec{transition:none}}
`;
/* solo álbumes: La Tocata es para escuchar discos completos */
const TABS = [['albums', 'Mis álbumes'], ['recent', 'Escuchados']];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let root, box, hooks, recs = [], cur = 0, tab = 'albums', cache = {}, nodes = new Map(), on = false, loading = false, jit = [];

export function initCrate(h){
  hooks = h; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('section'); root.id = 'crate'; root.setAttribute('aria-label', 'Batea de discos');
  root.innerHTML = `<div class="bg"></div><div class="bw" id="cr-box"><img alt="" draggable="false"><div class="fr"></div></div>
    <div class="cr-top"><button class="cr-b" id="cr-back" aria-label="Volver a la tienda">← Tienda</button><div class="cr-tabs" role="tablist">${TABS.map(t => `<button class="cr-b" role="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="cr-who" id="cr-who"></div></div>
    <div class="cr-msg" id="cr-msg" hidden></div><div class="cr-note" id="cr-note"></div>
    <div class="cr-info"><div><h3 id="cr-t"></h3><p id="cr-a"></p></div><button id="cr-pull">Al tocadiscos</button><small id="cr-h"></small></div>`;
  document.body.appendChild(root); box = root.querySelector('#cr-box');
  root.querySelector('#cr-back').onclick = () => hooks.onBack();
  root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTab(b.dataset.t));
  root.querySelector('#cr-pull').onclick = pull;
  let sy = null, sx = 0, t0 = 0;
  box.addEventListener('pointerdown', e => { sy = e.clientY; sx = e.clientX; t0 = performance.now(); });
  box.addEventListener('pointerup', e => { if(sy == null) return; const dy = e.clientY - sy, dx = e.clientX - sx; sy = null;
    if(Math.abs(dy) > 26 || Math.abs(dx) > 40){ const n = Math.max(1, Math.min(6, Math.round(Math.max(Math.abs(dy), Math.abs(dx)) / 85))); go((Math.abs(dy) >= Math.abs(dx) ? dy > 0 : dx < 0) ? n : -n); }
    else if(performance.now() - t0 < 420) pull(); });
  let wl = 0; box.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if(n - wl < 110) return; wl = n; go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  addEventListener('keydown', e => { if(!on) return; const k = e.key, a = document.activeElement, inTop = a && a.closest && a.closest('.cr-top');
    if(k === 'ArrowRight' && !inTop){ e.preventDefault(); go(1); } else if(k === 'ArrowLeft' && !inTop){ e.preventDefault(); go(-1); }
    else if(k === 'ArrowDown' || k === 'ArrowUp'){ e.preventDefault(); const i = TABS.findIndex(t => t[0] === tab); setTab(TABS[(i + (k === 'ArrowDown' ? 1 : TABS.length - 1)) % TABS.length][0]); }
    else if((k === 'Enter' || k === ' ') && !inTop && !(a && a.id === 'cr-pull')){ e.preventDefault(); pull(); }
    else if(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(k)){ e.preventDefault(); hooks.onBack(); } });
  addEventListener('resize', () => on && size());
}
let lean = 1;
function size(){
  const vw = innerWidth, vh = innerHeight, nv = vw / vh >= 1.05 ? VAR.h : VAR.v;
  if(nv !== V || !box.dataset.v){ V = nv; box.dataset.v = 1; Object.assign(box.style, { width: V.w + 'px', height: V.h + 'px' }); box.querySelector('img').src = V.src;
    const fr = box.querySelector('.fr'); fr.style.backgroundImage = `url(${V.src})`; fr.style.clipPath = fr.style.webkitClipPath = V.front; root.querySelector('.bg').style.backgroundImage = `url(${V.src})`; nodes.forEach((n, i) => place(n, i, i - cur)); }
  /* con lean = 0 calza exacto con el último cuadro del video; con 1, inclinado sobre el compartimento */
  const e = lean * lean * (3 - 2 * lean), s = Math.max(vw / V.w, vh / V.h) * (1 + (V.Z - 1) * e);
  const fx = V.w / 2 + (V.focus[0] - V.w / 2) * e, fy = V.h / 2 + (V.focus[1] - V.h / 2) * e;
  let tx = vw / 2 - fx * s, ty = vh / 2 - fy * s;
  tx = Math.min(0, Math.max(vw - V.w * s, tx)); ty = Math.min(0, Math.max(vh - V.h * s, ty));
  box.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
}
function leanIn(){ lean = 0; size(); const t0 = performance.now(); const f = now => { lean = Math.min(1, (now - t0) / 1100); size(); if(lean < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
export function showCrate(note, opts = {}){
  on = true; root.classList.add('on'); if(opts.lean){ lean = 0; } else lean = 1; size(); if(opts.lean) setTimeout(leanIn, 60); who(); setTab(tab, !recs.length || (hooks.demo() ? !cache['demo:' + tab] : !cache[tab]));
  if(note){ const n = root.querySelector('#cr-note'); n.textContent = note; n.classList.add('on'); setTimeout(() => n.classList.remove('on'), 3200); }
  setTimeout(() => root.querySelector('#cr-pull').focus({ preventScroll: true }), 200);
}
export function hideCrate(){ on = false; root.classList.remove('on'); }
function who(){ const w = root.querySelector('#cr-who');
  w.innerHTML = hooks.demo() ? `<span>Modo demo</span><button id="cr-cn">Conectar Spotify</button>` : `<span>${esc(SP.me || 'Spotify')}</span><button id="cr-out">Salir</button>`;
  const cn = w.querySelector('#cr-cn'), out = w.querySelector('#cr-out'); if(cn) cn.onclick = () => hooks.onConnect(); if(out) out.onclick = () => { SP.logout(); hooks.onBack(); }; }
async function setTab(t, force){
  if(t === tab && !force && recs.length) return; tab = t;
  root.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  const key = (hooks.demo() ? 'demo:' : '') + t;
  if(cache[key]){ recs = cache[key]; cur = Math.min(LS.get('cur:' + key, 0), Math.max(0, recs.length - 1)); return render(true); }
  recs = []; clear(); msg('Buscando discos…'); loading = true;
  try{
    const list = hooks.demo() ? hooks.demoAlbums(t) : t === 'albums' ? await SP.albums() : t === 'playlists' ? await SP.playlists() : await SP.recent();
    cache[key] = list; loading = false; if(tab !== t) return; recs = list; cur = 0;
    if(!list.length) return msg(t === 'albums' ? '<b>La batea está vacía</b>Guarda álbumes en Spotify (con el corazón) y aparecerán aquí.' : t === 'playlists' ? '<b>No hay playlists</b>Crea o sigue playlists en Spotify.' : '<b>Nada reciente</b>Escucha algo en Spotify y vuelve.', true);
    render(true);
  }catch(e){ loading = false; msg(`<b>No pude traer tus discos</b>${esc(e.message)}`, true); }
}
function clear(){ nodes.forEach(n => n.remove()); nodes.clear(); }
function msg(h, html){ const m = root.querySelector('#cr-msg'); m.hidden = !h; m.innerHTML = html ? h : esc(h || ''); if(h){ root.querySelector('#cr-t').textContent = ''; root.querySelector('#cr-a').textContent = ''; root.querySelector('#cr-pull').hidden = true; root.querySelector('#cr-h').textContent = ''; } }
function go(n){ if(!recs.length) return; const c = Math.max(0, Math.min(recs.length - 1, cur + n)); if(c === cur) return; cur = c; hooks.sfx('flip'); render(); }
function render(fresh){
  msg(''); if(fresh) clear(); LS.set('cur:' + (hooks.demo() ? 'demo:' : '') + tab, cur);
  const lo = cur - 1, hi = cur + 1;
  for(const [i, n] of nodes) if(i < lo || i > hi){ n.remove(); nodes.delete(i); }
  for(let i = Math.max(0, lo); i <= Math.min(recs.length - 1, hi); i++){
    let n = nodes.get(i);
    if(!n){ n = document.createElement('div'); n.className = 'rec'; n.innerHTML = `<div class="sl" style="background-image:url('${esc(recs[i].img)}')"></div>`;
      if(!jit[i % 64]) jit[i % 64] = [(Math.random() - .5) * 40, (Math.random() - .5) * 2.2, (Math.random() - .5) * 10];
      box.insertBefore(n, box.querySelector('.fr')); nodes.set(i, n); n.style.transition = 'none'; place(n, i, i - cur + (fresh ? 0 : i < cur ? -1 : 1)); n.offsetWidth; n.style.transition = ''; }
    place(n, i, i - cur);
  }
  const r = recs[cur]; root.querySelector('#cr-t').textContent = r.name; root.querySelector('#cr-a').textContent = r.artist + (r.year ? ' · ' + r.year : '');
  root.querySelector('#cr-pull').hidden = false;
  root.querySelector('#cr-h').textContent = `${cur + 1} de ${recs.length} · ${matchMedia('(pointer:coarse)').matches ? 'desliza para hojear, toca para sacarlo' : 'flechas o rueda para hojear · Enter para tocarlo'}`;
}
/* posición de cada disco dentro de la batea de la foto */
/* el disco elegido ocupa el compartimento izquierdo de la batea, asomado sobre el borde */
function place(n, i, d){
  const R = V.rec, lift = Math.max(0, Math.min(R.w * .35, R.y + R.w - R.wall - 4));
  n.style.left = R.x + 'px'; n.style.width = n.style.height = R.w + 'px';
  if(d < 0){ n.style.top = (R.y - lift) + 'px'; n.style.transform = 'perspective(1400px) rotateX(-42deg) translateY(22%)'; n.style.zIndex = 40; n.style.filter = 'brightness(.5)'; n.style.opacity = 0; return; }
  if(d === 0){ n.style.top = (R.y - lift) + 'px'; n.style.transform = 'perspective(1400px) rotateX(6deg)'; n.style.zIndex = 30; n.style.filter = 'none'; n.style.opacity = 1; return; }
  n.style.top = (R.y - 8) + 'px'; n.style.transform = 'perspective(1400px) rotateX(10deg) scale(.96)'; n.style.zIndex = 20; n.style.filter = 'brightness(.4)'; n.style.opacity = 0;
}
function pull(){
  if(!recs.length || loading) return; const r = recs[cur], n = nodes.get(cur); hooks.sfx('pull');
  if(n){ n.classList.add('pull'); setTimeout(() => n.classList.remove('pull'), 900); }
  setTimeout(() => hooks.onPick(r), 380);
}
