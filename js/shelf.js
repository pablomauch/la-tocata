/* La Tocata · la batea: hojear discos como en una disquería */
import { SP, LS } from './spotify.js';

const CSS = `
#shelf{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;background:radial-gradient(120% 80% at 50% 10%,#3a2418 0%,#1a0f0a 55%,#090605 100%);color:#f4ede4;opacity:0;pointer-events:none;transition:opacity .6s;overflow:hidden}
#shelf.on{opacity:1;pointer-events:auto}
#shelf::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,#0000 0 38px,#00000022 38px 40px),radial-gradient(60% 40% at 50% 0%,#ffb36b22,#0000);pointer-events:none}
.sh-top{position:relative;display:flex;align-items:center;gap:10px;padding:max(12px,env(safe-area-inset-top)) 14px 6px;flex-wrap:wrap}
.sh-top .who{margin-left:auto;font-size:13px;color:#b9b0a6;display:flex;gap:8px;align-items:center}
.sh-top .who button{background:none;border:0;color:#ff7aa2;font:inherit;cursor:pointer;min-height:44px;padding:0 4px}
.sh-tabs{display:flex;gap:6px;overflow-x:auto;max-width:100%}
.sh-tabs button,.sh-ic{min-height:44px;padding:0 16px;border-radius:99px;border:1px solid #ffffff26;background:#00000040;color:#f4ede4;font:500 15px "DM Sans",sans-serif;cursor:pointer;white-space:nowrap}
.sh-tabs button[aria-selected=true]{background:#f6dfa4;color:#1a0f0a;border-color:#f6dfa4;font-weight:700}
.sh-ic{display:grid;place-items:center;padding:0 14px}
.sh-tabs button:focus-visible,.sh-ic:focus-visible,#sh-pull:focus-visible{outline:2px solid #ff3d7a;outline-offset:3px}
.stage{position:relative;flex:1;min-height:0;perspective:1100px;perspective-origin:50% -10%;touch-action:none;cursor:grab}
.crate{position:absolute;left:50%;bottom:9%;width:var(--S);height:var(--S);margin-left:calc(var(--S) / -2);transform-style:preserve-3d;transform:rotateX(22deg)}
.rec{position:absolute;inset:0;transform-origin:50% 100%;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.2,.8,.2,1),filter .5s,opacity .4s;will-change:transform}
.slv{position:absolute;inset:0;border-radius:2px;background:#222 center/cover no-repeat;box-shadow:0 1px 0 #ffffff22 inset,0 -14px 30px #0008,0 2px 2px #0009}
.slv::after{content:"";position:absolute;inset:0;border-radius:2px;background:radial-gradient(circle at 50% 50%,#0000 0 37%,#ffffff12 38.5% 40.5%,#0000 42%),linear-gradient(115deg,#ffffff1c,#0000 30%,#0000 70%,#0000003a),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .13 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");mix-blend-mode:normal;box-shadow:inset 0 0 0 1px #0000004d,inset 0 0 12px #00000040}
.rec.pull{transform:translateZ(80px) translateY(-115%) rotateX(-6deg)!important;opacity:0}
.divider{position:absolute;left:-4%;right:-4%;bottom:0;height:calc(var(--S) * 1.08);transform-origin:50% 100%;background:linear-gradient(#e9dcc2,#d8c7a6);border-radius:10px 10px 0 0;box-shadow:0 -10px 30px #0007}
.divider span{position:absolute;top:2%;left:50%;transform:translateX(-50%);padding:2px 18px 6px;background:#e9dcc2;border-radius:8px 8px 0 0;font:400 clamp(18px,3.6vh,28px) "Permanent Marker",cursive;color:#2a1a10;white-space:nowrap}
.front{position:absolute;left:-9%;right:-9%;bottom:-3%;height:30%;transform:translateZ(40px);border-radius:4px;background:linear-gradient(180deg,#00000000 0,#00000055 100%),repeating-linear-gradient(0deg,#6b4428 0 3px,#5a3820 3px 5px,#704a2c 5px 9px),#5d3a22;box-shadow:0 -2px 0 #9a6a42 inset,0 18px 40px #000c,0 -8px 20px #0006;pointer-events:none}
.front::after{content:"";position:absolute;inset:8px 18px auto;height:2px;background:#00000040;box-shadow:0 30px 0 #00000030}
.sh-msg[hidden]{display:none}
.sh-msg{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px;color:#b9b0a6;gap:12px}
.sh-msg b{font:400 30px/1.1 "Abril Fatface",serif;color:#f6dfa4}
.sh-info{position:relative;padding:8px 18px max(16px,env(safe-area-inset-bottom));display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 14px;background:linear-gradient(#0000,#000a)}
.sh-info h3{margin:0;font:400 clamp(22px,3.4vh,32px)/1.1 "Abril Fatface",serif;color:#f6dfa4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-info p{margin:2px 0 0;color:#b9b0a6;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-info small{grid-column:1/-1;color:#8f857b;font-size:13px}
#sh-pull{min-height:48px;padding:0 20px;border-radius:99px;border:0;background:#ff3d7a;color:#fff;font:700 15px "DM Sans",sans-serif;cursor:pointer;box-shadow:0 0 24px #ff3d7a66}
@media (prefers-reduced-motion:reduce){.rec{transition:none}}
`;

let root, stage, crate, hooks, recs = [], cur = 0, tab = 'albums', cache = {}, nodes = new Map(), on = false, loading = false;
const TABS = [['albums', 'Mis álbumes', 'ÁLBUMES'], ['playlists', 'Mis playlists', 'PLAYLISTS'], ['recent', 'Escuchados', 'RECIÉN ESCUCHADOS']];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initShelf(h){
  hooks = h;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('section'); root.id = 'shelf'; root.setAttribute('aria-label', 'Batea de discos');
  root.innerHTML = `<div class="sh-top"><button class="sh-ic" id="sh-back" aria-label="Volver a la calle"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg></button>
    <div class="sh-tabs" role="tablist">${TABS.map(t => `<button role="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="who" id="sh-who"></div></div>
    <div class="stage" id="sh-stage"><div class="crate" id="sh-crate"></div><div class="sh-msg" id="sh-msg" hidden></div></div>
    <div class="sh-info"><div><h3 id="sh-title"></h3><p id="sh-artist"></p></div><button id="sh-pull">Sacar el disco</button><small id="sh-hint"></small></div>`;
  document.body.appendChild(root);
  stage = root.querySelector('#sh-stage'); crate = root.querySelector('#sh-crate');
  root.querySelector('#sh-back').onclick = () => hooks.onBack();
  root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTab(b.dataset.t));
  root.querySelector('#sh-pull').onclick = pull;
  /* gestos */
  let sy = null, sx = 0, t0 = 0;
  stage.addEventListener('pointerdown', e => { sy = e.clientY; sx = e.clientX; t0 = performance.now(); });
  stage.addEventListener('pointerup', e => { if(sy == null) return; const dy = e.clientY - sy, dx = e.clientX - sx; sy = null;
    if(Math.abs(dy) > 28 || Math.abs(dx) > 40){ const steps = Math.max(1, Math.min(6, Math.round(Math.abs(dy || dx) / 90))); go((dy < 0 || (Math.abs(dx) > Math.abs(dy) && dx < 0)) ? steps : -steps); }
    else if(performance.now() - t0 < 400){ const r = crate.getBoundingClientRect(); if(e.clientY > r.top - 40) pull(); } });
  let wl = 0; stage.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if(n - wl < 120) return; wl = n; go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  addEventListener('keydown', e => { if(!on) return;
    const k = e.key;
    if(k === 'ArrowRight'){ e.preventDefault(); go(1); } else if(k === 'ArrowLeft'){ e.preventDefault(); go(-1); }
    else if(k === 'ArrowDown' || k === 'ArrowUp'){ e.preventDefault(); const i = TABS.findIndex(t => t[0] === tab); setTab(TABS[(i + (k === 'ArrowDown' ? 1 : TABS.length - 1)) % TABS.length][0]); }
    else if(k === 'Enter' || k === ' '){ if(document.activeElement && document.activeElement.closest && document.activeElement.closest('.sh-top')) return; e.preventDefault(); pull(); }
    else if(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(k)){ e.preventDefault(); hooks.onBack(); } });
  addEventListener('resize', size);
}

function size(){ const r = stage.getBoundingClientRect(); const S = Math.min(r.width * .7, r.height * .66, 460); root.style.setProperty('--S', S + 'px'); }

export function showShelf(){ on = true; root.classList.add('on'); size(); who(); setTab(tab, true); }
export function hideShelf(){ on = false; root.classList.remove('on'); }

function who(){ const w = root.querySelector('#sh-who');
  if(hooks.demo()) w.innerHTML = `<span>Modo demo</span><button id="sh-cn">Conectar Spotify</button>`;
  else w.innerHTML = `<span>${esc(SP.me || 'Spotify')}</span><button id="sh-out">Desconectar</button>`;
  const cn = w.querySelector('#sh-cn'), out = w.querySelector('#sh-out');
  if(cn) cn.onclick = () => hooks.onConnect(); if(out) out.onclick = () => { SP.logout(); hooks.onBack(); }; }

async function setTab(t, force){
  if(t === tab && !force && recs.length) return; tab = t;
  root.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  const key = (hooks.demo() ? 'demo:' : '') + t;
  if(cache[key]){ recs = cache[key]; cur = Math.min(LS.get('cur:' + key, 0), Math.max(0, recs.length - 1)); return render(true); }
  recs = []; nodes.forEach(n => n.remove()); nodes.clear(); msg('Buscando discos…'); loading = true;
  try{
    let list;
    if(hooks.demo()) list = hooks.demoAlbums(t);
    else list = t === 'albums' ? await SP.albums() : t === 'playlists' ? await SP.playlists() : await SP.recent();
    cache[key] = list; if(tab !== t) return; recs = list; cur = 0; loading = false;
    if(!list.length) return msg(t === 'albums' ? '<b>La batea está vacía</b>Guarda álbumes en Spotify (el corazón) y aparecerán aquí.' : t === 'playlists' ? '<b>No hay playlists</b>Crea o sigue playlists en Spotify.' : '<b>Nada reciente</b>Escucha algo en Spotify y vuelve.', true);
    render(true);
  }catch(e){ loading = false; msg(`<b>No pude traer tus discos</b>${esc(e.message)}`, true); if(e.status === 401) hooks.onConnect(); }
}

function msg(h, html){ const m = root.querySelector('#sh-msg'); m.hidden = !h; m.innerHTML = html ? h : esc(h || ''); if(h){ root.querySelector('#sh-title').textContent = ''; root.querySelector('#sh-artist').textContent = ''; root.querySelector('#sh-pull').hidden = true; } }

function go(n){ if(!recs.length) return; const c = Math.max(0, Math.min(recs.length - 1, cur + n)); if(c === cur) return; cur = c; hooks.sfx && hooks.sfx('flip'); render(); }

function render(fresh){
  msg('');
  const lo = cur - 3, hi = cur + 9, key = (hooks.demo() ? 'demo:' : '') + tab; LS.set('cur:' + key, cur);
  for(const [i, n] of nodes) if(i < lo || i > hi || fresh){ n.remove(); nodes.delete(i); }
  for(let i = Math.max(0, lo); i <= Math.min(recs.length - 1, hi); i++){
    let n = nodes.get(i);
    if(!n){ n = document.createElement('div'); n.className = 'rec'; n.innerHTML = `<div class="slv" style="background-image:url('${esc(recs[i].img)}')"></div>`; crate.appendChild(n); nodes.set(i, n);
      n.style.transition = 'none'; place(n, i - cur + (fresh ? 0 : (i < cur ? -1 : 1))); n.offsetWidth; n.style.transition = ''; }
    place(n, i - cur);
  }
  let dv = crate.querySelector('.divider'); if(!dv){ dv = document.createElement('div'); dv.className = 'divider'; crate.prepend(dv); }
  dv.innerHTML = `<span>${TABS.find(t => t[0] === tab)[2]}</span>`; dv.style.transform = `translateZ(${-(recs.length - cur) * 22 - 18}px) rotateX(4deg)`; dv.style.display = recs.length - cur > 9 ? 'none' : '';
  if(!crate.querySelector('.front')){ const f = document.createElement('div'); f.className = 'front'; crate.appendChild(f); }
  const r = recs[cur];
  root.querySelector('#sh-title').textContent = r.name; root.querySelector('#sh-artist').textContent = r.artist + (r.year ? ' · ' + r.year : '');
  root.querySelector('#sh-pull').hidden = false;
  root.querySelector('#sh-hint').textContent = `${cur + 1} de ${recs.length} · ${matchMedia('(pointer:coarse)').matches ? 'desliza hacia arriba o abajo para hojear' : 'usa las flechas o la rueda para hojear'}`;
}

function place(n, d){
  if(d < 0){ const k = -d; n.style.transform = `translateZ(${60 + k * 2}px) rotateX(${-(74 + k * 5)}deg)`; n.style.zIndex = 300 - k; n.style.filter = `brightness(${.6 - k * .08})`; n.style.opacity = k > 1 ? 0 : 1; }
  else if(d === 0){ n.style.transform = 'translateY(-7%) translateZ(8px) rotateX(-2deg)'; n.style.zIndex = 120; n.style.filter = 'none'; n.style.opacity = 1; }
  else { n.style.transform = `translateY(${-(9 + d * 3.2)}%) translateZ(${-d * 18}px) rotateX(${4 + Math.min(d, 5)}deg)`; n.style.zIndex = 100 - d; n.style.filter = `brightness(${1 - d * .085})`; n.style.opacity = d > 8 ? 0 : 1; }
}

function pull(){
  if(!recs.length || loading) return; const r = recs[cur], n = nodes.get(cur);
  hooks.sfx && hooks.sfx('pull');
  if(n){ n.classList.add('pull'); setTimeout(() => n.classList.remove('pull'), 900); }
  setTimeout(() => hooks.onPick(r), 420);
}
export function shelfFocus(){ root.querySelector('#sh-pull').focus({ preventScroll: true }); }
