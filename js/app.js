/* La Tocata · la calle, la entrada y el interior de la disquería (fotos + capas animadas) */
import { SP } from './spotify.js';
import { initAudio, rain as rainVol, sfx, SND, crackle, demoMusic } from './audio.js';
import { demoAlbums, demoTracks } from './demo.js';
import { initCrate, showCrate, hideCrate } from './crate.js';
import { initDeck, openDeck, showDeck, closeDeck, deckHasRecord } from './deck.js';

export const VERSION = '0.3.0';
const $ = s => document.querySelector(s);
const ua = navigator.userAgent;
const isTV = /TV|SMART-TV|SmartTV|CrKey|AFT|BRAVIA|Tizen|Web0S|webOS|HbbTV|NetCast/i.test(ua);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const escH = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- coordenadas dentro de cada foto ---------- */
const STREET = {
  h: { src: 'img/fachada-h.jpg', w: 1535, h: 1024, focus: [767, 470], board: [300, 128, 1020, 128], door: [800, 600], lamps: [[175, 140, 260], [205, 335, 120]], ground: 840, refl: [810, 900, 520, 150] },
  v: { src: 'img/fachada-v.jpg', w: 940, h: 1672, focus: [470, 980], board: [180, 664, 625, 96], door: [488, 975], lamps: [[105, 650, 200], [55, 800, 90]], ground: 1125, refl: [492, 1190, 380, 260] }
};
const INSIDE = {
  h: { src: 'img/interior-h.jpg', w: 1536, h: 1024, focus: [768, 560], hot: [{ id: 'crateL', x: 345, y: 600, label: 'Batea' }, { id: 'deck', x: 860, y: 450, label: 'Tocadiscos' }, { id: 'crateR', x: 1180, y: 610, label: 'Batea' }] },
  v: { src: 'img/interior-v.jpg', w: 941, h: 1672, focus: [470, 930], hot: [{ id: 'crateL', x: 190, y: 830, label: 'Batea' }, { id: 'deck', x: 520, y: 700, label: 'Tocadiscos' }, { id: 'crateR', x: 735, y: 815, label: 'Batea' }] }
};

/* ---------- escena de foto con cámara ---------- */
class Scene {
  constructor(el, variants, onBuild){ this.el = el; this.variants = variants; this.onBuild = onBuild; this.cam = { z: 1, fx: null, fy: null, blur: 0, bright: 1 }; this.v = null; }
  pick(){ return innerWidth / innerHeight >= 1.05 ? this.variants.h : this.variants.v; }
  build(force){ const v = this.pick(); if(v === this.v && !force) return false; this.v = v;
    this.el.innerHTML = `<div class="world" style="width:${v.w}px;height:${v.h}px"><img src="${v.src}" width="${v.w}" height="${v.h}" alt="" draggable="false"></div>`;
    this.world = this.el.firstChild; this.onBuild && this.onBuild(this, v); return true; }
  apply(){ const vw = innerWidth, vh = innerHeight, v = this.v, c = this.cam;
    const s = Math.max(vw / v.w, vh / v.h) * c.z, fx = c.fx ?? v.focus[0], fy = c.fy ?? v.focus[1];
    let tx = vw / 2 - fx * s, ty = vh / 2 - fy * s; tx = Math.min(0, Math.max(vw - v.w * s, tx)); ty = Math.min(0, Math.max(vh - v.h * s, ty));
    this.s = s; this.tx = tx; this.ty = ty;
    this.world.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`;
    this.world.style.filter = c.blur > .05 || c.bright !== 1 ? `blur(${c.blur}px) brightness(${c.bright})` : ''; }
  scr(x, y){ return [this.tx + x * this.s, this.ty + y * this.s]; }
}

/* ---------- tweens ---------- */
const tweens = [];
const ease = { io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, lin: t => t };
const tween = (dur, fn, e = ease.io) => new Promise(res => { if(reduced) dur = Math.min(dur, 200); tweens.push({ t0: performance.now(), dur, fn, e, res }); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- la calle ---------- */
let street, inside, state = 'intro', neonOn = 0, neonCanvas = null, neonEls = [], lampEls = [], ripples = [], rippleCv = null;
function drawNeon(cv, w, h){
  const x = cv.getContext('2d'), k = 2; cv.width = w * k; cv.height = h * k; x.scale(k, k);
  x.lineJoin = 'round'; x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const fs = Math.min(h * .78, w / 4.3); x.font = `${fs}px Yellowtail, cursive`;
  x.strokeStyle = '#ff2f72'; x.lineWidth = fs * .075; x.strokeText('La Tocata', w / 2, h * .53, w * .92);
  x.strokeStyle = '#ffe3ec'; x.lineWidth = fs * .026; x.strokeText('La Tocata', w / 2, h * .53, w * .92);
}
function buildStreet(sc, v){
  const W = sc.world, [bx, by, bw, bh] = v.board;
  const nh = Math.max(bh * 1.05, bw * .19), ny = by + bh / 2 - nh / 2;
  W.insertAdjacentHTML('beforeend', `
    <div class="spill" style="left:${bx - bw * .25}px;top:${by - bh * 2.2}px;width:${bw * 1.5}px;height:${bh * 5.4}px"></div>
    <canvas class="neon" style="left:${bx}px;top:${ny}px;width:${bw}px;height:${nh}px"></canvas>
    <div class="refl" style="left:${v.refl[0] - v.refl[2] / 2}px;top:${v.refl[1]}px;width:${v.refl[2]}px;height:${v.refl[3]}px"></div>
    ${v.lamps.map(([x, y, r]) => `<div class="lamp" style="left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px"></div>`).join('')}
    <canvas class="ripples" style="left:0;top:${v.ground}px;width:${v.w}px;height:${v.h - v.ground}px"></canvas>`);
  neonCanvas = W.querySelector('.neon'); drawNeon(neonCanvas, bw, nh);
  neonEls = [neonCanvas, W.querySelector('.spill'), W.querySelector('.refl')]; lampEls = [...W.querySelectorAll('.lamp')];
  rippleCv = W.querySelector('.ripples'); rippleCv.width = Math.round(v.w / 2); rippleCv.height = Math.round((v.h - v.ground) / 2); ripples = [];
}
function setNeon(v){ neonEls.forEach((e, i) => { e.style.opacity = i === 0 ? .12 + v * .88 : v; }); }

/* lluvia en pantalla */
const rainCv = document.createElement('canvas'), drops = [];
function sizeRain(){ rainCv.width = Math.round(innerWidth * Math.min(devicePixelRatio, 1.5)); rainCv.height = Math.round(innerHeight * Math.min(devicePixelRatio, 1.5)); drops.length = 0;
  const n = isTV ? 110 : Math.round(Math.min(260, innerWidth * innerHeight / 5200)); for(let i = 0; i < n; i++) drops.push(newDrop(true)); }
function newDrop(any){ const H = rainCv.height, W = rainCv.width, z = Math.random(); return { x: Math.random() * W * 1.2 - W * .1, y: any ? Math.random() * H : -40, l: 10 + z * 26, v: (700 + z * 900) * (H / 900), a: .08 + z * .22, w: .6 + z * 1.1 }; }
function drawRain(dt, amount){
  const x = rainCv.getContext('2d'); x.clearRect(0, 0, rainCv.width, rainCv.height); if(amount <= 0) return;
  x.lineCap = 'round';
  for(const d of drops){ d.y += d.v * dt; d.x -= d.v * dt * .08; if(d.y > rainCv.height + 40) Object.assign(d, newDrop(false));
    x.strokeStyle = `rgba(210,225,255,${d.a * amount})`; x.lineWidth = d.w; x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x + d.l * .08, d.y - d.l); x.stroke(); }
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
  if(SP.connected){ h += `<p>Conectado a Spotify${SP.me ? ' como <b>' + escH(SP.me) + '</b>' : ''}. Toca una batea para hojear tus discos.</p>
    <div class="row"><button class="btn pri" id="p-crate">Hojear la batea</button><button class="btn" id="p-out">Salir a la calle</button></div>`; }
  else if(SP.cid && !askCid){ h += `<p>Conecta tu Spotify Premium para encontrar tus discos en las bateas.</p>
    <div class="row"><button class="btn pri" id="p-go">Conectar Spotify</button><button class="btn" id="p-demo">Probar sin Spotify</button><button class="btn" id="p-out">Salir</button></div><button class="lnk" id="p-cid">Usar otra app de Spotify</button>`; }
  else { h += `<p>Para conectar Spotify, crea una app gratis en developer.spotify.com (Web API y Web Playback SDK), agrega esta Redirect URI y pega aquí el Client ID:</p><code>${escH(SP.redirect())}</code>
    <input id="p-cidv" placeholder="Client ID" autocomplete="off" spellcheck="false" value="${escH(SP.cid)}">
    <div class="row"><button class="btn pri" id="p-go">Conectar Spotify</button><button class="btn" id="p-demo">Probar sin Spotify</button><button class="btn" id="p-out">Salir</button></div>`; }
  p.innerHTML = `<h2>La Tocata</h2>${h}`; p.classList.add('on');
  const on = (id, f) => { const e = p.querySelector(id); if(e) e.onclick = f; };
  on('#p-crate', () => openCrate(false, 'crateL')); on('#p-demo', () => openCrate(true, 'crateL')); on('#p-out', leave); on('#p-cid', () => panel('', true));
  on('#p-go', async () => { const v = p.querySelector('#p-cidv'); if(v) SP.setCid(v.value); if(!SP.cid) return panel('Pega el Client ID de tu app de Spotify.', true); try{ await SP.login(); }catch(e){ panel(e.message, true); } });
  const f = p.querySelector('.btn.pri'); f && f.focus({ preventScroll: true });
}
function hotspot(id){
  initAudio();
  if(id === 'deck'){ if(deckHasRecord()){ goDeck(); } else openCrate(DEMO || !SP.connected, 'crateL', 'Primero elige un disco de la batea'); return; }
  if(!SP.connected && !DEMO) return openCrate(true, id);
  openCrate(DEMO, id);
}

/* ---------- transiciones ---------- */
const flash = document.createElement('div'); flash.id = 'flash';
async function enter(){
  if(state !== 'street') return; state = 'busy'; initAudio(); sfx('bell'); $('#hint').classList.remove('on');
  const v = street.v, c = street.cam, z0 = c.z, fx0 = c.fx ?? v.focus[0], fy0 = c.fy ?? v.focus[1];
  await tween(1500, k => { c.z = lerp(z0, 3.6, k); c.fx = lerp(fx0, v.door[0], Math.min(1, k * 1.6)); c.fy = lerp(fy0, v.door[1], Math.min(1, k * 1.6)); c.blur = Math.max(0, k - .55) * 14; c.bright = 1 + Math.max(0, k - .5) * .9; flash.style.opacity = Math.max(0, k - .7) * 2.2; }, ease.in);
  rainVol(.06);
  showScene('inside'); const ic = inside.cam; ic.z = 1.28; ic.blur = 8; ic.bright = 1.5; ic.fx = null; ic.fy = null;
  await tween(1700, k => { ic.z = lerp(1.28, 1, k); ic.blur = 8 * (1 - k); ic.bright = lerp(1.5, 1, k); flash.style.opacity = .6 * (1 - k); }, ease.out);
  state = 'inside'; hotLayer.classList.add('on'); panel();
}
async function leave(){
  if(state !== 'inside') return; state = 'busy'; $('#panel').classList.remove('on'); hotLayer.classList.remove('on');
  const ic = inside.cam; await tween(900, k => { ic.z = lerp(1, 1.15, k); ic.bright = lerp(1, .2, k); }, ease.in);
  showScene('street'); rainVol(.45); const c = street.cam; c.z = 2.2; c.fx = street.v.door[0]; c.fy = street.v.door[1]; c.blur = 0; c.bright = .4; flash.style.opacity = 0;
  await tween(1800, k => { c.z = lerp(2.2, 1, k); c.bright = lerp(.4, 1, k); c.fx = lerp(street.v.door[0], street.v.focus[0], k); c.fy = lerp(street.v.door[1], street.v.focus[1], k); }, ease.out);
  c.fx = null; c.fy = null; state = 'street'; $('#hint').classList.add('on');
}
async function openCrate(demo, id, note){
  if(state === 'busy') return; const from = state; state = 'busy'; DEMO = demo; $('#panel').classList.remove('on'); hotLayer.classList.remove('on');
  if(from === 'inside'){ const h = inside.v.hot.find(x => x.id === id) || inside.v.hot[0], ic = inside.cam;
    await tween(800, k => { ic.z = lerp(1, 2.2, k); ic.fx = lerp(inside.v.focus[0], h.x, k); ic.fy = lerp(inside.v.focus[1], h.y, k); ic.blur = k * 6; }, ease.in); }
  sfx('pull'); showScene(null); rainVol(0); showCrate(note); state = 'crate';
  inside.cam.z = 1; inside.cam.fx = null; inside.cam.fy = null; inside.cam.blur = 0;
}
function backInside(){ hideCrate(); closeDeck(); showScene('inside'); rainVol(.06); state = 'inside'; hotLayer.classList.add('on'); panel(); }
function goDeck(){ hideCrate(); showScene(null); showDeck(); state = 'deck'; }

/* ---------- escenas visibles ---------- */
let active = null;
function showScene(name){ active = name; $('#street').classList.toggle('on', name === 'street'); $('#inside').classList.toggle('on', name === 'inside'); rainCv.style.display = name === 'street' ? '' : 'none'; if(name !== 'inside') hotLayer.classList.remove('on'); }

/* ---------- bucle ---------- */
let last = performance.now(), tBase = 0, flick = 1, nextGlitch = 4;
function loop(now){
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; tBase += dt;
  for(let i = tweens.length - 1; i >= 0; i--){ const w = tweens[i], k = Math.min(1, (now - w.t0) / w.dur); w.fn(w.e(k)); if(k >= 1){ tweens.splice(i, 1); w.res(); } }
  if(active === 'street'){
    if(state === 'street' && !reduced){ const k = (Math.sin(tBase * .09) + 1) / 2; street.cam.z = 1 + k * .035; }
    street.apply();
    if(tBase > nextGlitch){ flick = Math.random() < .5 ? .3 : .65; nextGlitch = tBase + 4 + Math.random() * 8; setTimeout(() => flick = 1, 50 + Math.random() * 90); }
    setNeon(neonOn * flick * (.96 + Math.sin(tBase * 110) * .04));
    lampEls.forEach((e, i) => e.style.opacity = .75 + Math.sin(tBase * (2.1 + i) + i) * .05 + (Math.random() < .01 ? -.15 : 0));
    drawRain(dt, 1); drawRipples(dt);
  } else if(active === 'inside'){ if(state === 'inside' && !reduced){ inside.cam.z = 1 + (Math.sin(tBase * .12) + 1) * .02; } inside.apply(); placeHot(); }
}

/* ---------- arranque ---------- */
export async function start(){
  const lbar = $('#load i');
  const auth = await SP.handleRedirect();
  try{ await Promise.race([Promise.all(['100px Yellowtail', '30px "Abril Fatface"', '16px "DM Sans"'].map(f => document.fonts.load(f))), wait(2500)]); }catch(e){}
  street = new Scene($('#street'), STREET, buildStreet); inside = new Scene($('#inside'), INSIDE, buildInside);
  street.build(); inside.build();
  document.body.append(rainCv, hotLayer, flash); rainCv.id = 'rain'; sizeRain();
  /* precargar fotos */
  const pre = ['img/fachada-h.jpg', 'img/fachada-v.jpg', 'img/interior-h.jpg', 'img/interior-v.jpg', 'img/tocadiscos.jpg', 'img/batea.webp', 'img/disco.webp', 'img/brillo.webp', 'img/brazo.webp'];
  const first = [street.v.src, inside.v.src]; let done = 0;
  await Promise.all(first.map(s => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { done++; lbar.style.setProperty('--p', done / first.length * 100 + '%'); r(); }; i.src = s; })));
  pre.forEach(s => { const i = new Image(); i.src = s; });
  initCrate({ demo: () => DEMO, demoAlbums, sfx, onBack: backInside, onConnect: () => { hideCrate(); backInside(); panel('', !SP.cid); }, onPick: rec => { hideCrate(); showScene(null); state = 'deck'; openDeck(rec, { demo: DEMO, tracks: DEMO ? demoTracks(rec) : null }); } });
  initDeck({ sfx, audio: initAudio, onBack: () => { closeDeck(); showCrate(); state = 'crate'; }, onStore: () => { closeDeck(); backInside(); }, playing: (v, local) => { crackle(v && local); if(DEMO) demoMusic(v); } });
  addEventListener('resize', () => { if(street.build()) {} if(inside.build()) {} sizeRain(); });
  /* gestos */
  let sy = null, sx = 0;
  $('#street').addEventListener('pointerdown', e => { sy = e.clientY; sx = e.clientX; });
  $('#street').addEventListener('pointerup', e => { if(sy === null) return; const dy = e.clientY - sy, dx = e.clientX - sx; sy = null; if(dy < -30 || Math.hypot(dx, dy) < 12) enter(); });
  addEventListener('keydown', e => { const k = e.key;
    if(state === 'street' && ['Enter', ' ', 'ArrowUp', 'MediaPlayPause'].includes(k)){ e.preventDefault(); enter(); }
    else if(state === 'inside'){
      if(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(k) && !(document.activeElement && document.activeElement.tagName === 'INPUT')){ e.preventDefault(); leave(); }
      else if(k === 'ArrowLeft' || k === 'ArrowRight'){ const list = [...hotLayer.querySelectorAll('button'), ...$('#panel').querySelectorAll('button')]; const i = list.indexOf(document.activeElement); const n = list[(i + (k === 'ArrowRight' ? 1 : list.length - 1) + list.length) % list.length]; if(n){ e.preventDefault(); n.focus(); } } } });
  $('#snd').addEventListener('click', e => { e.stopPropagation(); initAudio(); SND.muted = !SND.muted; $('#snd').classList.toggle('off', SND.muted); $('#snd').setAttribute('aria-label', SND.muted ? 'Activar sonido' : 'Silenciar'); rainVol(active === 'street' ? .45 : .06); });
  if(isTV) $('#hintTxt').textContent = 'Pulsa OK en el control para entrar';
  requestAnimationFrame(loop);
  $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 1200);
  if(auth){ showScene('inside'); state = 'inside'; hotLayer.classList.add('on');
    if(auth === 'ok' && SP.connected) setTimeout(() => openCrate(false, 'crateL'), 600); else panel('Spotify no autorizó la conexión. Revisa que la Redirect URI de tu app sea exactamente la dirección indicada.');
    return; }
  /* intro: fundido desde negro y el neón se enciende */
  showScene('street'); const c = street.cam; c.bright = 0; c.z = 1.12;
  tween(2600, k => { c.bright = k; c.z = lerp(1.12, 1, k); }, ease.out);
  await wait(1500);
  for(const v of [1, 0, 1, 0, 0, 1, .3, 1, 0, 1]){ neonOn = v; if(v) sfx('click'); await wait(v ? 60 + Math.random() * 110 : 50 + Math.random() * 80); }
  neonOn = 1; await wait(900); state = 'street'; $('#hint').classList.add('on');
  window.__tocata = { enter, leave, openCrate, get state(){ return state; }, version: VERSION };
}
window.__tocata = { get state(){ return state; }, version: VERSION, openCrate: (...a) => openCrate(...a), enter: () => enter() };
