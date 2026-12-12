/* La Tocata · la batea: hojear discos dentro de un cajón de madera real */
import { SP, LS } from './spotify.js';

/* coordenadas del cajón (foto 1312×1199) */
const CW = 1312, CH = 1199, HEAD = 330;   // HEAD: espacio sobre el cajón para el disco levantado
const FRONT = 'polygon(3% 36%,34.6% 36%,35.6% 38.5%,37.6% 43.3%,39.6% 43.9%,60.5% 43.9%,62.6% 43.2%,64.3% 38.5%,65.2% 36%,97% 36%,97% 97%,3% 97%)';
const slot = t => { const w = 1120 - 300 * t, b = 1135 - 420 * t; return { w, b }; };

const CSS = `
#crate{position:fixed;inset:0;z-index:6;overflow:hidden;opacity:0;pointer-events:none;transition:opacity .5s;color:#f4ede4;background:#0d0805}
#crate.on{opacity:1;pointer-events:auto}
#crate .bg{position:absolute;inset:-30px;background:#0d0805 center/cover no-repeat;filter:brightness(.45) saturate(1.1)}
#crate .bg::after{content:"";position:absolute;inset:0;background:radial-gradient(80% 60% at 50% 70%,#0000 0,#000a 100%)}
#crate .floor{position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(#0000,#1a0e07cc 30%,#0d0704)}
.cr-top{position:absolute;left:0;right:0;top:0;z-index:5;display:flex;align-items:center;gap:8px;padding:max(12px,env(safe-area-inset-top)) 12px 8px;flex-wrap:wrap;background:linear-gradient(#000b,#0000)}
.cr-tabs{display:flex;gap:6px;overflow-x:auto;max-width:100%;scrollbar-width:none}
.cr-b{min-height:44px;padding:0 15px;border-radius:99px;border:1px solid #ffffff2b;background:#0006;color:#f4ede4;font:500 14.5px "DM Sans",sans-serif;cursor:pointer;white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.cr-b[aria-selected=true]{background:#f3dca3;color:#1b0f08;border-color:#f3dca3;font-weight:700}
.cr-b:focus-visible,#cr-pull:focus-visible{outline:2px solid #ff3d7a;outline-offset:3px}
.cr-who{margin-left:auto;font-size:13px;color:#cbbfb2;display:flex;align-items:center;gap:6px}.cr-who button{background:none;border:0;color:#ff8fb0;font:inherit;min-height:44px;cursor:pointer}
.box{position:absolute;left:50%;transform:translateX(-50%);width:var(--w);height:calc(var(--w) * ${(CH + HEAD) / CW});touch-action:none;cursor:grab}
.box>*{position:absolute}
.box .cr-img{left:0;top:${HEAD / (CH + HEAD) * 100}%;width:100%;height:${CH / (CH + HEAD) * 100}%;background:url(img/batea.webp) center/100% 100% no-repeat;filter:drop-shadow(0 30px 30px #000c)}
.box .cr-front{left:0;top:${HEAD / (CH + HEAD) * 100}%;width:100%;height:${CH / (CH + HEAD) * 100}%;background:url(img/batea.webp) center/100% 100% no-repeat;clip-path:${FRONT};-webkit-clip-path:${FRONT};z-index:400;pointer-events:none}
.box .cr-front::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 34%,#0000004d 37%,#0000 42%)}
.rec{z-index:1;transform-origin:50% 100%;transition:left .45s cubic-bezier(.2,.8,.2,1),top .45s cubic-bezier(.2,.8,.2,1),width .45s cubic-bezier(.2,.8,.2,1),height .45s cubic-bezier(.2,.8,.2,1),transform .45s cubic-bezier(.2,.8,.2,1),filter .45s,opacity .35s}
.rec .sl{position:absolute;inset:0;background:#2a2420 center/cover no-repeat;border-radius:1.5px;box-shadow:0 0 0 1px #0000004d,0 -6px 18px #0007,0 4px 10px #000a}
.rec .sl::after{content:"";position:absolute;inset:0;border-radius:1.5px;pointer-events:none;
  background:radial-gradient(circle at 50% 50%,#0000 0 36%,#ffffff14 37.5% 40%,#0000 41.5%),linear-gradient(100deg,#ffffff24,#0000 22%,#0000 75%,#00000038),
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 .55 0 0 0 0 .5 0 0 0 0 .42 0 0 0 .16 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  box-shadow:inset 0 2px 0 #ffffff2e,inset 0 0 0 1px #0000005c,inset 0 0 22px #0000004d}
.rec.back .sl{background:linear-gradient(#e2d6bf,#cdbd9f)}
.rec.back .sl::before{content:"";position:absolute;left:12%;right:12%;top:14%;bottom:16%;background:repeating-linear-gradient(#0000 0 7%,#3b2a1a33 7% 8.2%)}
.rec.pull{opacity:0!important;transform:translateY(-40%) scale(1.04)!important}
.cr-msg{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:min(90%,420px);text-align:center;z-index:500;color:#e7dccf;display:grid;gap:10px;padding:18px;border-radius:16px;background:#0009;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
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
const TABS = [['albums', 'Mis álbumes'], ['playlists', 'Mis playlists'], ['recent', 'Escuchados']];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let root, box, hooks, recs = [], cur = 0, tab = 'albums', cache = {}, nodes = new Map(), on = false, loading = false, jit = [];

export function initCrate(h){
  hooks = h; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('section'); root.id = 'crate'; root.setAttribute('aria-label', 'Batea de discos');
  root.innerHTML = `<div class="bg"></div><div class="floor"></div>
    <div class="cr-top"><button class="cr-b" id="cr-back" aria-label="Volver a la tienda">← Tienda</button><div class="cr-tabs" role="tablist">${TABS.map(t => `<button class="cr-b" role="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="cr-who" id="cr-who"></div></div>
    <div class="box" id="cr-box"><div class="cr-img"></div><div class="cr-front"></div></div><div class="cr-msg" id="cr-msg" hidden></div><div class="cr-note" id="cr-note"></div>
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
function size(){
  const vw = innerWidth, vh = innerHeight, top = vw < 600 ? 112 : 70, bottom = 112, avail = vh - top - bottom;
  const w = Math.min(vw * .96, avail / ((CH + HEAD) / CW), 820); box.style.setProperty('--w', w + 'px');
  box.style.top = (top + Math.max(0, (avail - w * (CH + HEAD) / CW) * .65)) + 'px';
  root.querySelector('.bg').style.backgroundImage = `url(img/interior-${vw / vh >= 1.05 ? 'h' : 'v'}-blur.jpg)`;
}
export function showCrate(note){
  on = true; root.classList.add('on'); size(); who(); setTab(tab, !recs.length || (hooks.demo() ? !cache['demo:' + tab] : !cache[tab]));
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
  const lo = cur - 2, hi = cur + 8;
  for(const [i, n] of nodes) if(i < lo || i > hi){ n.remove(); nodes.delete(i); }
  for(let i = Math.max(0, lo); i <= Math.min(recs.length - 1, hi); i++){
    let n = nodes.get(i);
    if(!n){ n = document.createElement('div'); n.className = 'rec'; n.innerHTML = `<div class="sl" style="background-image:url('${esc(recs[i].img)}')"></div>`;
      if(!jit[i % 64]) jit[i % 64] = [(Math.random() - .5) * 40, (Math.random() - .5) * 2.2, (Math.random() - .5) * 10];
      box.insertBefore(n, box.querySelector('.cr-front')); nodes.set(i, n); n.style.transition = 'none'; place(n, i, i - cur + (fresh ? 0 : i < cur ? -1 : 1)); n.offsetWidth; n.style.transition = ''; }
    place(n, i, i - cur);
  }
  const r = recs[cur]; root.querySelector('#cr-t').textContent = r.name; root.querySelector('#cr-a').textContent = r.artist + (r.year ? ' · ' + r.year : '');
  root.querySelector('#cr-pull').hidden = false;
  root.querySelector('#cr-h').textContent = `${cur + 1} de ${recs.length} · ${matchMedia('(pointer:coarse)').matches ? 'desliza para hojear, toca para sacarlo' : 'flechas o rueda para hojear · Enter para tocarlo'}`;
}
/* posición de cada disco en el cajón, en % del contenedor */
function place(n, i, d){
  const TOT = CH + HEAD, [jx, jr, jy] = jit[i % 64] || [0, 0, 0], P = (v, of) => v / of * 100 + '%';
  n.classList.toggle('back', d < 0);
  if(d < 0){ /* discos ya hojeados: inclinados hacia adelante, se ve el reverso */
    const { w, b } = slot(.04); n.style.width = P(w, CW); n.style.height = P(w, TOT); n.style.left = P(656 - w / 2 + jx, CW); n.style.top = P(HEAD + b - w, TOT);
    n.style.transform = 'perspective(1400px) rotateX(-75deg)'; n.style.zIndex = 600 + d; n.style.filter = 'brightness(.5)'; n.style.opacity = 0; return; }
  const t = .1 + d * .06, { w, b } = slot(t), lift = d === 0 ? w * .2 : 0;
  n.style.width = P(w, CW); n.style.height = P(w, TOT); n.style.left = P(656 - w / 2 + (d ? jx : 0), CW); n.style.top = P(HEAD + b - w - lift + (d ? jy : 0), TOT);
  n.style.transform = d === 0 ? 'rotateZ(0deg)' : `rotateZ(${jr}deg)`; n.style.zIndex = 300 - d; n.style.filter = d === 0 ? 'none' : `brightness(${.78 - d * .07})`; n.style.opacity = d > 7 ? 0 : 1;
}
function pull(){
  if(!recs.length || loading) return; const r = recs[cur], n = nodes.get(cur); hooks.sfx('pull');
  if(n){ n.classList.add('pull'); setTimeout(() => n.classList.remove('pull'), 900); }
  setTimeout(() => hooks.onPick(r), 380);
}
