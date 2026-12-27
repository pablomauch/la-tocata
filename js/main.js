/* La Tocata · rocola de un pub de playa (computador y smart TV) */
import { SP, SDK, SDK_OK, LS } from './spotify.js?v=1.1.2';
import { demoAlbums, demoTracks } from './demo.js?v=1.1.2';
import { coin, key, blip, initAudio, demoMusic } from './sfx.js?v=1.1.2';
import { P, LOG, log, load, play, pause, resume, stop, tick, devices, setDevice } from './player.js?v=1.1.2';

export const VERSION = '1.1.2';
const ua = navigator.userAgent;
const isTV = /TV|SMART-TV|SmartTV|CrKey|AFT|BRAVIA|Tizen|Web0S|webOS|HbbTV|NetCast/i.test(ua) || /[?&]tv=1/.test(location.search);
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const escH = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function media(name, ext){ return `media/${name}${isTV && (ext === 'mp4' || ext === 'jpg') ? '-tv' : ''}.${ext}?v=${VERSION}`; }
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const code = i => String(101 + i).padStart(4, '0');

/* ---------- geometría medida en los clips (coordenadas de 1920×1080) ---------- */
const CARDS = [
  [[519, 99], [855, 126], [855, 246], [519, 230]], [[519, 238], [855, 253], [855, 373], [519, 369]],
  [[519, 377], [855, 380], [855, 500], [519, 508]], [[519, 516], [855, 508], [855, 627], [519, 647]],
  [[950, 126], [1210, 98], [1210, 230], [950, 246]], [[950, 253], [1210, 238], [1210, 369], [950, 373]],
  [[950, 380], [1210, 377], [1209, 509], [950, 500]], [[950, 508], [1209, 516], [1210, 647], [950, 628]]];
const PAGES = [[[519, 99], [855, 126], [855, 627], [519, 647]], [[950, 126], [1210, 98], [1210, 647], [950, 628]]];
const KEYS = { 1: [832, 883], 2: [877, 883], 3: [922, 883], 4: [967, 883], 5: [1011, 883], next: [1055, 883], 6: [832, 928], 7: [877, 928], 8: [922, 928], 9: [967, 928], 0: [1011, 928], prev: [1055, 928] };

/* transforma un rectángulo w×h en el cuadrilátero q (perspectiva exacta) */
function homography(w, h, q){
  const src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], b = [];
  for(let i = 0; i < 4; i++){ const [x, y] = src[i], [u, v] = q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  for(let c = 0; c < 8; c++){ let p = c; for(let r = c + 1; r < 8; r++) if(Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for(let r = 0; r < 8; r++) if(r !== c){ const f = A[r][c] / A[c][c]; for(let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } }
  const s = b.map((v, i) => v / A[i][i]);
  return `matrix3d(${s[0]},${s[3]},0,${s[6]},${s[1]},${s[4]},0,${s[7]},0,0,1,0,${s[2]},${s[5]},0,1)`;
}
const sizeOf = q => [Math.round(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1])), Math.round(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]))];

/* ---------- escenario 16:9 que se ajusta a la pantalla ---------- */
const stage = $('#stage');
function fit(){ const s = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px,${(innerHeight - 1080 * s) / 2}px) scale(${s})`; }
addEventListener('resize', fit); fit();

/* ---------- elementos ---------- */
const mech = $('#mech'), bg = $('#bg'), lcd = $('#lcd span'), amb = $('#amb'), cdEl = $('#cd'), cdImg = $('#cd img');
const V = {}; ['landing', 'intro', 'next', 'prev', 'load', 'eject'].forEach(n => { V[n] = $('#v-' + n); });
const IMG = { idle: media('idle', 'jpg'), playing: media('playing', 'jpg') };
[IMG.idle, IMG.playing].forEach(s => { const i = new Image(); i.src = s; }); mech.style.backgroundImage = `url('${IMG.playing}')`;

const cardEls = CARDS.map((q, j) => { const [w, h] = sizeOf(q), el = document.createElement('div'); el.className = 'card' + (j >= 4 ? ' r' : ''); el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = homography(w, h, q); el.dataset.j = j; $('#cards').appendChild(el); return el; });
const pageEls = PAGES.map((q, k) => { const [w, h] = sizeOf(q), el = document.createElement('div'); el.className = 'page'; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = homography(w, h, q); el.dataset.k = k; $('#cards').appendChild(el); return el; });
Object.keys(KEYS).forEach(k => { const b = document.createElement('button'); b.className = 'kb'; b.tabIndex = -1; b.style.left = (KEYS[k][0] - 21) + 'px'; b.style.top = (KEYS[k][1] - 20) + 'px'; b.dataset.k = k; b.setAttribute('aria-label', k === 'next' ? 'Página siguiente' : k === 'prev' ? 'Página anterior' : 'Tecla ' + k); $('#keys').appendChild(b); });

/* ---------- estado ---------- */
let scene = 'landing', busy = false, albums = [], spread = 0, focus = 0, mode = 'browse', openIdx = -1, tracks = [], tFocus = 0, loaded = false, buf = '', bufT = 0, lcdMsg = null;
const nSpreads = () => Math.max(1, Math.ceil(albums.length / 8));

/* ---------- visor verde ---------- */
let lcdLast = '';
function setLCD(t){ t = String(t).toUpperCase(); if(t !== lcdLast){ lcdLast = t; lcd.textContent = t; } }
function flash(t, ms = 2500){ lcdMsg = { t, until: performance.now() + ms }; renderLCD(); }
let scrollPos = 0, scrollAt = 0;
function renderLCD(){
  const now = performance.now();
  if(lcdMsg && now < lcdMsg.until) return setLCD(lcdMsg.t);
  lcdMsg = null;
  if(buf) return setLCD((buf + '______').slice(0, buf.length <= 4 ? 4 : 6).replace(/^(\d{4})(.+)$/, '$1 $2'));
  if(scene !== 'jukebox') return setLCD('');
  if(!albums.length) return setLCD(SP.connected ? 'CARGANDO' : '0492');
  if(loaded && P.rec && P.track){
    if(!P.playing) return setLCD(P.ended ? 'FIN' : 'PAUSA');
    const phase = Math.floor(now / 7000) % 2;
    if(phase === 0) return setLCD('PLAY ' + P.rec.code + ' ' + String(P.idx + 1).padStart(2, '0'));
    const s = (String(P.idx + 1).padStart(2, '0') + ' ' + P.track.name + ' · ' + (P.track.artist || P.rec.artist) + '      ').toUpperCase();
    if(now - scrollAt > 260){ scrollAt = now; scrollPos = (scrollPos + 1) % s.length; }
    return setLCD((s + s).slice(scrollPos, scrollPos + 12));
  }
  if(mode === 'tracks' && openIdx >= 0) return setLCD(albums[openIdx].code + ' ' + String(tFocus + 1).padStart(2, '0'));
  return setLCD(albums[focus] ? albums[focus].code : '0492');
}

/* ---------- tarjetas ---------- */
function renderCards(){
  cardEls.forEach((el, j) => { const i = spread * 8 + j, a = albums[i];
    el.innerHTML = a ? `<img class="cv" src="${escH(a.img)}" alt=""><div class="tx"><b>${a.code}</b><span class="al">${escH(a.name)}</span><span class="ar">${escH(a.artist)}${a.year ? ' · ' + a.year : ''}</span></div>` : '';
    el.classList.toggle('on', i === focus && scene === 'jukebox' && !busy);
    el.classList.toggle('dim', mode === 'tracks' && i !== openIdx);
    el.classList.toggle('cur', !!(loaded && P.rec && a && P.rec.id === a.id)); });
  pageEls.forEach(p => p.classList.remove('show'));
  if(mode === 'tracks' && openIdx >= 0) renderPage();
}
function renderPage(){
  const j = openIdx - spread * 8; if(j < 0 || j > 7) return;
  const el = pageEls[j < 4 ? 1 : 0], a = albums[openIdx], rows = 11;
  const start = Math.max(0, Math.min(tFocus - 5, tracks.length - rows));
  el.innerHTML = `<div class="ph"><b>${a.code}</b><span>${escH(a.name)}</span><i>${escH(a.artist)}</i></div><ol>` +
    (tracks.length ? tracks.slice(start, start + rows).map((t, k) => { const n = start + k; return `<li data-n="${n}" class="${n === tFocus ? 'on' : ''}${loaded && P.rec && P.rec.id === a.id && P.idx === n && P.playing ? ' pl' : ''}"><em>${String(n + 1).padStart(2, '0')}</em><span>${escH(t.name)}</span><small>${mmss(t.ms)}</small></li>`; }).join('') : '<li class="ld"><span>Cargando temas…</span></li>') +
    `</ol>${tracks.length > rows ? `<div class="more">${tFocus + 1} de ${tracks.length}</div>` : ''}`;
  el.classList.add('show');
}

/* ---------- clips ---------- */
function playClip(v, onTime){
  return new Promise(res => {
    let done = false;
    const fin = () => { if(done) return; done = true; v.removeEventListener('ended', fin); v.ontimeupdate = null; res(); };
    const gen = v._gen = (v._gen || 0) + 1, show = () => { if(v._gen === gen) v.classList.add('on'); };
    v.currentTime = 0; v.ontimeupdate = onTime ? () => onTime(v.currentTime) : null;
    v.addEventListener('ended', fin);
    const p = v.play(); if(p && p.then) p.then(show).catch(() => { show(); fin(); }); else show();
    setTimeout(fin, (v.duration || 20) * 1000 + 4000);
  });
}
function hideClip(v){ v._gen = (v._gen || 0) + 1; requestAnimationFrame(() => requestAnimationFrame(() => { v.classList.remove('on'); v.pause(); })); }

/* ---------- ambiente del pub ---------- */
let ambTarget = 0, ambTimer = null;
function ambient(vol, ms = 1500){ ambTarget = vol; clearInterval(ambTimer); if(vol > 0 && amb.paused){ amb.volume = 0; const p = amb.play(); if(p && p.catch) p.catch(() => {}); }
  const from = amb.volume, t0 = performance.now();
  ambTimer = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); amb.volume = Math.max(0, Math.min(1, from + (ambTarget - from) * k)); if(k >= 1){ clearInterval(ambTimer); if(ambTarget === 0) amb.pause(); } }, 50); }
const ambForMusic = () => ambient(P.playing ? .1 : .5, 2500);

/* ---------- parpadeo: dos pestañeos que tapan el corte entre un clip y el siguiente ---------- */
function blink(){
  const t = $('#blink .t'), b = $('#blink .b');
  const lid = (open, closed) => [{ transform: open }, { transform: closed, offset: .3 }, { transform: closed, offset: .42 }, { transform: open, offset: .7 }, { transform: closed, offset: .8 }, { transform: open }];
  const opt = { duration: 950, easing: 'ease-in-out' };
  try{ t.animate(lid('translateY(-110%)', 'translateY(-14%)'), opt); b.animate(lid('translateY(110%)', 'translateY(14%)'), opt); }catch(e){}
}
/* llama a fn cuando el video llega al segundo `at` (revisado en cada cuadro, más preciso que timeupdate) */
function at(v, sec, fn){ let done = false; const chk = () => { if(done) return; if(v.currentTime >= sec || v.ended){ done = true; fn(); return; } if(!v.paused || v.readyState < 3) requestAnimationFrame(chk); }; requestAnimationFrame(chk); }

/* ---------- landing ---------- */
const land = $('#land');
function showLanding(){
  scene = 'landing'; document.body.className = 'landing';
  const visited = LS.get('visto', false);
  land.innerHTML = `<div class="ver">v${VERSION}</div><button class="cta" id="go">Entrá a La Tocata</button>${visited ? '<button class="cta2" id="direct">Ir directamente a la rocola</button>' : ''}`;
  V.landing.src = media('landing', 'mp4'); V.landing.loop = true; V.landing.muted = true; const p = V.landing.play(); if(p && p.catch) p.catch(() => {});
  V.landing.classList.add('on');
  V.intro.src = media('intro', 'mp4'); V.intro.preload = 'auto';
  $('#go').onclick = e => { e.stopPropagation(); enter(false); }; const d = $('#direct'); if(d) d.onclick = e => { e.stopPropagation(); enter(true); };
  setTimeout(() => { const b = $('#go'); if(b) b.focus(); }, 50);
  /* una sola revisión al abrir: si hay una versión nueva publicada, se carga */
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(j => { if(j.version && j.version !== VERSION && scene === 'landing') location.replace(location.pathname + '?v=' + j.version); }).catch(() => {});
}
async function enter(direct){
  if(scene !== 'landing') return;
  initAudio(); coin(); SDK.activate(); scene = 'intro'; introAt = performance.now(); LS.set('visto', true);
  land.classList.add('out'); await wait(650);
  V.landing.classList.add('fade'); await wait(900); V.landing.pause(); V.landing.classList.remove('on', 'fade');
  if(direct) return arrive(true);
  document.body.className = 'intro';
  V.intro.muted = false; V.intro.volume = 1; V.intro.classList.add('fadein');
  const skipHint = $('#skip'); skipHint.classList.add('show'); setTimeout(() => skipHint.classList.remove('show'), 4000);
  const p = playClip(V.intro, t => { if(t > 27.5 && !albumsLoaded) loadAlbums(); });
  at(V.intro, 12 - .29, blink);
  const endAt = () => at(V.intro, (V.intro.duration || 30) - .29, blink); if(V.intro.readyState >= 1) endAt(); else V.intro.addEventListener('loadedmetadata', endAt, { once: true });
  await Promise.race([p, skipWait]);
  arrive(false);
}
let introAt = 0, skipRes = null, skipWait = new Promise(r => { skipRes = r; });

/* ---------- llegada a la rocola ---------- */
let albumsLoaded = false;
async function arrive(fromBlack){
  if(scene === 'jukebox') return;
  bg.src = IMG.idle; bg.classList.add('on');
  if(fromBlack){ stage.classList.add('black'); requestAnimationFrame(() => stage.classList.remove('black')); }
  scene = 'jukebox'; document.body.className = 'jukebox';
  hideClip(V.intro); V.intro.classList.remove('fadein'); $('#skip').classList.remove('show');
  ambient(.5, 2500); hud(true);
  ['next', 'prev', 'load', 'eject'].forEach(n => { V[n].src = media(n, 'mp4'); V[n].preload = 'auto'; V[n].load(); });
  if(!albumsLoaded) await loadAlbums(); else renderCards();
  if(!SP.connected && !LS.get('avisoDemo', false)){ toast('Estás con discos de muestra. Para tus álbumes, conecta Spotify (tecla S).', 7000); LS.set('avisoDemo', true); }
  if(SP.connected && SDK_OK) SDK.load();
}
async function loadAlbums(){
  albumsLoaded = true; renderLCD();
  let list = [];
  log('Spotify: ' + (SP.connected ? 'conectado como ' + (SP.me || '?') : 'no conectado') + ' · Client ID …' + (SP.cid || '').slice(-6));
  if(SP.connected){ try{ list = await SP.albums(); log('álbumes guardados: ' + list.length); if(!list.length){ list = await SP.recent(); log('escuchados hace poco: ' + list.length); }
      toast(list.length ? list.length + ' álbumes en la rocola' : 'Tu biblioteca de Spotify no tiene álbumes guardados. Guarda alguno con el corazón ♡ y vuelve a entrar.', 6000); }
    catch(e){ log('error al leer álbumes: ' + (e.status || '') + ' ' + e.message); toast('No pude leer tus álbumes (' + (e.status || '') + '): ' + e.message, 8000); } }
  const demo = !SP.connected || !list.length;
  if(demo) list = demoAlbums('albums');
  albums = list.map((a, i) => Object.assign({}, a, { code: code(i), demo }));
  spread = 0; focus = 0; renderCards(); renderLCD();
}

/* ---------- navegación ---------- */
/* ---------- giro de página: las tarjetas viajan pegadas a la hoja que gira en el video ----------
   Borde exterior de la hoja (x en px de 1920) medido cuadro a cuadro en cada clip. */
const FLIPS = {
  next: [[0, 1210], [.43, 1210], [.5, 1207], [.57, 1200], [.63, 1188], [.7, 1170], [.77, 1145], [.83, 1112], [.9, 1077], [.97, 1027], [1.03, 966], [1.07, 935], [1.1, 905], [1.13, 875], [1.17, 832], [1.2, 804], [1.23, 768], [1.27, 729], [1.3, 696], [1.33, 666], [1.37, 644], [1.4, 618], [1.43, 588], [1.47, 569], [1.5, 557], [1.53, 545], [1.57, 533], [1.6, 525], [1.67, 520], [9, 519]],
  prev: [[0, 519], [.5, 519], [.57, 520], [.6, 524], [.63, 531], [.67, 539], [.7, 549], [.73, 558], [.8, 580], [.83, 600], [.87, 623], [.9, 649], [.93, 670], [.97, 707], [1, 740], [1.03, 772], [1.07, 811], [1.1, 851], [1.13, 880], [1.17, 905], [1.2, 944], [1.23, 973], [1.27, 1005], [1.3, 1033], [1.33, 1059], [1.37, 1075], [1.4, 1097], [1.43, 1117], [1.47, 1134], [1.5, 1149], [1.53, 1162], [1.57, 1173], [1.6, 1182], [1.63, 1190], [1.67, 1196], [1.7, 1201], [1.73, 1205], [1.8, 1209], [9, 1210]] };
const HX = 902, FT = [0, .254, .507, .761], FB = [.24, .493, .747, 1];
const lerp = (a, b, k) => a + (b - a) * k;
function edgeAt(kf, t){ for(let i = 1; i < kf.length; i++) if(t <= kf[i][0]){ const [t0, x0] = kf[i - 1], [t1, x1] = kf[i]; return lerp(x0, x1, (t - t0) / (t1 - t0)); } return kf[kf.length - 1][1]; }
/* las 4 tarjetas de la hoja, dado su borde exterior xo */
function leafQuads(xo){
  const right = xo >= HX, u = right ? (xo - HX) / (1210 - HX) : (xo - HX) / (HX - 519), au = Math.abs(u);
  const xi = HX + (right ? 48 : 47) * u, to = 60 + 38 * au * au * au, bo = 745 - to, ti = 126, bi = right ? 628 : 627;
  return FT.map((ft, k) => { const yi0 = lerp(ti, bi, ft), yi1 = lerp(ti, bi, FB[k]), yo0 = lerp(to, bo, ft), yo1 = lerp(to, bo, FB[k]);
    return right ? [[xi, yi0], [xo, yo0], [xo, yo1], [xi, yi1]] : [[xo, yo0], [xi, yi0], [xi, yi1], [xo, yo1]]; });
}
function cardHTML(a){ return a ? `<img class="cv" src="${escH(a.img)}" alt=""><div class="tx"><b>${a.code}</b><span class="al">${escH(a.name)}</span><span class="ar">${escH(a.artist)}${a.year ? ' · ' + a.year : ''}</span></div>` : ''; }
function layer(){ const d = document.createElement('div'); d.className = 'flipl'; $('#flips').appendChild(d); return d; }
function staticCards(lay, slots, sp){ slots.forEach(j => { const q = CARDS[j], [w, h] = sizeOf(q), el = document.createElement('div'); el.className = 'card' + (j >= 4 ? ' r' : ''); el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = homography(w, h, q); el.innerHTML = cardHTML(albums[sp * 8 + j]); lay.appendChild(el); }); }
async function flip(dir, toSpread){
  if(busy || nSpreads() < 2 && toSpread === undefined) return;
  const target = toSpread !== undefined ? toSpread : (spread + dir + nSpreads()) % nSpreads();
  if(target === spread) return;
  busy = true; closeTracks(true); flash(dir > 0 ? '>>>' : '<<<', 2200);
  const v = dir > 0 ? V.next : V.prev, kf = dir > 0 ? FLIPS.next : FLIPS.prev, from = spread;
  /* capas: lo que queda quieto, lo que se destapa detrás de la hoja y la hoja misma (frente y dorso) */
  $('#flips').innerHTML = '';
  const still = layer(), under = layer(), leaf = layer();
  if(dir > 0){ staticCards(still, [0, 1, 2, 3], from); staticCards(under, [4, 5, 6, 7], target); }
  else { staticCards(still, [4, 5, 6, 7], from); staticCards(under, [0, 1, 2, 3], target); }
  const front = dir > 0 ? [4, 5, 6, 7].map(j => albums[from * 8 + j]) : [0, 1, 2, 3].map(j => albums[from * 8 + j]);
  const back = dir > 0 ? [0, 1, 2, 3].map(j => albums[target * 8 + j]) : [4, 5, 6, 7].map(j => albums[target * 8 + j]);
  const leafEls = [0, 1, 2, 3].map(() => { const el = document.createElement('div'); el.className = 'card'; leaf.appendChild(el); return el; });
  let side = null;
  const draw = () => {
    const t = v.currentTime || 0, xo = edgeAt(kf, t), right = xo >= HX, startSide = dir > 0, onFront = right === startSide;
    const au = Math.abs(right ? (xo - HX) / (1210 - HX) : (xo - HX) / (HX - 519));
    const qs = leafQuads(xo), list = onFront ? front : back, s = (onFront ? 'f' : 'b') + (right ? 'r' : 'l');
    if(s !== side){ side = s; leafEls.forEach((el, k) => { el.className = 'card' + (right ? ' r' : ''); el.innerHTML = cardHTML(list[k]); }); }
    leaf.style.opacity = au < .07 ? 0 : 1; leaf.style.filter = `brightness(${(.72 + .28 * au).toFixed(3)})`;
    leafEls.forEach((el, k) => { const [w, h] = sizeOf(right ? CARDS[4 + k] : CARDS[k]); el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = homography(w, h, qs[k]); });
    /* la hoja tapa: el lado destapado se recorta hasta su borde; el lado quieto, cuando la hoja pasa encima */
    if(dir > 0){ under.style.clipPath = right ? `inset(0 0 0 ${xo.toFixed(1)}px)` : 'none'; still.style.clipPath = right ? 'none' : `inset(0 ${(1920 - xo).toFixed(1)}px 0 0)`; }
    else { under.style.clipPath = right ? 'none' : `inset(0 ${(1920 - xo).toFixed(1)}px 0 0)`; still.style.clipPath = right ? `inset(0 0 0 ${xo.toFixed(1)}px)` : 'none'; }
    under.style.filter = `brightness(${(right === startSide ? .8 : .8 + .2 * au).toFixed(3)})`;
  };
  let raf = 0; const step = () => { draw(); raf = requestAnimationFrame(step); };
  draw(); $('#flips').classList.add('on'); $('#cards').classList.add('hide'); step();
  await playClip(v);
  cancelAnimationFrame(raf);
  spread = target; if(Math.floor(focus / 8) !== spread) focus = Math.min(albums.length - 1, spread * 8 + (focus % 8));
  busy = false; renderCards(); const cs = $('#cards'); cs.style.transition = 'none'; cs.classList.remove('hide'); void cs.offsetWidth;
  $('#flips').classList.remove('on'); $('#flips').innerHTML = ''; hideClip(v); renderLCD(); requestAnimationFrame(() => requestAnimationFrame(() => { cs.style.transition = ''; }));
}
function moveFocus(dx, dy){
  const j = focus - spread * 8, col = j >= 4 ? 1 : 0, row = j % 4;
  if(dy){ const nr = row + dy; if(nr < 0 || nr > 3) return; setFocus(spread * 8 + col * 4 + nr); return; }
  if(dx > 0){ if(col === 0 && albums[spread * 8 + 4 + row]) return setFocus(spread * 8 + 4 + row);
    if(col === 0 && albums[spread * 8 + 4]) return setFocus(spread * 8 + 4);
    focus = ((spread + 1) % nSpreads()) * 8 + row; if(!albums[focus]) focus = ((spread + 1) % nSpreads()) * 8; return flip(1); }
  if(dx < 0){ if(col === 1) return setFocus(spread * 8 + row);
    const ps = (spread - 1 + nSpreads()) % nSpreads(); focus = ps * 8 + 4 + row; if(!albums[focus]) focus = Math.min(albums.length - 1, ps * 8 + row); return flip(-1); }
}
function setFocus(i){ if(!albums[i]) return; focus = i; blip(); renderCards(); renderLCD(); }
async function openAlbum(i){
  if(!albums[i]) return;
  focus = i; openIdx = i; mode = 'tracks'; tracks = []; tFocus = 0;
  if(loaded && P.rec && P.rec.id === albums[i].id){ tracks = P.tracks; tFocus = P.idx; }
  renderCards();
  if(!tracks.length){ try{ tracks = albums[i].demo ? demoTracks(albums[i]) : await SP.tracks(albums[i]); }catch(e){ toast('No pude leer los temas: ' + e.message); closeTracks(); return; }
    if(openIdx !== i) return; renderCards(); }
  renderLCD();
}
function closeTracks(silent){ if(mode !== 'tracks') return; mode = 'browse'; openIdx = -1; if(!silent){ renderCards(); renderLCD(); } }

/* ---------- elegir y tocar ---------- */
async function choose(i, n){
  if(busy || !albums[i]) return;
  const a = albums[i];
  let list = (mode === 'tracks' && openIdx === i && tracks.length) ? tracks : null;
  if(!list){ try{ list = a.demo ? demoTracks(a) : await SP.tracks(a); }catch(e){ toast('No pude leer los temas: ' + e.message); return; } }
  n = Math.max(0, Math.min(list.length - 1, n));
  closeTracks(true); renderCards();
  if(loaded && P.rec && P.rec.id === a.id){ flash('PLAY ' + a.code + ' ' + String(n + 1).padStart(2, '0'), 3000); await play(n); ambForMusic(); renderCards(); return; }
  busy = true; renderCards();
  if(loaded){ await ejectDisc(true); }
  if(P.playing){ await pause(); }
  load(Object.assign({}, a), list, a.demo);
  const sel = a.code + ' ' + String(n + 1).padStart(2, '0');
  let started = false, shownLoad = false, shownPlay = false;
  lcdMsg = { t: sel, until: performance.now() + 60000 }; renderLCD();
  await playClip(V.load, t => {
    if(t > 5.2 && !shownLoad){ shownLoad = true; lcdMsg = { t: 'LOAD ' + a.code, until: performance.now() + 60000 }; renderLCD(); }
    if(t > 7.4 && !started){ started = true; play(n).then(() => { ambForMusic(); renderCards(); }); }
    if(t > 8.3 && !shownPlay){ shownPlay = true; lcdMsg = { t: 'PLAY ' + sel, until: performance.now() + 3500 }; renderLCD(); }
  });
  if(!started) await play(n);
  bg.src = IMG.playing; cdImg.src = a.img; cdEl.classList.add('on'); mech.classList.add('on'); loaded = true; hideClip(V.load);
  busy = false; ambForMusic(); renderCards(); renderLCD();
}
async function ejectDisc(keepBusy){
  if(!loaded || (busy && !keepBusy)) return;
  busy = true; cdEl.classList.remove('on'); mech.classList.remove('on'); flash('RETURN', 7000);
  if(P.playing || P.rec) await stop();
  await playClip(V.eject); bg.src = IMG.idle; hideClip(V.eject); loaded = false; lcdMsg = null;
  if(!keepBusy){ busy = false; ambient(.5, 2500); renderCards(); renderLCD(); }
}
P.onChange = () => { if(scene !== 'jukebox') return; cdEl.classList.toggle('spin', P.playing); if(mode === 'tracks') renderPage(); renderLCD(); };
P.onToast = (t, ms) => toast(t, ms);
P.onEnd = () => { flash('FIN', 3500); ambient(.5, 3000); setTimeout(() => { if(!P.playing && loaded && P.ended) ejectDisc(); }, 4000); };
P.onNeedDevice = () => openPanel('devices');

/* ---------- códigos numéricos, como en una rocola ---------- */
let codeNav = Promise.resolve();
function digit(d){
  key(); clearTimeout(bufT); buf += d;
  if(buf.length === 4){ const i = albums.findIndex(a => a.code === buf); if(i < 0){ flash('NO EXISTE', 1800); buf = ''; renderLCD(); return; }
    const s = Math.floor(i / 8); codeNav = (s !== spread ? flip(s > spread ? 1 : -1, s) : Promise.resolve()).then(() => openAlbum(i)); }
  if(buf.length === 6){ const i = albums.findIndex(a => a.code === buf.slice(0, 4)), n = parseInt(buf.slice(4), 10) - 1; buf = ''; if(i >= 0) codeNav.then(() => choose(i, n)); return; }
  renderLCD(); bufT = setTimeout(() => { if(buf.length === 4){ const i = albums.findIndex(a => a.code === buf); buf = ''; if(i >= 0) codeNav.then(() => choose(i, 0)); } else buf = ''; renderLCD(); }, 4500);
}

/* ---------- teclado y control remoto ---------- */
const K = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 32: 'pp', 27: 'back', 8: 'back', 461: 'back', 10009: 'back', 415: 'play', 19: 'pause', 179: 'pp', 413: 'stop', 178: 'stop', 417: 'nextT', 176: 'nextT', 412: 'prevT', 177: 'prevT', 33: 'pgPrev', 34: 'pgNext', 427: 'pgNext', 428: 'pgPrev' };
document.addEventListener('keydown', e => {
  hud(true);
  let k = K[e.keyCode] || ({ MediaPlayPause: 'pp', MediaTrackNext: 'nextT', MediaTrackPrevious: 'prevT', MediaStop: 'stop' })[e.key];
  const ch = (e.key || '').toLowerCase();
  if(!$('#panel').hidden){ return panelKey(e, k); }
  if(scene === 'landing'){ if(k === 'up' || k === 'down' || k === 'left' || k === 'right'){ const bs = [...land.querySelectorAll('button')], i = bs.indexOf(document.activeElement); (bs[(i + 1) % bs.length] || bs[0]).focus(); e.preventDefault(); } return; }
  if(scene === 'intro'){ e.preventDefault(); if(performance.now() - introAt < 1200) return; if(k === 'ok' || k === 'back' || ch === ' ') skipRes(); else $('#skip').classList.add('show'); return; }
  if(scene !== 'jukebox') return;
  if(/^[0-9]$/.test(e.key)){ e.preventDefault(); return digit(e.key); }
  if(ch === 's'){ e.preventDefault(); return openPanel(); }
  if(ch === 'e'){ e.preventDefault(); return openPanel('devices'); }
  if(ch === 'l'){ e.preventDefault(); return showLog(); }
  if(ch === 'h' || ch === '?'){ e.preventDefault(); return $('#help').classList.toggle('show'); }
  if(ch === 'x') k = 'stop';
  if(ch === 'n') k = 'nextT'; if(ch === 'b') k = 'prevT'; if(ch === 'p') k = 'pp';
  if(!k) return; e.preventDefault();
  if(k === 'pp'){ return P.playing ? pause() : (loaded && resume()); }
  if(k === 'play'){ return loaded && resume(); }
  if(k === 'pause'){ return pause(); }
  if(k === 'stop'){ return ejectDisc(); }
  if(k === 'nextT'){ if(loaded && P.idx < P.tracks.length - 1){ flash('PLAY ' + P.rec.code + ' ' + String(P.idx + 2).padStart(2, '0')); return play(P.idx + 1); } return; }
  if(k === 'prevT'){ if(loaded){ const n = P.cur() > 4000 ? P.idx : Math.max(0, P.idx - 1); flash('PLAY ' + P.rec.code + ' ' + String(n + 1).padStart(2, '0')); return play(n); } return; }
  if(k === 'pgNext') return flip(1);
  if(k === 'pgPrev') return flip(-1);
  if(busy) return;
  if(mode === 'tracks'){
    if(k === 'up'){ tFocus = Math.max(0, tFocus - 1); blip(); renderPage(); renderLCD(); }
    else if(k === 'down'){ tFocus = Math.min(tracks.length - 1, tFocus + 1); blip(); renderPage(); renderLCD(); }
    else if(k === 'ok'){ if(tracks.length){ key(); choose(openIdx, tFocus); } }
    else if(k === 'back' || k === 'left' || k === 'right'){ closeTracks(); }
    return;
  }
  if(k === 'up') moveFocus(0, -1); else if(k === 'down') moveFocus(0, 1); else if(k === 'left') moveFocus(-1, 0); else if(k === 'right') moveFocus(1, 0);
  else if(k === 'ok'){ key(); openAlbum(focus); }
  else if(k === 'back'){ $('#help').classList.toggle('show'); }
});

/* ---------- puntero (mouse o Magic Remote) ---------- */
stage.addEventListener('click', e => {
  hud(true);
  if(scene === 'intro'){ if(performance.now() - introAt > 1200) skipRes(); return; }
  if(scene !== 'jukebox') return;
  const kb = e.target.closest('.kb'); if(kb){ const k = kb.dataset.k; if(k === 'next') return flip(1); if(k === 'prev') return flip(-1); return digit(k); }
  if(busy) return;
  const li = e.target.closest('.page li[data-n]'); if(li){ key(); return choose(openIdx, +li.dataset.n); }
  const c = e.target.closest('.card'); if(c){ const i = spread * 8 + +c.dataset.j; if(!albums[i]) return; if(mode === 'tracks' && openIdx === i) return closeTracks(); key(); return openAlbum(i); }
  if(e.target.closest('#lcdbox')){ return P.playing ? pause() : (loaded && resume()); }
  if(e.target.closest('#slot')){ coin(); return; }
  if(mode === 'tracks' && !e.target.closest('.page')) closeTracks();
});
stage.addEventListener('wheel', e => { if(scene === 'jukebox' && mode === 'browse' && Math.abs(e.deltaY) > 30) flip(e.deltaY > 0 ? 1 : -1); }, { passive: true });

/* ---------- barra superior, ayuda y avisos ---------- */
let hudT = 0;
function hud(show){
  if(scene !== 'jukebox') return;
  const h = $('#hud'); h.innerHTML = `<button id="h-sp" class="chip${SP.connected ? '' : ' pri'}">${SP.connected ? 'Spotify · ' + escH(SP.me || 'conectado') : 'Conectar Spotify para ver tus álbumes'}</button>` +
    (SP.connected ? `<button id="h-dev" class="chip">Suena en: ${escH(P.devName || LS.get('devName', '') || 'elegir')}</button>` : '<span class="chip ghost">Discos de muestra</span>') + `<span class="hint">H ayuda</span>`;
  $('#h-sp').onclick = () => openPanel(); const d = $('#h-dev'); if(d) d.onclick = () => openPanel('devices');
  /* sin Spotify la barra queda fija, para que se vea cómo conectar */
  h.classList.add('show'); clearTimeout(hudT); if(SP.connected) hudT = setTimeout(() => h.classList.remove('show'), 6000);
}
document.addEventListener('mousemove', () => { if(scene === 'jukebox' && !$('#hud').classList.contains('show')) hud(true); });
let toastT = 0;
function toast(t, ms = 4000){ const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms); }
function showLog(){ const el = $('#log'); if(!el.hidden){ el.hidden = true; return; } el.textContent = 'La Tocata v' + VERSION + (isTV ? ' (TV)' : '') + '\n' + LOG.join('\n'); el.hidden = false; }
$('#log').onclick = () => { $('#log').hidden = true; };

/* ---------- panel de Spotify y equipos ---------- */
const panel = $('#panel');
async function openPanel(view){
  hud(true); panel.hidden = false;
  if(view === 'devices'){
    panel.innerHTML = `<div class="box"><h2>¿Dónde suena?</h2><p>Elige el equipo. Si tu Alexa o el TV no aparecen, ábreles Spotify una vez (por ejemplo: "Alexa, pon Spotify") y toca Actualizar.</p><div class="list" id="p-list"><p class="muted">Buscando equipos…</p></div><div class="row"><button class="btn pf" id="p-ref">Actualizar</button><button class="btn pf" id="p-x">Cerrar</button></div></div>`;
    $('#p-x').onclick = closePanel; $('#p-ref').onclick = () => openPanel('devices');
    const list = SP.connected ? await devices() : [];
    if(panel.hidden) return;
    $('#p-list').innerHTML = list.length ? list.map(d => `<button class="btn dev pf${d.id === P.dev ? ' sel' : ''}" data-id="${escH(d.id)}">${escH(d.id === SDK.id ? 'Este computador' : d.name)}<small>${escH(d.type || '')}${d.is_active ? ' · activo' : ''}</small></button>`).join('') : '<p class="muted">No encontré equipos con Spotify abierto.</p>';
    panel.querySelectorAll('.dev').forEach(b => { b.onclick = async () => { const d = list.find(x => x.id === b.dataset.id); setDevice(d); toast('Suena en ' + P.devName); closePanel();
      if(loaded && P.rec){ try{ await SP.transfer(d.id, P.playing); }catch(e){} } hud(true); }; });
    focusFirst(); return;
  }
  const askCid = view === 'cid' || !SP.ownCid;
  if(SP.connected && view !== 'cid'){
    panel.innerHTML = `<div class="box"><h2>Spotify</h2><p>Conectado como <b>${escH(SP.me || 'tu cuenta')}</b>.</p><p class="muted">Suena en: ${escH(P.devName || LS.get('devName', '') || 'sin elegir')}</p>
      <div class="row"><button class="btn pf pri" id="p-dev">Elegir dónde suena</button><button class="btn pf" id="p-cfg">Configurar Spotify</button><button class="btn pf" id="p-out">Desconectar</button><button class="btn pf" id="p-x">Cerrar</button></div><p class="dbg">La Tocata v${VERSION}</p></div>`;
    $('#p-dev').onclick = () => openPanel('devices'); $('#p-cfg').onclick = () => openPanel('cid');
    $('#p-out').onclick = () => { SP.logout(); LS.del('dev'); location.replace(SP.redirect()); };
  } else if(askCid){
    panel.innerHTML = `<div class="box"><h2>Configurar Spotify</h2><p>Pega el Client ID de tu app de Spotify (developer.spotify.com). En esa app debe estar agregada esta Redirect URI:</p><code>${escH(SP.redirect())}</code>
      <input id="p-cidv" class="pf" placeholder="Client ID" autocomplete="off" spellcheck="false" value="${escH(SP.ownCid || SP.cid)}">
      <div class="row"><button class="btn pf pri" id="p-go">Conectar Spotify</button><button class="btn pf" id="p-x">Cerrar</button></div><p class="dbg">La Tocata v${VERSION}</p></div>`;
    $('#p-go').onclick = async () => { const v = $('#p-cidv').value.trim(); if(!v){ toast('Falta el Client ID'); return; } SP.setCid(v); try{ await SP.login(); }catch(e){ toast(e.message); } };
  } else {
    panel.innerHTML = `<div class="box"><h2>Spotify</h2><p>Conecta tu cuenta para llenar la rocola con tus álbumes. Necesitas Spotify Premium.</p>
      <div class="row"><button class="btn pf pri" id="p-go">Conectar Spotify</button><button class="btn pf" id="p-cfg">Configurar Spotify</button><button class="btn pf" id="p-x">Cerrar</button></div><p class="dbg">Client ID …${escH(SP.ownCid.slice(-6))} · La Tocata v${VERSION}</p></div>`;
    $('#p-go').onclick = async () => { try{ await SP.login(); }catch(e){ toast(e.message); } }; $('#p-cfg').onclick = () => openPanel('cid');
  }
  $('#p-x').onclick = closePanel; focusFirst();
}
function focusFirst(){ const f = panel.querySelector('.pf'); if(f) f.focus(); }
function closePanel(){ panel.hidden = true; panel.innerHTML = ''; }
function panelKey(e, k){
  const fs = [...panel.querySelectorAll('.pf')], i = fs.indexOf(document.activeElement);
  if(k === 'back' && !(e.keyCode === 8 && document.activeElement.tagName === 'INPUT')){ e.preventDefault(); return closePanel(); }
  if(document.activeElement.tagName === 'INPUT' && (k === 'left' || k === 'right' || e.keyCode === 8 || (e.key && e.key.length === 1))) return;
  if(k === 'down' || k === 'right'){ e.preventDefault(); (fs[i + 1] || fs[0]).focus(); }
  else if(k === 'up' || k === 'left'){ e.preventDefault(); (fs[i - 1] || fs[fs.length - 1]).focus(); }
}

/* ---------- bucle ---------- */
function loop(){ requestAnimationFrame(loop); tick(); renderLCD(); }

/* ---------- inicio ---------- */
async function start(){
  window.__tocata = { version: VERSION, get scene(){ return scene; }, get albums(){ return albums; }, P, choose, flip, openAlbum, ejectDisc };
  const r = await SP.handleRedirect();
  loop();
  if(r) log('vuelta desde Spotify: ' + r);
  if(r){ LS.set('visto', true); await arrive(true); if(r !== 'ok'){ const er = LS.get('lastErr', ''); log('error de conexión: ' + er); toast('No se pudo conectar Spotify' + (er ? ': ' + er : ''), 8000); } if(r === 'ok' && !SDK_OK) setTimeout(() => openPanel('devices'), 1500); return; }
  showLanding();
}
start();
