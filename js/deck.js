/* La Tocata · el tocadiscos sobre la foto real: brazo recortado que gira en su pivote y disco con la carátula */
import { SP, SDK, LS, IS_IOS } from './spotify.js?v=0.8.8';

/* coordenadas en la foto del tocadiscos (1254×1254) */
const B = 1254, SP_X = 528, SP_Y = 578, REC_R = 395, REC_IMG = REC_R * 2 * 1254 / 1227, LAB_R = 212 / 613.5 * REC_R;
const PIV = [1015, 343], V0 = [962 - 1015, 918 - 343], ARM_BOX = [900, 150, 200, 810];
const R_OUT = 383, R_IN = 170;
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const radAt = a => { const t = rot(V0, a); return Math.hypot(PIV[0] + t[0] - SP_X, PIV[1] + t[1] - SP_Y); };
function angFor(r){ let lo = 0, hi = 1.2; for(let i = 0; i < 40; i++){ const m = (lo + hi) / 2; if(radAt(m) > r) lo = m; else hi = m; } return (lo + hi) / 2; }
const A_REST = 0, A_MAX = angFor(R_IN - 14), P = v => v / B * 100 + '%';

const CSS = `
#deck{position:fixed;inset:0;z-index:7;overflow:hidden;color:#f4ede4;background:#1a0d06;opacity:0;pointer-events:none;transition:opacity .5s}
#deck.on{opacity:1;pointer-events:auto}
#deck .wood{position:absolute;inset:-60px;background:url(img/tocadiscos.jpg) 0 0/220% auto;filter:blur(18px) brightness(.55)}
#deck .wood::after{content:"";position:absolute;inset:0;background:radial-gradient(70% 70% at 40% 45%,#0000,#0009)}
.dk-stage{position:absolute;aspect-ratio:1;touch-action:none;filter:drop-shadow(0 24px 40px #000b)}
.dk-stage>*{position:absolute}
.dk-base{inset:0;width:100%;height:100%;user-select:none;-webkit-user-drag:none;border-radius:2px}
.dk-rec{left:${P(SP_X - REC_IMG / 2)};top:${P(SP_Y - REC_IMG / 2)};width:${P(REC_IMG)};height:${P(REC_IMG)};transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .4s}
.dk-rec>*{position:absolute;inset:0;width:100%;height:100%}
.dk-rec .shadow{inset:1.2%;width:auto;height:auto;border-radius:50%;box-shadow:0 6px 14px #000c,0 1px 3px #000}
.dk-rec .lab{inset:auto;left:${50 - LAB_R / REC_IMG * 100}%;top:${50 - LAB_R / REC_IMG * 100}%;width:${LAB_R * 2 / REC_IMG * 100}%;height:${LAB_R * 2 / REC_IMG * 100}%;border-radius:50%;background:#7a1f2b center/cover no-repeat;will-change:transform}
.dk-rec .lab::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,#0000 0 70%,#0000002e 86%,#00000080 100%),radial-gradient(circle at 50% 50%,#000 0 3.2%,#0000 3.6%);box-shadow:inset 0 0 0 1px #00000059}
.dk-rec canvas{pointer-events:none}
#dk-wear{will-change:transform}
.dk-rec .eje{inset:auto;left:${50 - 15 / REC_IMG * 100}%;top:${50 - 15 / REC_IMG * 100}%;width:${30 / REC_IMG * 100}%;height:${30 / REC_IMG * 100}%}
.dk-rec.away{transform:translate(-62%,4%) rotate(-30deg) scale(1.04);opacity:0}
.dk-arm{left:${P(ARM_BOX[0])};top:${P(ARM_BOX[1])};width:${P(ARM_BOX[2])};height:${P(ARM_BOX[3])};transform-origin:${(PIV[0] - ARM_BOX[0]) / ARM_BOX[2] * 100}% ${(PIV[1] - ARM_BOX[1]) / ARM_BOX[3] * 100}%;will-change:transform,filter;pointer-events:none}
.dk-led{left:${P(165 - 16)};top:${P(943 - 16)};width:${P(32)};height:${P(32)};border-radius:50%;background:radial-gradient(circle,#ffd2a0 0 18%,#ff6a1a 30%,#ff3d0055 55%,#0000 72%);opacity:.25;transition:opacity .3s;mix-blend-mode:screen}
.dk-led.on{opacity:1}
.dk-ui{position:absolute;display:grid;gap:14px;align-content:start}
.dk-top{position:absolute;left:0;right:0;top:0;z-index:5;display:flex;gap:8px;align-items:center;padding:max(12px,env(safe-area-inset-top)) 12px 10px;background:linear-gradient(#000a,#0000)}
.dk-b{min-height:44px;min-width:44px;padding:0 14px;border-radius:99px;border:1px solid #ffffff2b;background:#0007;color:#f4ede4;font:500 14px "DM Sans",sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.dk-b:focus-visible,.trk:focus-visible{outline:2px solid #ff3d7a;outline-offset:2px}.dk-b svg{width:20px;height:20px;flex:none}
#dk-dev{margin-left:auto;max-width:46vw}#dk-dev span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.now{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center}
.now .slv{width:72px;height:72px;border-radius:2px;background:#333 center/cover;box-shadow:0 8px 18px #000a,inset 0 0 0 1px #0004;transform:rotate(-3deg)}
.now b{display:block;font:400 clamp(20px,2.6vh,26px)/1.12 "Abril Fatface",serif;color:#f3dca3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.now span{display:block;color:#cbbfb2;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prog{height:4px;border-radius:2px;background:#ffffff26;overflow:hidden}.prog i{display:block;height:100%;width:0;background:#ff3d7a}
.tm{display:flex;justify-content:space-between;font-size:12.5px;color:#a99d91;margin-top:-8px}
.ctl{display:flex;justify-content:center;gap:16px;align-items:center}
.ctl .big{width:66px;height:66px;border-radius:50%;border:0;background:#ff3d7a;color:#fff;box-shadow:0 0 28px #ff3d7a66}.ctl .big svg{width:28px;height:28px}
.paper{background:linear-gradient(#efe6d2,#e2d5ba);color:#2a1d12;border-radius:3px;padding:16px 14px 10px;box-shadow:0 14px 30px #000b;overflow:auto;-webkit-overflow-scrolling:touch;min-height:0}
.paper h4{margin:0 4px 8px;font:400 13px/1.2 "DM Sans",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#7a6650}
.trk{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;min-height:44px;padding:0 6px;border:0;border-radius:6px;background:none;color:inherit;font:500 15px "DM Sans",sans-serif;text-align:left;cursor:pointer}
.trk span:nth-child(2){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.trk small{color:#7a6650;font-size:13px}.trk em{font-style:normal;color:#9a8670;font-size:13px}
.trk[aria-current=true]{background:#2a1d120f;color:#c2185b;font-weight:700}
.dk-hint{font-size:13px;color:#a99d91;text-align:center}
.dk-modal[hidden]{display:none}.dk-modal{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#000a;padding:16px}
.dk-modal>div{width:min(420px,100%);background:#17110d;border:1px solid #ffffff26;border-radius:16px;padding:18px;display:grid;gap:10px}
.dk-modal h4{margin:0;font:400 26px "Abril Fatface",serif;color:#f3dca3}.dk-modal p{margin:0;color:#b9b0a6;font-size:14.5px}
.dk-modal button.dv{min-height:52px;text-align:left;padding:0 14px;border-radius:10px;border:1px solid #ffffff1f;background:#ffffff0a;color:#f4ede4;font:500 16px "DM Sans",sans-serif;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px}
.dk-modal button.dv small{color:#8f857b;font-size:12.5px}.dk-modal button.dv[aria-current=true]{border-color:#1db954}
.dk-toast{position:absolute;left:50%;top:76px;z-index:21;transform:translateX(-50%);max-width:calc(100% - 32px);padding:10px 16px;border-radius:12px;background:#000d;border:1px solid #ffffff26;font-size:14.5px;opacity:0;transition:opacity .4s;pointer-events:none;text-align:center}
.dk-toast.on{opacity:1}
`;
const IC = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zM9.5 12 18 6v12z"/></svg>', next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z"/></svg>',
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="12" cy="14" r="3.2"/><circle cx="12" cy="7" r=".8" fill="currentColor"/></svg>'
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const $d = s => root.querySelector(s);

let hooks, root, stage, recEl, labEl, armEl, ledEl, gapCv, wearCv, on = false, raf = null;
const st = { rec: null, tracks: [], idx: 0, pos: 0, baseAt: 0, playing: false, demo: false, dev: null, bands: [], other: false };
const arm = { a: A_REST, target: A_REST, lift: 1, liftT: 1, drag: false, busy: false };
let spin = 0, omega = 0, lastPoll = 0, uiKey = '';

export function initDeck(h){
  hooks = h; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  root = document.createElement('section'); root.id = 'deck'; root.setAttribute('aria-label', 'Tocadiscos');
  root.innerHTML = `<div class="wood"></div>
    <div class="dk-stage" id="dk-st"><img class="dk-base" src="img/tocadiscos.jpg" alt="" draggable="false">
      <div class="dk-rec away" id="dk-rec"><div class="shadow"></div><img src="img/disco.webp" alt="" draggable="false"><canvas id="dk-gap" width="800" height="800"></canvas><canvas id="dk-wear" width="800" height="800"></canvas><div class="lab" id="dk-lab"></div><img src="img/brillo.webp" alt="" draggable="false"><img class="eje" src="img/eje.webp" alt="" draggable="false"></div>
      <img class="dk-arm" id="dk-arm" src="img/brazo.webp" alt="" draggable="false"><div class="dk-led" id="dk-led"></div></div>
    <div class="dk-top"><button class="dk-b" id="dk-back">← Batea</button><button class="dk-b" id="dk-store">Tienda</button><button class="dk-b" id="dk-dev" aria-label="Elegir dónde suena">${IC.spk}<span id="dk-devn">Elegir equipo</span></button></div>
    <div class="dk-ui" id="dk-ui">
      <div class="now"><div class="slv" id="dk-slv"></div><div><b id="dk-tt">—</b><span id="dk-ar"></span></div></div>
      <div class="prog"><i id="dk-pr"></i></div><div class="tm"><span id="dk-t0">0:00</span><span id="dk-t1">0:00</span></div>
      <div class="ctl"><button class="dk-b" id="dk-prev" aria-label="Tema anterior">${IC.prev}</button><button class="dk-b big" id="dk-play" aria-label="Tocar">${IC.play}</button><button class="dk-b" id="dk-next" aria-label="Tema siguiente">${IC.next}</button></div>
      <div class="paper" id="dk-paper"><h4 id="dk-alb"></h4><div id="dk-list"></div></div>
      <div class="dk-hint">Arrastra el brazo sobre el disco o toca un tema</div></div>
    <div class="dk-toast" id="dk-toast"></div><div class="dk-modal" id="dk-devs" hidden></div>`;
  document.body.appendChild(root);
  stage = $d('#dk-st'); recEl = $d('#dk-rec'); labEl = $d('#dk-lab'); armEl = $d('#dk-arm'); ledEl = $d('#dk-led'); { let lp; const now = $d('.now'); now.addEventListener('pointerdown', () => { lp = setTimeout(showLog, 900); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => now.addEventListener(ev, () => clearTimeout(lp))); }
  gapCv = $d('#dk-gap'); wearCv = $d('#dk-wear'); drawWear();
  $d('#dk-back').onclick = () => hooks.onBack(); $d('#dk-store').onclick = () => hooks.onStore();
  $d('#dk-play').onclick = () => { act(); toggle(); }; $d('#dk-prev').onclick = () => { act(); step(-1); }; $d('#dk-next').onclick = () => { act(); step(1); };
  $d('#dk-dev').onclick = () => pickDevice(true);
  addEventListener('keydown', e => { if(!on || !$d('#dk-devs').hidden) return; const k = e.key, a = document.activeElement;
    if(a && a.tagName === 'BUTTON' && (k === 'Enter' || k === ' ')) return;
    if(k === 'ArrowRight'){ e.preventDefault(); step(1); } else if(k === 'ArrowLeft'){ e.preventDefault(); step(-1); }
    else if(k === 'Enter' || k === ' ' || k === 'MediaPlayPause'){ e.preventDefault(); act(); toggle(); }
    else if(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(k)){ e.preventDefault(); hooks.onBack(); } });
  addEventListener('resize', () => on && layout());
  input();
  SDK.onState = s => { if(!s || !st.tracks.length) return; const u = s.track_window && s.track_window.current_track && s.track_window.current_track.uri, i = st.tracks.findIndex(t => t.uri === u);
    if(i >= 0){ st.idx = i; st.pos = s.position; st.baseAt = performance.now(); st.other = false; setPlaying(!s.paused); } };
}
const act = () => { SDK.activate(); hooks.audio && hooks.audio(); };

/* ---------- diseño en pantalla ---------- */
function layout(){
  const vw = innerWidth, vh = innerHeight, u = $d('#dk-ui'), wide = vw / vh >= 1.05;
  if(wide){ const S = Math.min(vh - 76, vw * .58), side = Math.min(400, vw - S - 60), L0 = Math.max(16, (vw - S - side - 32) / 2);
    Object.assign(stage.style, { width: S + 'px', left: L0 + 'px', top: (70 + (vh - 70 - S) / 2) + 'px' });
    Object.assign(u.style, { left: (L0 + S + 32) + 'px', width: side + 'px', right: 'auto', top: '78px', bottom: '16px', gridTemplateRows: 'auto auto auto auto minmax(0,1fr) auto' }); }
  else { const S = Math.min(vw, (vh - 64) * .52);
    Object.assign(stage.style, { width: S + 'px', left: (vw - S) / 2 + 'px', top: '64px' });
    Object.assign(u.style, { left: '16px', right: '16px', width: 'auto', top: (64 + S + 12) + 'px', bottom: '12px', gridTemplateRows: 'auto auto auto auto minmax(0,1fr) auto' }); }
}

/* ---------- surcos entre temas ---------- */
function bandsFor(tracks){ const tot = tracks.reduce((a, t) => a + t.ms, 0) || 1, gap = 3, use = (R_OUT - R_IN) - gap * (tracks.length - 1); let r = R_OUT;
  return tracks.map(t => { const w = use * t.ms / tot, b = { r0: r, r1: r - w }; r -= w + gap; return b; }); }
/* marcas que giran con el disco: polvo, rayitas y un brillo irregular del prensado, para que se note que gira */
function drawWear(){ const x = wearCv.getContext('2d'), S = 800, k = S / REC_IMG, c = S / 2, r0 = R_IN * k + 6, r1 = R_OUT * k - 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(c, c, r1, 0, 7); x.arc(c, c, r0, 0, 7, true); x.clip('evenodd');
  for(let i = 0; i < 26; i++){ const a = rnd() * 6.283, w = .25 + rnd() * .9, r = r0 + rnd() * (r1 - r0), lw = 3 + rnd() * 16, lit = rnd() < .55;
    x.strokeStyle = lit ? `rgba(255,255,255,${.022 + rnd() * .035})` : `rgba(0,0,0,${.06 + rnd() * .08})`; x.lineWidth = lw; x.lineCap = "round"; x.filter = "blur(1.5px)"; x.beginPath(); x.arc(c, c, r, a, a + w); x.stroke(); x.filter = "none"; }
  x.restore();
  for(let i = 0; i < 4; i++){ const r = r0 + rnd() * (r1 - r0), a = rnd() * 6.283, w = .3 + rnd() * .7; x.strokeStyle = `rgba(255,255,255,${.12 + rnd() * .1})`; x.lineWidth = .7; x.beginPath(); x.arc(c, c, r, a, a + w); x.stroke(); }
  for(let i = 0; i < 70; i++){ const r = r0 + rnd() * (r1 - r0), a = rnd() * 6.283, z = .5 + rnd() * 1.3; x.fillStyle = `rgba(255,255,255,${.25 + rnd() * .45})`; x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, z, 0, 7); x.fill(); }
}
function drawGaps(){ const x = gapCv.getContext('2d'), S = 800, k = S / REC_IMG; x.clearRect(0, 0, S, S);
  for(let i = 1; i < st.bands.length; i++){ const r = (st.bands[i - 1].r1 + st.bands[i].r0) / 2 * k;
    x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineWidth = 2.2; x.beginPath(); x.arc(S / 2, S / 2, r, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = .8; x.beginPath(); x.arc(S / 2, S / 2, r + 1.4, 0, 7); x.stroke(); } }
function locate(r){ for(let i = 0; i < st.bands.length; i++){ const b = st.bands[i]; if(r <= b.r0 + 2 && r >= b.r1 - 2) return { i, f: Math.min(.98, Math.max(0, (b.r0 - r) / (b.r0 - b.r1))) }; if(r > b.r0) return { i, f: 0 }; } return { i: st.bands.length - 1, f: .98 }; }
const radiusFor = (i, f) => { const b = st.bands[i]; return b ? b.r0 - (b.r0 - b.r1) * f : R_OUT; };

/* ---------- el brazo ---------- */
function input(){
  let down = null, moved = false;
  const at = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * B, (e.clientY - r.top) / r.height * B]; };
  stage.addEventListener('pointerdown', e => { if(arm.busy || !st.tracks.length) return; down = { x: e.clientX, y: e.clientY, p: at(e) }; moved = false; stage.setPointerCapture(e.pointerId); act(); });
  stage.addEventListener('pointermove', e => { if(!down) return; if(!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return;
    const p = at(e); if(!moved){ moved = true; arm.drag = true; arm.liftT = 1; }
    const a = Math.atan2(p[1] - PIV[1], p[0] - PIV[0]) - Math.atan2(V0[1], V0[0]); arm.target = Math.max(A_REST, Math.min(A_MAX, a)); });
  const end = () => { if(!down) return; const p = down.p; down = null;
    if(moved){ arm.drag = false; const r = radAt(arm.target); if(r <= R_OUT + 6 && r >= R_IN - 8) dropAtRadius(Math.min(r, R_OUT)); else toRest(); return; }
    const rr = Math.hypot(p[0] - SP_X, p[1] - SP_Y);
    if(rr <= R_OUT + 8 && rr >= R_IN - 10) cueTo(Math.min(rr, R_OUT));
    else if(p[0] > 110 && p[0] < 222 && p[1] > 955 && p[1] < 1040){ hooks.sfx('click'); toggle(); } };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', () => { down = null; arm.drag = false; });
}
async function cueTo(r){ if(!st.tracks.length || arm.busy) return; arm.busy = true; arm.liftT = 1; await wait(240); arm.target = angFor(r); await wait(650); arm.busy = false; dropAtRadius(r); }
/* poner la aguja al inicio exacto de un tema: parte en 0:00 (en discos largos medio pixel del surco son varios segundos) */
async function cueTrack(i){ if(!st.tracks.length || arm.busy) return; arm.busy = true; arm.liftT = 1; await wait(240); arm.target = angFor(radiusFor(i, 0) - .5); await wait(650); arm.busy = false;
  arm.liftT = 0; await wait(300); hooks.sfx('drop'); await wait(120); startTrack(i, 0); }
async function dropAtRadius(r){ const { i, f } = locate(r); arm.target = angFor(r); arm.liftT = 0; await wait(300); hooks.sfx('drop'); await wait(120); startTrack(i, Math.round(st.tracks[i].ms * f)); }
async function toRest(){ arm.liftT = 1; await wait(200); arm.target = A_REST; if(st.playing) await pausePlayback(); }
async function step(n){ if(!st.tracks.length) return; const i = Math.max(0, Math.min(st.tracks.length - 1, st.idx + n));
  if(!st.playing && arm.a < .02){ st.idx = i; drawList(); ui(true); return; } cueTrack(i); }
async function toggle(){ if(!st.tracks.length) return;
  if(st.playing) return pausePlayback();
  if(arm.a < .02 || st.other) return cueTrack(st.idx);
  if(arm.lift > .5 && !arm.busy) return dropAtRadius(radAt(arm.a));
  if(st.demo){ setPlaying(true); st.baseAt = performance.now(); return; }
  try{ await playOn(st.dev, {}); setPlaying(true); st.baseAt = performance.now(); }catch(e){ if(IS_IOS && (e.status >= 500 || e.status === 404)){ wakeSpotify(st.idx, st.pos); return; } handleErr(e); } }

/* ---------- reproducción ---------- */
function setPlaying(v){ st.playing = v; $d('#dk-play').innerHTML = v ? IC.pause : IC.play; $d('#dk-play').setAttribute('aria-label', v ? 'Pausar' : 'Tocar'); ledEl.classList.toggle('on', v);
  hooks.playing && hooks.playing(v, st.demo || (st.dev && st.dev === SDK.id)); if(v && !raf) loop(); }
async function startTrack(i, ms){
  st.idx = i; st.pos = ms; st.baseAt = performance.now(); st.other = false; st.ended = 0; drawList();
  if(st.demo){ setPlaying(true); return; }
  try{ const dev = await device(); if(dev === undefined){ arm.liftT = 1; return; }
    /* álbum: por posición (no falla con temas re-enlazados); playlist: por el ID original del tema */
    /* se manda la lista de temas del disco (como cuando se toca un tema suelto, que sí funciona) en vez del contexto del álbum */
    await playOn(dev, { uris: st.tracks.slice(0, 100).map(t => t.uri), offset: { position: Math.min(i, 99) }, position_ms: ms });
    st.startedAt = performance.now(); log('play: tema ' + (i + 1) + ' desde ' + Math.round(ms / 1000) + 's');
    setPlaying(true); st.baseAt = performance.now(); lastPoll = performance.now() + 1500; devLabel();
  }catch(e){ log('play falló: ' + (e.status || '') + ' ' + e.message); if(IS_IOS && (e.status >= 500 || e.status === 404)){ arm.liftT = 1; wakeSpotify(i, ms); return; } handleErr(e); }
}
async function pausePlayback(){ log('pausa: botón o brazo'); st.pos = cur(); setPlaying(false); if(!st.demo) await SP.pause(st.dev); }
const cur = () => st.playing ? st.pos + (performance.now() - st.baseAt) : st.pos;
function handleErr(e){ console.warn(e); setPlaying(false); arm.liftT = 1;
  if(e.status === 404){ toast('No encuentro un equipo con Spotify abierto. Elige dónde suena.'); pickDevice(true); }
  else if(e.status === 403) toast('Spotify exige una cuenta Premium para tocar música desde aquí.');
  else if(e.status === 401) toast('La sesión de Spotify venció. Vuelve a conectar desde la tienda.');
  else toast('Spotify no respondió: ' + e.message); }
/* ¿qué tema de este disco es el que está sonando en Spotify? (-1 si no es de este disco) */
function matchItem(s){ const it = s.item; if(!it) return -1; const alt = it.linked_from && it.linked_from.uri;
  const nm = x => (x || '').toLowerCase().trim(), ctxOk = !s.context || (st.rec && s.context.uri === st.rec.uri);
  let i = st.tracks.findIndex(t => t.uri === it.uri || t.ctx === it.uri || (alt && (t.uri === alt || t.ctx === alt)));
  if(i < 0 && ctxOk) i = st.tracks.findIndex(t => nm(t.name) === nm(it.name) && Math.abs((t.ms || 0) - (it.duration_ms || 0)) < 4000);
  return i; }
async function poll(){ if(st.demo || !SP.connected) return;
  try{ const s = await SP.state(); if(!s || !s.item){ if(st.playing && st.dev !== SDK.id) setPlaying(false); return; }
    /* Spotify a veces toca una versión "re-enlazada" del tema (otro ID): se compara también linked_from, y si suena este mismo disco, por nombre */
    const it = s.item, sameCtx = s.context && st.rec && s.context.uri === st.rec.uri; let i = matchItem(s);
    if(i < 0 && sameCtx && it.track_number && (!it.disc_number || it.disc_number === 1) && st.tracks[it.track_number - 1]) i = it.track_number - 1;
    if(!s.is_playing && st.playing && st.startedAt && performance.now() - st.startedAt < 12000){ st.startedAt = 0; toast('Spotify recibió el disco pero quedó en pausa en ' + ((s.device && s.device.name) || 'ese equipo') + (i < 0 ? ' (con «' + it.name + '»)' : '') + '.', 6000); if(i < 0) setPlaying(false); }
    log('sync: ' + (s.is_playing ? '▶ ' : '⏸ ') + it.name + ' ' + Math.round(s.progress_ms / 1000) + 's · ' + (i >= 0 ? 'tema ' + (i + 1) : 'no es del disco') + ' · ' + ((s.device && s.device.name) || '?'));
    if(i >= 0){ st.ended = 0; if(i !== st.idx){ st.idx = i; drawList(); } st.pos = s.progress_ms; st.baseAt = performance.now(); st.other = false; if(s.device && s.device.id) st.dev = s.device.id; if(s.is_playing !== st.playing) setPlaying(s.is_playing); }
    else if(s.is_playing){
      const last = st.idx === st.tracks.length - 1, nearEnd = st.playing && last && cur() > st.tracks[st.idx].ms - 6000;
      if(nearEnd || (st.ended && performance.now() - st.ended < 30000)){ log('pausa: Spotify siguió con «' + it.name + '»'); if(st.playing) endOfRecord(); st.ended = 0; SP.pause(s.device && s.device.id).catch(() => {}); toast('Fin del disco'); return; }
      if(st.playing) toast('Spotify está tocando «' + it.name + '», que no es de este disco', 5000); st.other = true; if(st.playing) setPlaying(false); }
  }catch(e){} }
/* tocar en un equipo: si está dormido se "despierta" transfiriéndole la reproducción y se reintenta ante errores 5xx */
async function playOn(dev, body){
  let list = []; try{ list = await SP.devices(); }catch(e){}
  const d = list.find(x => x.id === dev);
  if(d && !d.is_active && dev !== SDK.id){ try{ await SP.transfer(dev, false); }catch(e){} await wait(700); }
  for(let k = 0; ; k++){
    try{ return await SP.play(body, dev); }
    catch(e){ if(!(e.status >= 500 || e.status === 404) || k >= 2) throw e; if(k === 0){ try{ await SP.transfer(dev, false); }catch(_){} } await wait(900 + k * 600); }
  }
}
/* iPhone/iPad: la música va por la app de Spotify. Si el teléfono no aparece como equipo, se abre Spotify
   y, al volver, el tema elegido parte solo en este teléfono. */
let pending = null;
const phoneOf = list => list.find(d => d.type === 'Smartphone' || d.type === 'Tablet');
function wakeSpotify(i, ms){ log('abriendo Spotify (tema ' + (i + 1) + ')'); pending = { i, ms, t: Date.now() }; toast('Abriendo Spotify… vuelve a La Tocata y el tema parte solo'); setTimeout(() => { location.href = 'spotify:'; }, 400); }
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && !pending && !st.demo) lastPoll = 0; });
document.addEventListener('visibilitychange', async () => {
  if(document.visibilityState !== 'visible' || !pending || Date.now() - pending.t > 10 * 60000) return;
  const p = pending; log('vuelta desde Spotify'); toast('Conectando con Spotify…');
  /* si Spotify ya está tocando este disco (a veces la orden llega aunque responda con error), se sigue desde ahí */
  try{ const s = await SP.state(); if(s && s.is_playing && matchItem(s) >= 0){ pending = null; if(s.device && s.device.id){ st.dev = s.device.id; LS.set('dev', s.device.id); devLabel(); } lastPoll = 0; await poll(); toast('Suena en este equipo'); return; } }catch(e){}
  for(let k = 0; k < 8; k++){ let list = []; try{ list = await SP.devices(); }catch(e){}
    const d = phoneOf(list); if(d){ pending = null; st.dev = d.id; LS.set('dev', d.id); devLabel(); startTrack(p.i, p.ms); return; }
    await wait(1000); }
  pending = null; toast('No encontré Spotify en este equipo. Ábrelo y vuelve a poner la aguja.');
});
async function device(){
  const saved = LS.get('dev', null);
  if(IS_IOS){ let list = []; try{ list = await SP.devices(); }catch(e){}
    if(saved && list.some(d => d.id === saved)) return (st.dev = saved);
    const d = phoneOf(list); if(d){ LS.set('dev', d.id); return (st.dev = d.id); }
    if(saved === 'phone' || saved === 'sdk' || !saved || !list.length){ wakeSpotify(st.idx, st.pos); return undefined; }
    return pickDevice(false, list); }
  /* el reproductor propio (este equipo) es la opción por defecto: si aún carga, esperarlo un poco */
  if(!SDK.ready && (!saved || saved === 'sdk')){ toast('Preparando el reproductor…'); await Promise.race([SDK.load(), wait(7000)]); }
  if((saved === 'sdk' || !saved) && SDK.ready){ if(!saved){ LS.set('dev', 'sdk'); toast('Suena en este equipo'); } return (st.dev = SDK.id); }
  let list = []; try{ list = await SP.devices(); }catch(e){}
  if(saved && list.some(d => d.id === saved)) return (st.dev = saved);
  if(SDK.ready) return (st.dev = SDK.id);
  const a = list.find(d => d.is_active); if(a) return (st.dev = a.id);
  if(list.length === 1) return (st.dev = list[0].id);
  return pickDevice(false, list);
}
function pickDevice(manual, list){
  return new Promise(res => {
    const m = $d('#dk-devs'); if(st.demo){ toast('En el modo demo suena una música de muestra en este equipo.'); return res(null); }
    const mobile = IS_IOS || /Android/i.test(navigator.userAgent);
    /* al volver desde la app de Spotify, refrescar la lista */
    const back = () => { if(document.visibilityState === 'visible' && !m.hidden){ list = null; setTimeout(draw, 700); } };
    document.addEventListener('visibilitychange', back);
    const draw = async () => { if(!list) try{ list = await SP.devices(); }catch(e){ list = []; }
      const items = []; if(SDK.ready) items.push({ id: SDK.id, name: 'Este equipo', type: 'Navegador', sdk: true });
      if(IS_IOS && !phoneOf(list)) items.push({ id: 'phone', name: 'Este equipo', type: 'Abre Spotify', phone: true });
      for(const d of list) if(d.id !== SDK.id) items.push({ id: d.id, name: d.name, type: d.type + (d.is_active ? ' · activo' : '') });
      m.innerHTML = `<div role="dialog" aria-label="Dónde suena"><h4>¿Dónde suena?</h4>${items.length ? items.map(d => `<button class="dv" data-id="${esc(d.id)}" data-sdk="${d.sdk ? 1 : ''}" aria-current="${d.id === st.dev}"><span>${esc(d.name)}</span><small>${esc(d.type)}</small></button>`).join('') : '<p>No veo equipos. Abre Spotify en el equipo donde quieres escuchar y toca Actualizar.</p>'}
        ${mobile ? '<p>¿No aparece este equipo? Abre Spotify con el botón de abajo, espera que cargue y vuelve: la lista se actualiza sola.</p>' : '<p>Si no ves el equipo que quieres, abre Spotify en él y toca Actualizar.</p>'}
        <div style="display:flex;gap:10px;flex-wrap:wrap">${mobile ? '<a class="dk-b" id="dv-o" href="spotify:" style="text-decoration:none;background:#1db954;border-color:#1db954;color:#06140b;font-weight:700">Abrir Spotify</a>' : ''}<button class="dk-b" id="dv-r">Actualizar</button><button class="dk-b" id="dv-x">Cerrar</button></div></div>`;
      m.hidden = false;
      m.querySelectorAll('.dv').forEach(b => b.onclick = async () => { const id = b.dataset.id;
        if(id === 'phone'){ m.hidden = true; document.removeEventListener('visibilitychange', back); LS.set('dev', 'phone'); if(st.tracks.length) wakeSpotify(st.idx, st.playing ? cur() : st.pos); else location.href = 'spotify:'; return res(undefined); } LS.set('dev', b.dataset.sdk ? 'sdk' : id); st.dev = id; m.hidden = true; document.removeEventListener('visibilitychange', back); SDK.activate(); devLabel(); if(st.playing){ try{ await SP.transfer(id, true); }catch(e){} } res(id); });
      m.querySelector('#dv-r').onclick = () => { list = null; draw(); }; m.querySelector('#dv-x').onclick = () => { m.hidden = true; document.removeEventListener('visibilitychange', back); res(undefined); };
      (m.querySelector('.dv') || m.querySelector('#dv-r')).focus({ preventScroll: true }); };
    draw();
  });
}
async function devLabel(){ const n = $d('#dk-devn'); if(st.demo){ n.textContent = 'Demo'; return; } if(st.dev && st.dev === SDK.id){ n.textContent = 'Este equipo'; return; }
  try{ const l = await SP.devices(), d = l.find(x => x.id === st.dev) || l.find(x => x.is_active); n.textContent = d ? d.name : 'Elegir equipo'; }catch(e){ n.textContent = 'Elegir equipo'; } }
/* registro para diagnosticar: mantener apretado el nombre del disco 1 segundo para verlo */
const LOG = []; function log(t){ const d = new Date(); LOG.push(d.toTimeString().slice(0, 8) + ' ' + t); if(LOG.length > 40) LOG.shift(); }
function showLog(){ let m = document.getElementById('dk-log'); if(m){ m.remove(); return; } m = document.createElement('pre'); m.id = 'dk-log'; m.textContent = 'La Tocata v' + (window.LT_VERSION || '') + '\n' + LOG.join('\n'); m.onclick = () => m.remove();
  m.style.cssText = 'position:fixed;inset:10% 4%;z-index:99;overflow:auto;margin:0;padding:12px;background:#000e;color:#cfc;font:11px/1.45 ui-monospace,monospace;border-radius:10px;white-space:pre-wrap'; document.body.appendChild(m); }
let tT; function toast(t, ms){ const e = $d("#dk-toast"); e.textContent = t; e.classList.add("on"); clearTimeout(tT); tT = setTimeout(() => e.classList.remove("on"), ms || 4200); }

/* ---------- lista de temas (reverso de la funda) ---------- */
function drawList(){ $d('#dk-list').innerHTML = st.tracks.map((t, i) => `<button class="trk" data-i="${i}" aria-current="${i === st.idx}"><small>${String(t.n).padStart(2, '0')}</small><span>${esc(t.name)}</span><em>${fmt(t.ms)}</em></button>`).join('');
  $d('#dk-list').querySelectorAll('.trk').forEach(b => b.onclick = () => { act(); cueTrack(+b.dataset.i); }); }
function ui(force){ const t = st.tracks[st.idx]; if(!t) return; const p = Math.min(cur(), t.ms), key = st.idx + ':' + Math.floor(p / 1000) + st.other;
  if(!force && key === uiKey) return; uiKey = key;
  $d('#dk-tt').textContent = st.other ? 'Sonando otra cosa en Spotify' : t.name; $d('#dk-ar').textContent = (t.artist || st.rec.artist) + ' · ' + st.rec.name;
  $d('#dk-t0').textContent = fmt(p); $d('#dk-t1').textContent = fmt(t.ms); $d('#dk-pr').style.width = (p / t.ms * 100) + '%'; }

/* ---------- abrir un disco ---------- */
export function deckHasRecord(){ return !!st.rec; }
export function showDeck(){ on = true; root.classList.add('on'); layout(); if(!raf) loop(); $d('#dk-play').focus({ preventScroll: true }); }
export async function openDeck(rec, { demo, tracks: demoTracks }){
  showDeck();
  const same = st.rec && st.rec.id === rec.id && st.demo === !!demo; if(same) return;
  if(st.playing && !st.demo){ log('pausa: otro disco'); SP.pause(st.dev); } setPlaying(false);
  Object.assign(st, { rec, demo: !!demo, tracks: [], idx: 0, pos: 0, other: false, bands: [] }); arm.target = A_REST; arm.liftT = 1;
  const u = `url('${String(rec.img).replace(/'/g, '%27')}')`;
  recEl.classList.add('away'); $d('#dk-slv').style.backgroundImage = u; labEl.style.backgroundImage = u;
  $d('#dk-alb').textContent = rec.name; $d('#dk-tt').textContent = 'Sacando el disco…'; $d('#dk-ar').textContent = rec.artist; $d('#dk-list').innerHTML = '';
  let tracks = demoTracks; try{ if(!demo) tracks = await SP.tracks(rec); }catch(e){ toast('No pude leer los temas: ' + e.message); tracks = []; }
  st.tracks = tracks || []; st.bands = bandsFor(st.tracks.length ? st.tracks : [{ ms: 1 }]); drawGaps(); drawList();
  await wait(120); recEl.classList.remove('away'); hooks.sfx('pull');
  ui(true); $d('#dk-tt').textContent = st.tracks.length ? 'Pon la aguja en un tema' : 'Este disco no trae temas';
  if(!demo){ SDK.load().then(devLabel); devLabel(); poll(); } else devLabel();
}
export function closeDeck(){ on = false; root.classList.remove('on'); }

/* ---------- animación ---------- */
let last = performance.now();
function loop(){
  raf = requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  tick();
  if(!on){ if(!st.playing){ cancelAnimationFrame(raf); raf = null; } return; }
  omega += ((st.playing ? 200 : 0) - omega) * Math.min(1, dt * (st.playing ? 3 : 1.4)); spin = (spin + omega * dt) % 360;
  labEl.style.transform = wearCv.style.transform = `rotate(${spin}deg)`;
  if(st.playing && !arm.drag && !arm.busy && st.tracks.length) arm.target = angFor(radiusFor(st.idx, Math.min(.99, cur() / st.tracks[st.idx].ms)));
  arm.a += (arm.target - arm.a) * Math.min(1, dt * (arm.drag ? 14 : 4)); arm.lift += (arm.liftT - arm.lift) * Math.min(1, dt * 7);
  const k = stage.clientWidth / B, sh = 4 + arm.lift * 10;
  armEl.style.transform = `rotate(${arm.a}rad) scale(${1 + arm.lift * .012})`;
  armEl.style.filter = `drop-shadow(${sh * k * 1.4}px ${sh * k * 1.8}px ${(3 + arm.lift * 7) * k * 1.6}px rgba(0,0,0,${.55 - arm.lift * .15}))`;
  ui();
  if(now - lastPoll > 4000){ lastPoll = now; poll(); }
}
function tick(){ if(!st.playing || !st.tracks.length) return; const t = st.tracks[st.idx];
  if(cur() >= t.ms){ if(st.idx < st.tracks.length - 1){ st.idx++; st.pos = 0; st.baseAt = performance.now(); drawList(); } else endOfRecord(); } }
/* fin del disco: como un vinilo, se detiene (Spotify si no seguiría con su reproducción automática) */
/* solo lo visual: a Spotify se le pide pausa recién cuando la sincronización confirma que saltó a otra canción */
function endOfRecord(){ log('fin del disco (reloj)'); setPlaying(false); st.pos = 0; st.ended = performance.now(); arm.liftT = 1; setTimeout(() => { arm.target = A_REST; }, 400); lastPoll = performance.now() - 2500; }
