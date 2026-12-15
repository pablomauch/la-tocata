/* La Tocata · la calle, la entrada caminando y el interior de la disquería (fotos + capas animadas) */
import { SP, SDK } from './spotify.js?v=0.8.8';
import { initAudio, rain as rainVol, sfx, SND, crackle, demoMusic } from './audio.js?v=0.8.8';
import { demoAlbums, demoTracks } from './demo.js?v=0.8.8';
import { initCrate, showCrate, hideCrate } from './crate.js?v=0.8.8';
import { initDeck, openDeck, showDeck, closeDeck, deckHasRecord } from './deck.js?v=0.8.8';

export const VERSION = '0.8.8';
window.LT_VERSION = VERSION;
const $ = s => document.querySelector(s);
const ua = navigator.userAgent;
const isTV = /TV|SMART-TV|SmartTV|CrKey|AFT|BRAVIA|Tizen|Web0S|webOS|HbbTV|NetCast/i.test(ua);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const escH = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- coordenadas dentro de cada foto ---------- */
const STREET = {
  h: { src: 'img/fachada-h.jpg', w: 1535, h: 1024, focus: [767, 470], board: [300, 128, 1020, 128], door: [655, 364, 265, 471], glass: [43, 36, 183, 300], leaf: 'img/puerta-h.webp', lamps: [[175, 140, 260], [205, 335, 120]], ground: 840, refl: [810, 900, 520, 150] },
  v: { src: 'img/fachada-v.jpg', w: 940, h: 1672, focus: [470, 980], board: [180, 664, 625, 96], door: [409, 831, 155, 290], glass: [27, 17, 105, 188], leaf: 'img/puerta-v.webp', lamps: [[105, 650, 200], [55, 800, 90]], ground: 1125, refl: [492, 1190, 380, 260] }
};
const INSIDE = {
  h: { src: 'img/interior-h.jpg', w: 1536, h: 1024, focus: [768, 560], hot: [{ id: 'crateL', x: 345, y: 600, label: 'Batea' }, { id: 'deck', x: 860, y: 450, label: 'Tocadiscos' }, { id: 'crateR', x: 1180, y: 610, label: 'Batea' }] },
  v: { src: 'img/interior-v.jpg', w: 941, h: 1672, focus: [470, 930], hot: [{ id: 'crateL', x: 190, y: 830, label: 'Batea' }, { id: 'deck', x: 520, y: 700, label: 'Tocadiscos' }, { id: 'crateR', x: 735, y: 815, label: 'Batea' }] }
};
const INZ = 1.12;   // encuadre de reposo dentro de la tienda

/* ---------- escena de foto con cámara ---------- */
class Scene {
  constructor(el, variants, onBuild){ this.el = el; this.variants = variants; this.onBuild = onBuild; this.cam = { z: 1, fx: null, fy: null, blur: 0, bright: 1 }; this.v = null; this.extra = null; }
  pick(){ return innerWidth / innerHeight >= 1.05 ? this.variants.h : this.variants.v; }
  build(force){ const v = this.pick(); if(v === this.v && !force) return false; this.v = v;
    this.el.innerHTML = `<div class="world" style="width:${v.w}px;height:${v.h}px"><img src="${v.src}" width="${v.w}" height="${v.h}" alt="" draggable="false"></div>`;
    this.world = this.el.firstChild; this.extra = null; this.onBuild && this.onBuild(this, v); return true; }
  s0(){ return Math.max(innerWidth / this.v.w, innerHeight / this.v.h); }
  apply(){ const vw = innerWidth, vh = innerHeight, v = this.v, c = this.cam;
    const s = this.s0() * c.z, fx = c.fx ?? v.focus[0], fy = c.fy ?? v.focus[1];
    let tx = (c.cx ?? vw / 2) - fx * s, ty = (c.cy ?? vh / 2) - fy * s; if(v.w * s >= vw) tx = Math.min(0, Math.max(vw - v.w * s, tx)); if(v.h * s >= vh) ty = Math.min(0, Math.max(vh - v.h * s, ty));
    this.s = s; this.tx = tx; this.ty = ty; const T = `translate3d(${tx}px,${ty}px,0) scale(${s})`;
    this.world.style.transform = T; if(this.extra) this.extra.style.transform = T;
    const f = c.blur > .05 || c.bright !== 1 ? `blur(${c.blur}px) brightness(${c.bright})` : ''; this.world.style.filter = f; if(this.extra) this.extra.style.filter = f; }
  scr(x, y){ return [this.tx + x * this.s, this.ty + y * this.s]; }
  /* zoom en que la puerta ocupa una fracción de la altura de la pantalla */
  zFor(w, h, frac){ return Math.min(frac * innerHeight / h, .56 * innerWidth / w) / this.s0(); }
  zCover(w, h){ return Math.max(innerWidth / w, innerHeight / h) * 1.08 / this.s0(); }
}

/* ---------- tweens ---------- */
const tweens = [];
const ease = { io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, lin: t => t, sm: t => t * t * (3 - 2 * t) };
const tween = (dur, fn, e = ease.io) => new Promise(res => { if(reduced) dur = Math.min(dur, 250); tweens.push({ t0: performance.now(), dur, fn, e, res }); });
const wait = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 100) : ms));
const lerp = (a, b, k) => a + (b - a) * k;
/* acercarse caminando: la escala aparente crece como 1/distancia */
const approach = (z0, z1, k) => 1 / lerp(1 / z0, 1 / z1, k);

/* ---------- caminar: balanceo de cabeza y pasos ---------- */
const bob = { x: 0, y: 0, r: 0, k: 0 };
let inLight = .82;
async function walk(ms, steps, surface, fn, e = ease.sm){
  let last = 0;
  await tween(ms, k => { fn(e(k)); const ph = k * steps, si = Math.floor(ph + .5);
    if(si > last && si <= steps){ last = si; sfx(surface); }
    const env = Math.min(1, k / .12) * Math.min(1, (1 - k) / .1), A = innerHeight * .011 * env;
    bob.y = Math.abs(Math.sin(Math.PI * ph)) * A; bob.x = Math.sin(Math.PI * ph) * A * .55; bob.r = Math.sin(Math.PI * ph) * .32 * env; bob.k = env; }, ease.lin);
  bob.x = bob.y = bob.r = bob.k = 0;
}
function applyBob(el){ el.style.transform = bob.k ? `translate3d(${bob.x}px,${bob.y}px,0) rotate(${bob.r}deg) scale(1.035)` : ''; }

/* ---------- la calle ---------- */
let street, inside, state = 'intro', neonOn = 0, neonCanvas = null, neonEls = [], lampEls = [], ripples = [], rippleCv = null, leaf = null, doorLight = null;
function drawNeon(cv, w, h){
  const x = cv.getContext('2d'), k = 2; cv.width = w * k; cv.height = h * k; x.scale(k, k);
  x.lineJoin = 'round'; x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const fs = Math.min(h * .78, w / 4.3); x.font = `${fs}px Yellowtail, cursive`;
  x.strokeStyle = '#ff2f72'; x.lineWidth = fs * .075; x.strokeText('La Tocata', w / 2, h * .53, w * .92);
  x.strokeStyle = '#ffe3ec'; x.lineWidth = fs * .026; x.strokeText('La Tocata', w / 2, h * .53, w * .92);
}
function buildStreet(sc, v){
  const W = sc.world, [bx, by, bw, bh] = v.board, [dx, dy, dw, dh] = v.door;
  const nh = Math.max(bh * 1.05, bw * .19), ny = by + bh / 2 - nh / 2;
  W.insertAdjacentHTML('beforeend', `
    <div class="spill" style="left:${bx - bw * .25}px;top:${by - bh * 2.2}px;width:${bw * 1.5}px;height:${bh * 5.4}px"></div>
    <canvas class="neon" style="left:${bx}px;top:${ny}px;width:${bw}px;height:${nh}px"></canvas>
    <div class="refl" style="left:${v.refl[0] - v.refl[2] / 2}px;top:${v.refl[1]}px;width:${v.refl[2]}px;height:${v.refl[3]}px"></div>
    ${v.lamps.map(([x, y, r]) => `<div class="lamp" style="left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px"></div>`).join('')}
    <canvas class="ripples" style="left:0;top:${v.ground}px;width:${v.w}px;height:${v.h - v.ground}px"></canvas>`);
  /* capa de la puerta: fuera del recorte para poder girar hacia adentro */
  sc.el.insertAdjacentHTML('beforeend', `<div class="world dl" style="width:${v.w}px;height:${v.h}px">
    <div class="doorlight" style="left:${dx - dw * .9}px;top:${dy + dh * .97}px;width:${dw * 2.8}px;height:${dh * .9}px"></div>
    <div class="leaf" style="left:${dx}px;top:${dy}px;width:${dw}px;height:${dh}px;--p:${dw * 4.5}px"><img src="${v.leaf}" alt="" draggable="false"><b class="glass" style="left:${v.glass[0]}px;top:${v.glass[1]}px;width:${v.glass[2]}px;height:${v.glass[3]}px"></b><i></i></div></div>`);
  /* el vano de la puerta queda abierto: detrás se ve la tienda de verdad */
  W.style.clipPath = `path(evenodd,"M0 0H${v.w}V${v.h}H0Z M${dx + 3} ${dy + 3}H${dx + dw - 3}V${dy + dh - 2}H${dx + 3}Z")`;
  sc.extra = sc.el.querySelector('.dl'); leaf = sc.extra.querySelector('.leaf'); doorLight = sc.extra.querySelector('.doorlight');
  neonCanvas = W.querySelector('.neon'); drawNeon(neonCanvas, bw, nh);
  neonEls = [neonCanvas, W.querySelector('.spill'), W.querySelector('.refl')]; lampEls = [...W.querySelectorAll('.lamp')];
  rippleCv = W.querySelector('.ripples'); rippleCv.width = Math.round(v.w / 2); rippleCv.height = Math.round((v.h - v.ground) / 2); ripples = [];
  setDoor(0);
}
/* abrir la puerta: hueco en la foto + hoja girando hacia adentro sobre la bisagra derecha */
function setDoor(k){
  if(!leaf) return;
  leaf.style.transform = `perspective(var(--p)) rotateY(${-k * 98}deg)`; leaf.style.setProperty('--s', Math.min(.8, k * 1.1));
  doorLight.style.opacity = k;
}
function setNeon(v){ neonEls.forEach((e, i) => { e.style.opacity = i === 0 ? .12 + v * .88 : v; }); }

/* lluvia en pantalla */
const rainCv = document.createElement('canvas'), drops = [];
function sizeRain(){ rainCv.width = Math.round(innerWidth * Math.min(devicePixelRatio, 1.5)); rainCv.height = Math.round(innerHeight * Math.min(devicePixelRatio, 1.5)); drops.length = 0;
  const n = isTV ? 110 : Math.round(Math.min(260, innerWidth * innerHeight / 5200)); for(let i = 0; i < n; i++) drops.push(newDrop(true)); }
function newDrop(any){ const H = rainCv.height, W = rainCv.width, z = Math.random(); return { x: Math.random() * W * 1.2 - W * .1, y: any ? Math.random() * H : -40, l: 10 + z * 26, v: (700 + z * 900) * (H / 900), a: .08 + z * .22, w: .6 + z * 1.1 }; }
let rainAmt = 1;
function drawRain(dt){
  const x = rainCv.getContext('2d'); x.clearRect(0, 0, rainCv.width, rainCv.height); if(rainAmt <= 0) return;
  x.lineCap = 'round';
  for(const d of drops){ d.y += d.v * dt; d.x -= d.v * dt * .08; if(d.y > rainCv.height + 40) Object.assign(d, newDrop(false));
    x.strokeStyle = `rgba(210,225,255,${d.a * rainAmt})`; x.lineWidth = d.w; x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x + d.l * .08, d.y - d.l); x.stroke(); }
}
function drawRipples(dt){
  if(!rippleCv) return; const x = rippleCv.getContext('2d'), W = rippleCv.width, H = rippleCv.height;
  x.clearRect(0, 0, W, H); if(Math.random() < dt * 40) ripples.push({ x: Math.random() * W, y: Math.random() * H, t: 0 });
  for(let i = ripples.length - 1; i >= 0; i--){ const r = ripples[i]; r.t += dt; const k = r.t / .9; if(k >= 1){ ripples.splice(i, 1); continue; }
    const sc = .5 + r.y / H * 1.4, rx = (2 + k * 13) * sc; x.strokeStyle = `rgba(255,225,190,${(1 - k) * .32})`; x.lineWidth = .8; x.beginPath(); x.ellipse(r.x, r.y, rx, rx * .28, 0, 0, 7); x.stroke(); }
}

/* ---------- interior ---------- */
const hotLayer = document.createElement('div'); hotLayer.id = 'hot';
function buildInside(sc, v){
  hotLayer.innerHTML = v.hot.map(h => `<button class="hs" data-id="${h.id}" aria-label="${h.label}"><i></i><span>${h.label}</span></button>`).join('');
  hotLayer.querySelectorAll('.hs').forEach(b => b.onclick = () => hotspot(b.dataset.id));
}
function placeHot(){ if(!inside.v) return; inside.v.hot.forEach((h, i) => { const b = hotLayer.children[i]; if(!b) return; const [x, y] = inside.scr(h.x, h.y); b.style.transform = `translate(${x}px,${y}px)`; }); }

/* ---------- panel dentro de la tienda ---------- */
let DEMO = false;
function panel(msg, askCid){
  const p = $('#panel'); let h = '';
  if(msg) h += `<p class="err">${escH(msg)}</p>`;
  if(SP.connected && !askCid){ h += `<p>Conectado a Spotify${SP.me ? ' como <b>' + escH(SP.me) + '</b>' : ''}. Toca una batea para hojear tus discos.</p>
    <div class="row"><button class="btn pri" id="p-crate">Hojear la batea</button><button class="btn" id="p-cid">Configurar Spotify</button><button class="btn" id="p-out">Salir a la calle</button></div>`; }
  else if(SP.ownCid && !askCid){ h += `<p>Conecta tu Spotify Premium para encontrar tus discos en las bateas.</p>
    <div class="row"><button class="btn pri" id="p-go">Conectar Spotify</button><button class="btn" id="p-demo">Probar sin Spotify</button><button class="btn" id="p-cid">Configurar Spotify</button><button class="btn" id="p-out">Salir</button></div>
    <p class="dbg">App de Spotify …${escH(SP.cid.slice(-6))} · Redirect URI: ${escH(SP.redirect())}</p>`; }
  else { h += `<h3 class="sub">Configurar Spotify</h3><p>Pega el Client ID de tu app de Spotify (developer.spotify.com). En esa app debe estar agregada esta Redirect URI:</p><code>${escH(SP.redirect())}</code>
    <input id="p-cidv" placeholder="Client ID" autocomplete="off" spellcheck="false" value="${escH(SP.ownCid)}">
    <div class="row"><button class="btn pri" id="p-go">Conectar Spotify</button><button class="btn" id="p-demo">Probar sin Spotify</button><button class="btn" id="p-out">Salir</button></div>`; }
  p.innerHTML = `<h2>La Tocata</h2>${h}`; p.classList.add('on');
  const on = (id, f) => { const e = p.querySelector(id); if(e) e.onclick = f; };
  on('#p-crate', () => openCrate(false, 'crateL')); on('#p-demo', () => openCrate(true, 'crateL')); on('#p-out', leave); on('#p-cid', () => panel('', true));
  on('#p-go', async () => { const v = p.querySelector('#p-cidv'); if(v) SP.setCid(v.value); if(!SP.ownCid) return panel('Pega el Client ID de tu app de Spotify.', true); try{ await SP.login(); }catch(e){ panel(e.message, true); } });
  const f = p.querySelector('.btn.pri'); f && f.focus({ preventScroll: true });
}
function hotspot(id){
  initAudio();
  if(id === 'deck'){ if(deckHasRecord()) walkToDeck(); else openCrate(DEMO || !SP.connected, 'crateL', 'Primero elige un disco de la batea'); return; }
  openCrate(DEMO || !SP.connected, id);
}

/* ---------- transiciones caminando ---------- */
function unmuteOnGesture(){ initAudio(); if(SND.muted){ SND.muted = false; $('#snd').classList.remove('off'); $('#snd').setAttribute('aria-label', 'Silenciar'); } }
/* ---------- clips de video entre escenas (generados con Kling) ---------- */
const CLIPS = { entrada: 'entrada', batea: 'batea', tocadiscos: 'tocadiscos' }, vids = {};
const orient = () => innerWidth / innerHeight >= 1.05 ? 'h' : 'v';
function initClips(){ for(const n in CLIPS){ const v = document.createElement('video'); v.className = 'clip'; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = n === 'entrada' ? 'auto' : 'none'; v.setAttribute('aria-hidden', 'true'); v.dataset.n = n; document.body.appendChild(v); vids[n] = v; } setClipSrc(); }
function setClipSrc(){ const o = orient(); for(const n in vids){ const src = `img/clip-${n}-${o}${isTV && o === 'h' ? '-tv' : ''}.mp4`; if(!vids[n].src.endsWith(src)){ vids[n].src = src; if(vids[n].preload === 'auto') vids[n].load(); } } }
function preloadClip(n){ const v = vids[n]; if(v && v.preload !== 'auto'){ v.preload = 'auto'; v.load(); } }
/* reproduce un clip sobre la escena actual; antes de desvanecerlo, `under` deja lista la escena siguiente */
async function playClip(n, under){
  const v = vids[n]; if(!v || v.error) return false;
  v.currentTime = 0; v.muted = SND.muted; v.volume = 1;
  /* esperar a que haya suficiente video cargado para no partir a tirones (máx. 4 s) */
  if(v.readyState < 4){ if(v.preload !== 'auto'){ v.preload = 'auto'; v.load(); } await new Promise(r => { const t = setTimeout(r, 4000); v.addEventListener('canplaythrough', () => { clearTimeout(t); r(); }, { once: true }); }); }
  try{ await v.play(); }catch(e){ return false; }
  await tween(380, k => { v.style.opacity = k; }, ease.out); clipFull = true;
  await new Promise(r => { const t = setTimeout(r, (v.duration || 8) * 1000 + 1500); v.onended = () => { clearTimeout(t); r(); }; });
  under && under(); clipFull = false;
  await tween(550, k => { v.style.opacity = 1 - k; }, ease.io); v.pause(); return true;
}
async function enter(){
  if(state !== 'street') return; state = 'busy'; unmuteOnGesture(); $('#hint').classList.remove('on'); rainVol(.12, false);
  const ok = await playClip('entrada', () => { showScene('inside'); Object.assign(inside.cam, { z: INZ, fx: null, fy: null, cx: null, cy: null, blur: 0, bright: 1 }); inLight = .82; rainVol(.08, true); });
  if(!ok){ state = 'street'; return enterWalk(); }
  state = 'inside'; hotLayer.classList.add('on'); panel(); preloadClip('batea');
}
async function enterWalk(){
  if(state !== 'street') return; state = 'busy'; unmuteOnGesture(); rainVol(.45, false); $('#hint').classList.remove('on');
  const v = street.v, c = street.cam, [dx, dy, dw, dh] = v.door, door = [dx + dw / 2, dy + dh * .52];
  /* la tienda queda debajo, visible por el hueco de la puerta */
  const ic = inside.cam; ic.blur = 0;
  const z0 = c.z, fx0 = c.fx ?? v.focus[0], fy0 = c.fy ?? v.focus[1], zDoor = Math.max(z0 * 1.4, street.zFor(dw, dh, .74));
  /* 1. caminar por la vereda hasta la puerta */
  await walk(2600, 5, 'stepOut', k => { c.z = approach(z0, zDoor, k); c.fx = lerp(fx0, door[0], k); c.fy = lerp(fy0, door[1], k); });
  /* 2. tomar la manilla y abrir */
  sfx('handle'); await wait(260); sfx('bell'); sfx('creak');
  await tween(1700, k => { setDoor(k); inLight = lerp(.82, .95, k); c.z = zDoor * (1 + k * .04); }, ease.io);
  rainVol(.25, true);
  /* 3. cruzar el umbral: el marco pasa a los lados y adentro se abre la vista */
  const zIn = street.zCover(dw, dh), zS = c.z;
  await walk(1900, 3, 'stepIn', k => { c.z = approach(zS, zIn, k); inLight = lerp(.95, 1, k); rainAmt = 1 - k; leaf.style.opacity = Math.max(0, 1 - k * 2.6); }, ease.lin);
  leaf.style.opacity = '';
  /* 4. adentro */
  state = 'crossing'; const ze = ic.z, cx0 = ic.cx, cy0 = ic.cy; showScene('inside'); ic.bright = 1; inLight = .82; setDoor(0); c.z = 1; c.fx = null; c.fy = null; rainAmt = 1; rainVol(.08, true);
  await tween(800, k => { ic.z = lerp(ze, INZ, k); ic.cx = lerp(cx0, innerWidth / 2, k); ic.cy = lerp(cy0, innerHeight / 2, k); }, ease.out); ic.cx = null; ic.cy = null;
  state = 'inside'; hotLayer.classList.add('on'); panel();
}
async function leave(){
  if(state !== 'inside') return; state = 'busy'; $('#panel').classList.remove('on'); hotLayer.classList.remove('on');
  const v = street.v, c = street.cam, [dx, dy, dw, dh] = v.door, door = [dx + dw / 2, dy + dh * .52], ic = inside.cam;
  const zIn = street.zCover(dw, dh), zDoor = street.zFor(dw, dh, .74);
  /* retroceder hacia la puerta: el marco aparece desde los bordes */
  setDoor(1); c.fx = door[0]; c.fy = door[1]; c.z = zIn; c.bright = 1; state = 'busy'; inLight = 1; showScene('street'); street.apply(); syncInside(); rainAmt = 0; rainVol(.45, false);
  await walk(1900, 3, 'stepIn', k => { c.z = approach(zIn, zDoor, k); inLight = lerp(1, .85, k); rainAmt = k; leaf.style.opacity = Math.max(0, k * 2.6 - 1.6); }, ease.lin);
  leaf.style.opacity = '';
  sfx('creak'); sfx('bell');
  await tween(1100, k => { setDoor(1 - k); inLight = lerp(.85, .82, k); }, ease.io); sfx('thud');
  await walk(2400, 4, 'stepOut', k => { c.z = approach(zDoor, 1, k); c.fx = lerp(door[0], v.focus[0], k); c.fy = lerp(door[1], v.focus[1], k); });
  c.fx = null; c.fy = null; c.z = 1; showScene('street'); state = 'street'; $('#hint').classList.add('on');
}
/* caminar hasta una batea y agacharse a mirar */
async function openCrate(demo, id, note){
  if(state === 'busy') return; const from = state; state = 'busy'; DEMO = demo; $('#panel').classList.remove('on'); hotLayer.classList.remove('on'); initAudio();
  const cr = $('#crate');
  if(from === 'inside' && await playClip('batea', () => { showScene(null); rainVol(0); showCrate(note, { lean: true }); preloadClip('tocadiscos'); })){ state = 'crate'; return; }
  if(from === 'inside'){ const h = inside.v.hot.find(x => x.id === id) || inside.v.hot[0], ic = inside.cam, z0 = ic.z, fx0 = ic.fx ?? inside.v.focus[0], fy0 = ic.fy ?? inside.v.focus[1];
    await walk(1600, 3, 'stepIn', k => { ic.z = approach(z0, 2.1, k); ic.fx = lerp(fx0, h.x, k); ic.fy = lerp(fy0, h.y, k); });
    showCrate(note); cr.style.transition = 'none'; cr.style.opacity = 0; cr.style.transform = 'translateY(-14%) scale(1.12)';
    await tween(750, k => { ic.fy = h.y + k * 140; ic.z = 2.1 + k * .5; ic.blur = k * 10; ic.bright = 1 - k * .5; cr.style.opacity = Math.max(0, k * 1.6 - .5); cr.style.transform = `translateY(${-14 * (1 - k)}%) scale(${1 + .12 * (1 - k)})`; }, ease.io);
    cr.style.transition = ''; cr.style.opacity = ''; cr.style.transform = '';
  } else showCrate(note);
  sfx('pull'); showScene(null); rainVol(0); state = 'crate';
  Object.assign(inside.cam, { z: INZ, fx: null, fy: null, blur: 0, bright: 1 });
}
/* levantarse y volver a la tienda */
async function backInside(fromEl){
  state = 'busy'; const ic = inside.cam, h = inside.v.hot[0]; Object.assign(ic, { z: 2.3, fx: h.x, fy: h.y + 120, blur: 8, bright: .5 });
  showScene('inside'); inside.apply(); hideCrate(); if(fromEl !== 'crate') closeDeck(); rainVol(.08, true);
  await tween(500, k => { ic.blur = 8 * (1 - k); ic.bright = lerp(.5, 1, k); ic.fy = h.y + 120 * (1 - k); }, ease.out);
  await walk(1500, 3, 'stepIn', k => { ic.z = approach(2.3, INZ, k); ic.fx = lerp(h.x, inside.v.focus[0], k); ic.fy = lerp(h.y, inside.v.focus[1], k); });
  ic.fx = null; ic.fy = null; state = 'inside'; hotLayer.classList.add('on'); panel();
}
/* girarse con el disco hacia el tocadiscos */
async function turnTo(fromEl, toEl, dir){
  toEl.style.transition = 'none'; toEl.style.transform = `translateX(${dir * 40}%)`; toEl.style.filter = 'blur(8px)';
  await tween(650, k => { const e = ease.io(k); fromEl.style.transform = `translateX(${-dir * 40 * e}%)`; fromEl.style.filter = `blur(${8 * e}px)`; toEl.style.transform = `translateX(${dir * 40 * (1 - e)}%)`; toEl.style.filter = `blur(${8 * (1 - e)}px)`; }, ease.lin);
  for(const el of [fromEl, toEl]){ el.style.transform = ''; el.style.filter = ''; el.style.transition = ''; }
}
async function walkToDeck(){
  if(state === 'busy') return; state = 'busy'; $('#panel').classList.remove('on'); hotLayer.classList.remove('on');
  const h = inside.v.hot.find(x => x.id === 'deck'), ic = inside.cam, z0 = ic.z;
  await walk(1700, 3, 'stepIn', k => { ic.z = approach(z0, 2.6, k); ic.fx = lerp(inside.v.focus[0], h.x, k); ic.fy = lerp(inside.v.focus[1], h.y, k); ic.blur = Math.max(0, k - .7) * 20; });
  showScene(null); showDeck(); state = 'deck'; Object.assign(ic, { z: INZ, fx: null, fy: null, blur: 0 });
}

/* la tienda vista por la puerta: se mueve con la puerta pero crece más lento (paralaje) */
function syncInside(){
  const v = street.v, [dx, dy, dw, dh] = v.door, ic = inside.cam, f = r => dh * street.s * r / (inside.v.h * inside.s0());
  ic.z = Math.max(f(1.08), f(1.7) * street.cam.z ** -.28); const [x, y] = street.scr(dx + dw / 2, dy + dh * .45);
  ic.cx = x; ic.cy = y; ic.fx = null; ic.fy = null;
}
/* ---------- escenas visibles ---------- */
let active = null;
function showScene(name){ active = name; document.body.classList.toggle('st', name === 'street'); $('#street').classList.toggle('on', name === 'street'); $('#inside').classList.toggle('on', name === 'inside' || name === 'street'); $('#inside').classList.toggle('under', name === 'street'); if(name !== 'street'){ inside.cam.cx = null; inside.cam.cy = null; } rainCv.style.display = name === 'street' ? '' : 'none'; if(name !== 'inside') hotLayer.classList.remove('on'); }

/* ---------- bucle ---------- */
let last = performance.now(), tBase = 0, flick = 1, nextGlitch = 4, clipFull = false; /* con el clip a pantalla completa no se dibuja nada debajo (el TV se pone lento) */
function loop(now){
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; tBase += dt;
  for(let i = tweens.length - 1; i >= 0; i--){ const w = tweens[i], k = Math.min(1, (now - w.t0) / w.dur); w.fn(w.e(k)); if(k >= 1){ tweens.splice(i, 1); w.res(); } }
  if(clipFull) return;
  const sOn = $('#street').classList.contains('on'), iOn = $('#inside').classList.contains('on');
  if(sOn){
    if(state === 'street' && !reduced){ const k = (Math.sin(tBase * .09) + 1) / 2; street.cam.z = 1 + k * .035; }
    street.apply(); applyBob($('#street')); if(state !== 'inside' && state !== 'crossing'){ syncInside(); inside.cam.bright = street.cam.bright * inLight; }
    if(tBase > nextGlitch){ flick = Math.random() < .5 ? .3 : .65; nextGlitch = tBase + 4 + Math.random() * 8; setTimeout(() => flick = 1, 50 + Math.random() * 90); }
    setNeon(neonOn * flick * (.96 + Math.sin(tBase * 110) * .04));
    lampEls.forEach((e, i) => e.style.opacity = .75 + Math.sin(tBase * (2.1 + i) + i) * .05 + (Math.random() < .01 ? -.15 : 0));
    drawRain(dt); drawRipples(dt);
  }
  if(iOn){ if(sOn) applyBob($('#inside')); if(state === 'inside' && !reduced){ inside.cam.z = INZ + (Math.sin(tBase * .12) + 1) * .015; } inside.apply(); applyBob($('#inside')); if(active === 'inside') placeHot(); }
}

/* ---------- deslizar hacia abajo en la fachada: recargar con la última versión publicada ---------- */
async function refresh(){
  const p = $('#ptr'); p.classList.add('go'); p.querySelector('span').textContent = 'Actualizando…';
  let v = Date.now(); try{ const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); v = (await r.json()).version + '-' + Date.now(); }catch(e){}
  location.replace(location.pathname + '?v=' + encodeURIComponent(v));
}
/* ---------- arranque ---------- */
export async function start(){
  const lbar = $('#load i');
  const auth = await SP.handleRedirect();
  try{ await Promise.race([Promise.all(['100px Yellowtail', '30px "Abril Fatface"', '16px "DM Sans"'].map(f => document.fonts.load(f))), wait(2500)]); }catch(e){}
  street = new Scene($('#street'), STREET, buildStreet); inside = new Scene($('#inside'), INSIDE, buildInside);
  street.build(); inside.build();
  document.body.append(rainCv, hotLayer); rainCv.id = 'rain'; sizeRain();
  const pre = ['img/fachada-h.jpg', 'img/fachada-v.jpg', 'img/interior-h.jpg', 'img/interior-v.jpg', 'img/tocadiscos.jpg', 'img/batea.webp', 'img/disco.webp', 'img/brillo.webp', 'img/brazo.webp'];
  const first = [street.v.src, inside.v.src]; let done = 0;
  await Promise.all(first.map(s => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { done++; lbar.style.setProperty('--p', done / first.length * 100 + '%'); r(); }; i.src = s; })));
  pre.forEach(s => { const i = new Image(); i.src = s; });
  initCrate({ demo: () => DEMO, demoAlbums, sfx, onBack: () => backInside('crate'), onConnect: () => { backInside('crate').then(() => panel('', !SP.cid)); },
    onPick: async rec => { if(state === 'busy') return; state = 'busy'; const cr = $('#crate'), dk = $('#deck'), go = () => { hideCrate(); openDeck(rec, { demo: DEMO, tracks: DEMO ? demoTracks(rec) : null }); };
      if(!await playClip('tocadiscos', go)){ sfx('stepIn'); openDeck(rec, { demo: DEMO, tracks: DEMO ? demoTracks(rec) : null }); await turnTo(cr, dk, 1); hideCrate(); }
      showScene(null); state = 'deck'; } });
  initDeck({ sfx, audio: initAudio, onBack: async () => { if(state === 'busy') return; state = 'busy'; const cr = $('#crate'), dk = $('#deck'); showCrate(); await turnTo(dk, cr, -1); closeDeck(); state = 'crate'; },
    onStore: () => { if(state === 'busy') return; closeDeck(); backInside('deck'); }, playing: (v, local) => { crackle(v && local); if(DEMO) demoMusic(v); } });
  initClips();
  if(SP.connected && !SP.ownCid) SP.setCid(SP.cid); if(SP.connected) SDK.load();   /* el reproductor del navegador queda listo antes de llegar al tocadiscos */
  addEventListener('resize', () => { street.build(); inside.build(); sizeRain(); setClipSrc(); });
  /* gestos */
  let sy = null, sx = 0;
  const ptr = $('#ptr'), PULL = 90;
  $('#street').addEventListener('pointerdown', e => { if(state !== 'street') return; sy = e.clientY; sx = e.clientX; ptr.style.transition = 'none'; });
  $('#street').addEventListener('pointermove', e => { if(sy === null) return; const dy = e.clientY - sy;
    if(dy > 0){ const d = Math.min(140, dy * .6); ptr.style.transform = `translate(-50%,${d}px)`; ptr.style.opacity = Math.min(1, dy / PULL); ptr.classList.toggle('ready', dy > PULL); ptr.querySelector('span').textContent = dy > PULL ? 'Suelta para actualizar' : 'Desliza para actualizar'; } });
  const endPull = () => { ptr.style.transition = ''; ptr.style.transform = ''; ptr.style.opacity = 0; ptr.classList.remove('ready'); };
  $('#street').addEventListener('pointerup', e => { if(sy === null) return; const dy = e.clientY - sy, dx = e.clientX - sx; sy = null;
    if(dy > PULL && state === 'street'){ ptr.style.transform = 'translate(-50%,70px)'; ptr.style.opacity = 1; return refresh(); }
    endPull(); if(dy < -30 || Math.hypot(dx, dy) < 12) enter(); });
  $('#street').addEventListener('pointercancel', () => { sy = null; endPull(); });
  addEventListener('keydown', e => { const k = e.key;
    if(state === 'street' && ['Enter', ' ', 'ArrowUp', 'MediaPlayPause'].includes(k)){ e.preventDefault(); enter(); }
    else if(state === 'inside'){
      if(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(k) && !(document.activeElement && document.activeElement.tagName === 'INPUT')){ e.preventDefault(); leave(); }
      else if(k === 'ArrowLeft' || k === 'ArrowRight'){ const list = [...hotLayer.querySelectorAll('button'), ...$('#panel').querySelectorAll('button')]; const i = list.indexOf(document.activeElement); const n = list[(i + (k === 'ArrowRight' ? 1 : list.length - 1) + list.length) % list.length]; if(n){ e.preventDefault(); n.focus(); } } } });
  $('#snd').addEventListener('click', e => { e.stopPropagation(); initAudio(); SND.muted = !SND.muted; $('#snd').classList.toggle('off', SND.muted); $('#snd').setAttribute('aria-label', SND.muted ? 'Activar sonido' : 'Silenciar'); rainVol(active === 'street' ? .45 : .08); });
  if(isTV) $('#hintTxt').textContent = 'Pulsa OK en el control para entrar';
  window.__tocata = { enter, leave, openCrate, get state(){ return state; }, version: VERSION };
  $('#ver').textContent = 'La Tocata v' + VERSION;
  requestAnimationFrame(loop);
  $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 1200);
  if(auth){ Object.assign(inside.cam, { z: INZ }); showScene('inside'); state = 'inside'; hotLayer.classList.add('on');
    if(auth === 'ok' && SP.connected) setTimeout(() => openCrate(false, 'crateL'), 600); else panel('Spotify no autorizó la conexión. Revisa que la Redirect URI de tu app sea exactamente la dirección indicada.');
    return; }
  /* intro: fundido desde negro y el neón se enciende */
  showScene('street'); const c = street.cam; c.bright = 0; c.z = 1.12;
  tween(2600, k => { c.bright = k; c.z = lerp(1.12, 1, k); }, ease.out);
  await wait(1500);
  for(const v of [1, 0, 1, 0, 0, 1, .3, 1, 0, 1]){ neonOn = v; if(v) sfx('click'); await wait(v ? 60 + Math.random() * 110 : 50 + Math.random() * 80); }
  neonOn = 1; await wait(900); state = 'street'; $('#hint').classList.add('on');
}
