/* La Tocata · el tocadiscos: disco con la carátula, surcos por tema y brazo que elige la pista */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SP, SDK, LS } from './spotify.js';

const CSS = `
#deck{position:fixed;inset:0;z-index:7;background:#0b0806;color:#f4ede4;opacity:0;pointer-events:none;transition:opacity .6s}
#deck.on{opacity:1;pointer-events:auto}
#dk-c{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.dk-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(12px,env(safe-area-inset-top)) 14px 10px;background:linear-gradient(#000c,#0000)}
.dk-ttl{min-width:0;flex:1}.dk-ttl b{display:block;font:400 clamp(18px,2.8vh,26px)/1.15 "Abril Fatface",serif;color:#f6dfa4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk-ttl span{display:block;font-size:14px;color:#b9b0a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-btn{min-height:44px;min-width:44px;padding:0 14px;border-radius:99px;border:1px solid #ffffff2e;background:#00000059;color:#f4ede4;font:500 14px "DM Sans",sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.dk-btn:focus-visible{outline:2px solid #ff3d7a;outline-offset:3px}.dk-btn svg{width:20px;height:20px;flex:none}
#dk-dev{max-width:44vw}#dk-dev span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dk-bot{position:absolute;left:0;right:0;bottom:0;padding:24px 14px max(16px,env(safe-area-inset-bottom));display:grid;justify-items:center;gap:12px;background:linear-gradient(#0000,#000d 45%)}
.dk-lcd{display:flex;gap:14px;align-items:baseline;width:min(560px,100%);padding:8px 16px;border-radius:6px;background:#06140c;border:1px solid #1f3a28;box-shadow:inset 0 0 18px #000,0 0 0 3px #111;font:400 26px/1 "VT323",ui-monospace,monospace;color:#7dff9b;text-shadow:0 0 8px #3dff7a99;overflow:hidden}
.dk-lcd #dk-t{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-ctl{display:flex;gap:14px;align-items:center}
.dk-ctl .big{width:64px;height:64px;border-radius:50%;background:#ff3d7a;border:0;color:#fff;box-shadow:0 0 26px #ff3d7a66}
.dk-ctl .big svg{width:28px;height:28px}
.dk-hint{font-size:13px;color:#a89e94;text-align:center}
.dk-modal[hidden]{display:none}
.dk-modal{position:absolute;inset:0;display:grid;place-items:center;background:#000a;padding:16px}
.dk-modal>div{width:min(420px,100%);background:#15100d;border:1px solid #ffffff26;border-radius:16px;padding:18px;display:grid;gap:10px}
.dk-modal h4{margin:0;font:400 26px "Abril Fatface",serif;color:#f6dfa4}.dk-modal p{margin:0;color:#b9b0a6;font-size:14.5px}
.dk-modal button.dv{min-height:52px;text-align:left;padding:0 14px;border-radius:10px;border:1px solid #ffffff1f;background:#ffffff0a;color:#f4ede4;font:500 16px "DM Sans",sans-serif;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px}
.dk-modal button.dv small{color:#8f857b;font-size:12.5px}.dk-modal button.dv[aria-current=true]{border-color:#1db954}
.dk-modal button.dv:focus-visible{outline:2px solid #ff3d7a}
.dk-toast{position:absolute;left:50%;top:84px;transform:translateX(-50%);max-width:calc(100% - 32px);padding:10px 16px;border-radius:12px;background:#000c;border:1px solid #ffffff26;font-size:14.5px;opacity:0;transition:opacity .4s;pointer-events:none;text-align:center}
.dk-toast.on{opacity:1}
`;
const IC = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zM9.5 12 18 6v12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z"/></svg>',
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="12" cy="14" r="3.2"/><circle cx="12" cy="7" r=".8" fill="currentColor"/></svg>'
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const R = Math.random, rnd = (a, b) => a + (b - a) * R();
function cv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

/* geometría del tocadiscos (metros) */
const C = new THREE.Vector3(-0.05, 0, 0.01);      // centro del plato
const P = new THREE.Vector3(0.152, 0, -0.105);    // pivote del brazo
const L = 0.23, ARM_H = 0.058, TOP = 0.0245;      // largo efectivo, altura del brazo, superficie del disco
const R_OUT = 0.146, R_IN = 0.062, R_DISC = 0.1515, R_LABEL = 0.05;
const YAW_REST = 0.03;
const radAt = yaw => Math.hypot(P.x + L * Math.sin(yaw) - C.x, P.z + L * Math.cos(yaw) - C.z);
function yawFor(r){ let a = -1.02, b = 0.1; for(let i = 0; i < 40; i++){ const m = (a + b) / 2; if(radAt(m) > r) b = m; else a = m; } return (a + b) / 2; }
const YAW_MIN = yawFor(0.052);

let hooks, root, renderer, scene, camera, composer, built = false, on = false, raf = null;
let platter, disc, discMat, armYaw, armLift, sleeve, sleeveMat, startBtn, ledMat, strobeLight;
const st = { rec: null, tracks: [], idx: 0, pos: 0, baseAt: 0, playing: false, demo: false, dev: null, bands: [], other: false };
const arm = { yaw: YAW_REST, target: YAW_REST, lift: 1, liftT: 1, drag: false, busy: false };
let omega = 0, lastPoll = 0, lcdKey = '';

export function initDeck(h){
  hooks = h;
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  root = document.createElement('section'); root.id = 'deck'; root.setAttribute('aria-label', 'Tocadiscos');
  root.innerHTML = `<canvas id="dk-c"></canvas>
  <div class="dk-top"><button class="dk-btn" id="dk-back" aria-label="Volver a la batea">${IC.back}</button><div class="dk-ttl"><b id="dk-name"></b><span id="dk-art"></span></div><button class="dk-btn" id="dk-dev" aria-label="Elegir dónde suena">${IC.spk}<span id="dk-devn">Elegir equipo</span></button></div>
  <div class="dk-toast" id="dk-toast"></div>
  <div class="dk-bot"><div class="dk-lcd" aria-live="polite"><span id="dk-n">--</span><span id="dk-t">Pon la aguja en un surco</span><span id="dk-tm">0:00</span></div>
    <div class="dk-ctl"><button class="dk-btn" id="dk-prev" aria-label="Tema anterior">${IC.prev}</button><button class="dk-btn big" id="dk-play" aria-label="Tocar">${IC.play}</button><button class="dk-btn" id="dk-next" aria-label="Tema siguiente">${IC.next}</button></div>
    <div class="dk-hint" id="dk-hint">Arrastra el brazo o toca un surco para elegir el tema</div></div>
  <div class="dk-modal" id="dk-devs" hidden></div>`;
  document.body.appendChild(root);
  root.querySelector('#dk-back').onclick = () => hooks.onBack();
  root.querySelector('#dk-play').onclick = () => { SDK.activate(); hooks.audio && hooks.audio(); toggle(); };
  root.querySelector('#dk-prev').onclick = () => { SDK.activate(); step(-1); };
  root.querySelector('#dk-next').onclick = () => { SDK.activate(); step(1); };
  root.querySelector('#dk-dev').onclick = () => pickDevice(true);
  addEventListener('keydown', e => { if(!on || !root.querySelector('#dk-devs').hidden) return; const k = e.key;
    if(document.activeElement && document.activeElement.tagName === 'BUTTON' && (k === 'Enter' || k === ' ')) return;
    if(k === 'ArrowRight'){ e.preventDefault(); step(1); } else if(k === 'ArrowLeft'){ e.preventDefault(); step(-1); }
    else if(k === 'Enter' || k === ' ' || k === 'MediaPlayPause'){ e.preventDefault(); toggle(); }
    else if(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(k)){ e.preventDefault(); hooks.onBack(); } });
  SDK.onState = s => { if(!s || !st.tracks.length) return; const i = st.tracks.findIndex(t => t.uri === (s.track_window && s.track_window.current_track && s.track_window.current_track.uri));
    if(i >= 0){ st.idx = i; st.pos = s.position; st.baseAt = performance.now(); setPlaying(!s.paused); st.other = false; } };
}

/* ---------- texturas ---------- */
function brushed(){ const [c, x] = cv(1024, 1024); x.fillStyle = '#b4b6b8'; x.fillRect(0, 0, 1024, 1024);
  for(let i = 0; i < 2600; i++){ const y = R() * 1024, g = 150 + R() * 90 | 0; x.strokeStyle = `rgba(${g},${g},${g + 4},${rnd(.08, .3)})`; x.lineWidth = rnd(.5, 1.6); x.beginPath(); const x0 = R() * 1024; x.moveTo(x0 - 300, y); x.lineTo(x0 + rnd(100, 700), y); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function woodTable(){ const [c, x] = cv(1024, 1024); x.fillStyle = '#2a170d'; x.fillRect(0, 0, 1024, 1024);
  for(let i = 0; i < 260; i++){ const y = R() * 1024; x.strokeStyle = `rgba(${R() < .5 ? '0,0,0' : '120,70,35'},${rnd(.06, .22)})`; x.lineWidth = rnd(.8, 4); x.beginPath(); x.moveTo(0, y); for(let t = 0; t <= 1024; t += 32) x.lineTo(t, y + Math.sin(t * .006 + i) * 6); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; }
function strobe(){ const [c, x] = cv(2048, 64); x.fillStyle = '#9ea2a6'; x.fillRect(0, 0, 2048, 64);
  [[180, 10], [183, 24], [186, 38], [189, 52]].forEach(([n, y]) => { for(let i = 0; i < n; i++){ x.fillStyle = '#e8eaec'; x.beginPath(); x.arc((i + .5) * 2048 / n, y, 3.2, 0, 7); x.fill(); x.fillStyle = '#55595d'; x.beginPath(); x.arc((i + .5) * 2048 / n + .9, y + .9, 2.2, 0, 7); x.fill(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function anisoMap(){ const S = 256, [c, x] = cv(S, S), im = x.createImageData(S, S), d = im.data;
  for(let j = 0; j < S; j++) for(let i = 0; i < S; i++){ const u = (i + .5) / S - .5, v = .5 - (j + .5) / S, r = Math.hypot(u, v), k = (j * S + i) * 4, tx = -v / (r || 1), ty = u / (r || 1);
    d[k] = (tx * .5 + .5) * 255; d[k + 1] = (ty * .5 + .5) * 255; d[k + 2] = r > R_LABEL / R_DISC / 2 * 1.02 ? 255 : 0; d[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); return t; }
function bandsFor(tracks){ /* radios de cada tema según su duración */
  const tot = tracks.reduce((a, t) => a + t.ms, 0) || 1, gap = .0016, usable = (R_OUT - R_IN) - gap * (tracks.length - 1);
  let r = R_OUT; return tracks.map(t => { const w = usable * t.ms / tot, b = { r0: r, r1: r - w }; r -= w + gap; return b; }); }
function recordCanvas(bands, img, name, hue){
  const S = 2048, H = S / 2, k = H / R_DISC, [c, x] = cv(S, S);
  x.fillStyle = '#050505'; x.beginPath(); x.arc(H, H, H, 0, 7); x.fill();
  for(let r = R_IN * k - 18; r < R_OUT * k + 2; r += 1.15){ x.strokeStyle = `rgba(255,255,255,${rnd(.018, .07)})`; x.lineWidth = .8; x.beginPath(); x.arc(H, H, r, 0, 7); x.stroke(); }
  for(let i = 1; i < bands.length; i++){ const r = (bands[i - 1].r1 + bands[i].r0) / 2 * k; x.strokeStyle = '#000'; x.lineWidth = .0016 * k; x.beginPath(); x.arc(H, H, r, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 1.2; x.beginPath(); x.arc(H, H, r + .0007 * k, 0, 7); x.stroke(); }
  x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 2; x.beginPath(); x.arc(H, H, (R_OUT + .002) * k, 0, 7); x.stroke();
  x.save(); x.beginPath(); x.arc(H, H, R_LABEL * k, 0, 7); x.clip();
  if(img){ x.drawImage(img, H - R_LABEL * k, H - R_LABEL * k, 2 * R_LABEL * k, 2 * R_LABEL * k); }
  else { x.fillStyle = `hsl(${hue},55%,42%)`; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; x.font = '600 40px Oswald,sans-serif'; x.textAlign = 'center'; x.fillText((name || '').slice(0, 26), H, H - 70); }
  const g = x.createRadialGradient(H, H, 0, H, H, R_LABEL * k); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.restore();
  x.fillStyle = '#ddd'; x.beginPath(); x.arc(H, H, 10, 0, 7); x.fill();
  return c;
}
function loadImg(url){ return new Promise(res => { if(!url) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = url; setTimeout(() => res(null), 7000); }); }

/* ---------- escena ---------- */
function build(){
  built = true;
  const canvas = root.querySelector('#dk-c');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0806);
  camera = new THREE.PerspectiveCamera(32, 1, .01, 20);
  { const es = new THREE.Scene(); es.background = new THREE.Color(0x120c08);
    const add = (col, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); es.add(m); };
    add(0xffe2c0, 2.2, 1.6, .5, [-.8, 1.6, .6]); add(0xffffff, 1.4, .6, 2, [1.2, 1.4, -.4]); add(0xff8a5c, 1.5, 2, .6, [0, .8, -1.6]); add(0x7aa0ff, .8, 1, 1, [1.4, .5, 1.2]);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .02).texture; pm.dispose(); }
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: brushed(), metalness: .92, roughness: .32, clearcoat: .3, clearcoatRoughness: .4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .55, metalness: .2 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe8eaec, metalness: 1, roughness: .12 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: .9 });
  const add = (geo, mat, x, y, z, parent = scene, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; parent.add(m); return m; };
  /* mesa */
  const tb = add(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ map: woodTable(), roughness: .5, envMapIntensity: .6 }), 0, -0.165, 0); tb.rotation.x = -Math.PI / 2; tb.castShadow = false;
  /* cuerpo */
  add(new THREE.BoxGeometry(.453, .04, .353), metal, 0, -.02, 0);
  add(new THREE.BoxGeometry(.449, .11, .349), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .6 }), 0, -.095, 0);
  for(const [x, z] of [[-.19, -.14], [.19, -.14], [-.19, .14], [.19, .14]]) add(new THREE.CylinderGeometry(.03, .034, .02, 32), rubber, x, -.155, z);
  /* plato */
  platter = new THREE.Group(); platter.position.copy(C); scene.add(platter);
  add(new THREE.CylinderGeometry(.166, .166, .02, 96, 1), [new THREE.MeshStandardMaterial({ map: strobe(), metalness: .9, roughness: .3 }), chrome, chrome], 0, .011, 0, platter);
  add(new THREE.CylinderGeometry(.151, .151, .002, 96), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 1 }), 0, .022, 0, platter);
  discMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .38, metalness: 0, clearcoat: .55, clearcoatRoughness: .25, anisotropy: .7, anisotropyMap: anisoMap(), envMapIntensity: .7 });
  disc = add(new THREE.CylinderGeometry(R_DISC, R_DISC, .0015, 128), [new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .3 }), discMat, discMat], 0, TOP - .00075, 0, platter);
  add(new THREE.CylinderGeometry(.0036, .0036, .02, 16), chrome, 0, .03, 0, platter);
  /* luz estroboscópica y botones */
  add(new THREE.CylinderGeometry(.018, .018, .012, 24), dark, -.205, .006, .155);
  strobeLight = add(new THREE.SphereGeometry(.007, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .25, .2) }), -.205, .014, .155);
  startBtn = add(new THREE.BoxGeometry(.05, .008, .03), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: .5, roughness: .4 }), -.17, .004, .13);
  for(const [x, t] of [[-.115, '33'], [-.08, '45']]) add(new THREE.BoxGeometry(.028, .006, .018), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: .5, roughness: .4 }), x, .003, .14);
  ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, .05, .05) });
  add(new THREE.SphereGeometry(.002, 8, 6), ledMat, -.115, .0075, .128); add(new THREE.SphereGeometry(.002, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .05, .05) }), -.08, .0075, .128);
  add(new THREE.BoxGeometry(.012, .002, .11), new THREE.MeshStandardMaterial({ color: 0x050505 }), .195, .001, .1);
  add(new THREE.BoxGeometry(.03, .012, .016), dark, .195, .007, .1);
  /* grabado del logo */
  { const [c, x] = cv(512, 96); x.font = '600 52px Oswald,sans-serif'; x.fillStyle = '#2a2a2a'; x.fillText('LA TOCATA', 6, 62); x.font = '22px "DM Sans",sans-serif'; x.fillText('DIRECT DRIVE · QUARTZ', 8, 88);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = add(new THREE.PlaneGeometry(.12, .0225), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .7 }), .118, .0005, .155, scene, false); m.rotation.x = -Math.PI / 2; }
  /* base del brazo */
  add(new THREE.CylinderGeometry(.034, .036, .012, 48), metal, P.x, .006, P.z);
  add(new THREE.CylinderGeometry(.026, .026, .02, 48), dark, P.x, .022, P.z);
  add(new THREE.CylinderGeometry(.012, .012, .01, 24), chrome, P.x + .045, .005, P.z - .01);
  /* apoya brazo */
  const restZ = P.z + .15; add(new THREE.CylinderGeometry(.004, .004, .05, 12), chrome, P.x + .004, .025, restZ); add(new THREE.BoxGeometry(.014, .006, .01), dark, P.x + .004, .052, restZ);
  /* brazo */
  armYaw = new THREE.Group(); armYaw.position.set(P.x, ARM_H, P.z); scene.add(armYaw);
  armLift = new THREE.Group(); armYaw.add(armLift);
  add(new THREE.CylinderGeometry(.016, .016, .028, 32), chrome, 0, -.012, 0, armYaw);
  const tube = add(new THREE.CylinderGeometry(.0045, .0045, .2, 16), chrome, 0, 0, .1, armLift); tube.rotation.x = Math.PI / 2;
  const stub = add(new THREE.CylinderGeometry(.006, .006, .07, 16), chrome, 0, 0, -.035, armLift); stub.rotation.x = Math.PI / 2;
  const cw = add(new THREE.CylinderGeometry(.02, .02, .032, 40), new THREE.MeshPhysicalMaterial({ color: 0x1b1b1b, metalness: .6, roughness: .35, clearcoat: .5 }), 0, 0, -.06, armLift); cw.rotation.x = Math.PI / 2;
  const hs = new THREE.Group(); hs.position.set(0, -.008, .2); hs.rotation.y = -.38; armLift.add(hs);
  add(new THREE.BoxGeometry(.018, .004, .045), new THREE.MeshStandardMaterial({ color: 0x151515, metalness: .6, roughness: .3 }), 0, 0, .012, hs);
  add(new THREE.BoxGeometry(.014, .016, .02), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: .4 }), 0, -.01, .022, hs);
  add(new THREE.BoxGeometry(.002, .002, .012), chrome, .012, .002, .03, hs);
  const stylus = add(new THREE.CylinderGeometry(.0006, .0002, .008, 6), chrome, 0, -.02, .028, hs);
  armLift.userData.tip = stylus;
  /* funda del disco */
  sleeveMat = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: .8, envMapIntensity: .3 });
  sleeve = add(new THREE.BoxGeometry(.314, .003, .314), [new THREE.MeshStandardMaterial({ color: 0xd8d0c0 }), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 }), sleeveMat, new THREE.MeshStandardMaterial({ color: 0xd8d0c0 }), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 }), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 })], -.43, -.1635, .02);
  sleeve.rotation.y = .12;
  /* luces */
  const key = new THREE.SpotLight(0xffe2b8, 9, 3, .55, .8, 1.5); key.position.set(-.35, .95, .35); key.target.position.copy(C); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0002; key.shadow.camera.near = .3; key.shadow.camera.far = 2; scene.add(key, key.target);
  const rim = new THREE.PointLight(0x9fb8ff, 1.5, 3, 2); rim.position.set(.5, .35, -.6); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x3a3040, 0x140c06, .5));
  composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .12, .3, 1)); composer.addPass(new OutputPass());
  frame(); addEventListener('resize', () => on && frame());
  input(canvas);
}
function frame(){
  const w = innerWidth, h = innerHeight, a = w / h; camera.aspect = a;
  const wide = a > 1.15; sleeve.visible = wide;
  const tgt = new THREE.Vector3(wide ? -.085 : -.005, -.02, wide ? .03 : .045);
  const halfW = wide ? .5 : .25, halfH = wide ? .26 : .27, f = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let d = Math.max(halfH / f, halfW / (f * a)) * (wide ? 1.05 : 1.12);
  const el = THREE.MathUtils.degToRad(wide ? 54 : 66);
  camera.position.set(tgt.x, tgt.y + Math.sin(el) * d, tgt.z + Math.cos(el) * d); camera.lookAt(tgt); camera.updateProjectionMatrix();
  renderer.setSize(w, h, false); composer.setSize(w, h);
}

/* ---------- interacción con el brazo ---------- */
function input(canvas){
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), hit = new THREE.Vector3();
  let down = null, moved = false;
  const at = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; };
  canvas.addEventListener('pointerdown', e => { if(arm.busy) return; const q = at(e); if(!q) return; down = { x: e.clientX, y: e.clientY, q }; moved = false; canvas.setPointerCapture(e.pointerId); SDK.activate(); hooks.audio && hooks.audio(); });
  canvas.addEventListener('pointermove', e => { if(!down) return; if(!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return;
    const q = at(e); if(!q) return; if(!moved){ moved = true; arm.drag = true; arm.liftT = 1; }
    arm.target = THREE.MathUtils.clamp(Math.atan2(q.x - P.x, q.z - P.z), YAW_MIN, YAW_REST + .05); });
  const end = e => { if(!down) return; const q = down.q; down = null;
    if(moved){ arm.drag = false; const r = radAt(arm.target);
      if(r <= R_OUT + .003 && r >= R_IN - .004) dropAtRadius(Math.min(r, R_OUT)); else toRest(); return; }
    const rr = Math.hypot(q.x - C.x, q.z - C.z);
    if(rr <= R_OUT + .004 && rr >= R_IN - .006) cueTo(Math.min(rr, R_OUT));
    else if(Math.abs(q.x - startBtn.position.x) < .04 && Math.abs(q.z - startBtn.position.z) < .03) toggle(); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', () => { down = null; arm.drag = false; });
}
function locate(r){ for(let i = 0; i < st.bands.length; i++){ const b = st.bands[i]; if(r <= b.r0 + .0008 && r >= b.r1 - .0008) return { i, f: THREE.MathUtils.clamp((b.r0 - r) / (b.r0 - b.r1), 0, .98) }; if(r > b.r0) return { i, f: 0 }; } return { i: st.bands.length - 1, f: .98 }; }
function radiusFor(i, f){ const b = st.bands[i]; return b ? b.r0 - (b.r0 - b.r1) * f : R_OUT; }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function cueTo(r){ if(!st.tracks.length || arm.busy) return; arm.busy = true; arm.liftT = 1; await wait(260); arm.target = yawFor(r); await wait(650); arm.busy = false; dropAtRadius(r); }
async function dropAtRadius(r){ const { i, f } = locate(r); arm.target = yawFor(r); arm.liftT = 0; hooks.sfx && hooks.sfx('drop'); await wait(380); startTrack(i, Math.round(st.tracks[i].ms * f)); }
async function toRest(){ arm.liftT = 1; await wait(200); arm.target = YAW_REST; if(st.playing){ await pausePlayback(); } await wait(600); arm.liftT = 1; }
async function step(n){ if(!st.tracks.length) return; const i = THREE.MathUtils.clamp((arm.lift > .5 && !st.playing ? st.idx : st.idx) + n, 0, st.tracks.length - 1);
  if(!st.playing && arm.yaw > YAW_REST - .05){ st.idx = i; arm.liftT = 1; arm.target = yawFor(radiusFor(i, 0)); showLcd(true); return; }
  cueTo(radiusFor(i, 0) - .0002); }
async function toggle(){ if(!st.tracks.length) return;
  if(st.playing) return pausePlayback();
  if(arm.yaw > YAW_REST - .05 || st.other) return cueTo(radiusFor(st.idx, 0));
  if(arm.lift > .5 && !arm.busy){ return dropAtRadius(radAt(arm.yaw)); }
  if(st.demo){ setPlaying(true); st.baseAt = performance.now(); return; }
  try{ await SP.resume(st.dev); setPlaying(true); st.baseAt = performance.now(); }catch(e){ handleErr(e); } }

/* ---------- reproducción ---------- */
function setPlaying(v){ st.playing = v; root.querySelector('#dk-play').innerHTML = v ? IC.pause : IC.play; root.querySelector('#dk-play').setAttribute('aria-label', v ? 'Pausar' : 'Tocar'); hooks.playing && hooks.playing(v, st.demo || (st.dev && st.dev === SDK.id)); }
async function startTrack(i, ms){
  st.idx = i; st.pos = ms; st.baseAt = performance.now(); st.other = false;
  if(st.demo){ setPlaying(true); return; }
  try{
    const dev = await device(); if(dev === undefined){ arm.liftT = 1; return; }
    const t = st.tracks[i]; await SP.play({ context_uri: st.rec.uri, offset: { uri: t.uri }, position_ms: ms }, dev);
    setPlaying(true); st.baseAt = performance.now(); lastPoll = performance.now() + 1500;
  }catch(e){ handleErr(e); }
}
async function pausePlayback(){ setPlaying(false); st.pos = curPos(); if(!st.demo) await SP.pause(st.dev); }
function curPos(){ return st.playing ? st.pos + (performance.now() - st.baseAt) : st.pos; }
function handleErr(e){ console.warn(e); setPlaying(false); arm.liftT = 1;
  if(e.status === 404){ toast('No encuentro un equipo con Spotify. Elige dónde suena.'); pickDevice(true); }
  else if(e.status === 403) toast('Spotify pide una cuenta Premium para controlar la música.');
  else if(e.status === 401) toast('La sesión de Spotify venció. Vuelve a conectar.');
  else toast('Spotify no respondió: ' + e.message); }
async function poll(){ if(st.demo || !SP.connected) return;
  try{ const s = await SP.state(); if(!s || !s.item){ if(st.playing && st.dev !== SDK.id) setPlaying(false); return; }
    const i = st.tracks.findIndex(t => t.uri === s.item.uri);
    if(i >= 0){ st.idx = i; st.pos = s.progress_ms; st.baseAt = performance.now(); st.other = false; if(s.device && s.device.id) st.dev = s.device.id; if(s.is_playing !== st.playing) setPlaying(s.is_playing); }
    else if(s.is_playing){ st.other = true; if(st.playing) setPlaying(false); showLcd(true); }
  }catch(e){} }

async function device(){
  const saved = LS.get('dev', null);
  if(saved === 'sdk' && SDK.ready) return (st.dev = SDK.id);
  let list = []; try{ list = await SP.devices(); }catch(e){}
  if(saved && list.some(d => d.id === saved)) return (st.dev = saved);
  if(SDK.ready && !saved) return (st.dev = SDK.id);
  const act = list.find(d => d.is_active); if(act) return (st.dev = act.id);
  if(list.length === 1) return (st.dev = list[0].id);
  return pickDevice(false, list);
}
function pickDevice(manual, list){
  return new Promise(async res => {
    const m = root.querySelector('#dk-devs'); if(st.demo){ toast('En el modo demo suena una música de muestra en este equipo.'); return res(null); }
    const draw = async () => { if(!list) try{ list = await SP.devices(); }catch(e){ list = []; }
      const items = []; if(SDK.ready) items.push({ id: SDK.id, name: 'Este equipo', type: 'Navegador', sdk: true });
      for(const d of list) if(d.id !== SDK.id) items.push({ id: d.id, name: d.name, type: d.type + (d.is_active ? ' · activo' : '') });
      m.innerHTML = `<div role="dialog" aria-label="Dónde suena"><h4>¿Dónde suena?</h4>
        ${items.length ? items.map(d => `<button class="dv" data-id="${esc(d.id)}" data-sdk="${d.sdk ? 1 : ''}" aria-current="${d.id === st.dev}"><span>${esc(d.name)}</span><small>${esc(d.type)}</small></button>`).join('') : '<p>No veo equipos. Abre Spotify en tu teléfono, TV o parlante y toca Actualizar.</p>'}
        <p>${SDK.ready ? '' : 'En iPhone, iPad y TV la música suena en un equipo con la app de Spotify abierta.'}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="dk-btn" id="dv-r">Actualizar</button><button class="dk-btn" id="dv-x">Cerrar</button></div></div>`;
      m.hidden = false;
      m.querySelectorAll('.dv').forEach(b => b.onclick = async () => { const id = b.dataset.id; LS.set('dev', b.dataset.sdk ? 'sdk' : id); st.dev = id; m.hidden = true; devLabel();
        if(st.playing){ try{ await SP.transfer(id, true); }catch(e){} } res(id); });
      m.querySelector('#dv-r').onclick = () => { list = null; draw(); };
      m.querySelector('#dv-x').onclick = () => { m.hidden = true; res(undefined); };
      (m.querySelector('.dv') || m.querySelector('#dv-r')).focus({ preventScroll: true }); };
    draw();
  });
}
async function devLabel(){ const n = root.querySelector('#dk-devn'); if(st.demo){ n.textContent = 'Demo'; return; }
  if(st.dev && st.dev === SDK.id){ n.textContent = 'Este equipo'; return; }
  try{ const l = await SP.devices(), d = l.find(x => x.id === st.dev) || l.find(x => x.is_active); n.textContent = d ? d.name : 'Elegir equipo'; }catch(e){ n.textContent = 'Elegir equipo'; } }
let toastT; function toast(t){ const e = root.querySelector('#dk-toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }
function showLcd(force){ const t = st.tracks[st.idx]; if(!t) return; const pos = curPos(), key = st.idx + ':' + Math.floor(pos / 1000) + st.other;
  if(!force && key === lcdKey) return; lcdKey = key;
  root.querySelector('#dk-n').textContent = String(t.n).padStart(2, '0'); root.querySelector('#dk-t').textContent = st.other ? 'Sonando otra cosa en Spotify' : t.name;
  root.querySelector('#dk-tm').textContent = st.playing || arm.lift < .5 ? fmt(pos) + ' / ' + fmt(t.ms) : fmt(t.ms); }

/* ---------- abrir un disco ---------- */
export async function openDeck(rec, { demo, tracks: demoTracks }){
  if(!built) build();
  on = true; root.classList.add('on'); frame();
  root.querySelector('#dk-name').textContent = rec.name; root.querySelector('#dk-art').textContent = rec.artist;
  const same = st.rec && st.rec.id === rec.id && st.demo === !!demo;
  if(!same){
    if(st.playing && !st.demo) SP.pause(st.dev); setPlaying(false);
    Object.assign(st, { rec, demo: !!demo, tracks: [], idx: 0, pos: 0, other: false, bands: [] }); arm.target = YAW_REST; arm.liftT = 1;
    root.querySelector('#dk-t').textContent = 'Sacando el disco…'; root.querySelector('#dk-n').textContent = '--'; root.querySelector('#dk-tm').textContent = '';
    disc.position.y = .26; disc.position.x = -.25;
    let tracks = demoTracks; try{ if(!demo) tracks = await SP.tracks(rec); }catch(e){ toast('No pude leer los temas: ' + e.message); tracks = []; }
    st.tracks = tracks; st.bands = bandsFor(tracks.length ? tracks : [{ ms: 1 }]);
    const im = await loadImg(rec.img);
    const tex = new THREE.CanvasTexture(recordCanvas(st.bands, im, rec.name, (rec.name.length * 47) % 360)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if(discMat.map) discMat.map.dispose(); discMat.map = tex; discMat.needsUpdate = true;
    if(sleeveMat.map) sleeveMat.map.dispose();
    if(im){ const [c, x] = cv(1024, 1024); x.drawImage(im, 0, 0, 1024, 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; sleeveMat.map = t; } else sleeveMat.map = null; sleeveMat.needsUpdate = true;
    showLcd(true); root.querySelector('#dk-t').textContent = tracks.length ? `${tracks.length} temas · pon la aguja` : 'Este disco no trae temas';
  }
  if(!demo){ SDK.load().then(() => devLabel()); devLabel(); poll(); } else devLabel();
  if(!raf) loop();
  root.querySelector('#dk-play').focus({ preventScroll: true });
}
export function closeDeck(){ on = false; root.classList.remove('on'); }
export function deckPlaying(){ return st.playing; }

/* ---------- bucle ---------- */
const clock = new THREE.Clock();
function loop(){
  raf = requestAnimationFrame(loop);
  if(!on){ clock.getDelta(); if(!st.playing){ cancelAnimationFrame(raf); raf = null; } else tickPlayback(); return; }
  const dt = Math.min(clock.getDelta(), .05);
  /* el disco baja al plato */
  disc.position.y += (TOP - .00075 - disc.position.y) * Math.min(1, dt * 5); disc.position.x += (0 - disc.position.x) * Math.min(1, dt * 5);
  tickPlayback();
  const motor = st.playing; omega += ((motor ? 3.4907 : 0) - omega) * Math.min(1, dt * (motor ? 3.2 : 1.6)); platter.rotation.y -= omega * dt;
  ledMat.color.setRGB(motor ? 3 : .3, motor ? .3 : .05, motor ? .25 : .05); strobeLight.material.color.setRGB(motor ? 3 : .8, motor ? .25 : .08, motor ? .2 : .06);
  if(st.playing && !arm.drag && !arm.busy && st.tracks.length){ arm.target = yawFor(radiusFor(st.idx, Math.min(.99, curPos() / st.tracks[st.idx].ms))); }
  arm.yaw += (arm.target - arm.yaw) * Math.min(1, dt * (arm.drag ? 14 : 4)); arm.lift += (arm.liftT - arm.lift) * Math.min(1, dt * 7);
  armYaw.rotation.y = arm.yaw; armLift.rotation.x = -arm.lift * .075;
  showLcd();
  if(performance.now() - lastPoll > 4000){ lastPoll = performance.now(); poll(); }
  composer.render(dt);
}
function tickPlayback(){ if(!st.playing || !st.tracks.length) return; const t = st.tracks[st.idx];
  if(curPos() >= t.ms){ if(st.idx < st.tracks.length - 1){ st.idx++; st.pos = 0; st.baseAt = performance.now(); } else { setPlaying(false); st.pos = 0; arm.liftT = 1; setTimeout(() => { arm.target = YAW_REST; }, 400); } } }
