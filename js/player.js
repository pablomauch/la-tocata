/* La Tocata · reproducción: qué disco está cargado, en qué equipo suena y sincronía con Spotify */
import { SP, SDK, SDK_OK, LS } from './spotify.js?v=1.0.3';
import { demoMusic } from './sfx.js?v=1.0.3';

const wait = ms => new Promise(r => setTimeout(r, ms));
export const P = {
  rec: null, tracks: [], idx: 0, pos: 0, baseAt: 0, playing: false, demo: false, dev: null, devName: '', ended: 0, startedAt: 0,
  onChange: null, onToast: null, onEnd: null, onNeedDevice: null,
  cur(){ return this.playing ? this.pos + (performance.now() - this.baseAt) : this.pos; },
  get track(){ return this.tracks[this.idx] || null; }
};
const toast = (t, ms) => P.onToast && P.onToast(t, ms);
const changed = () => P.onChange && P.onChange();

/* registro para diagnosticar (tecla L) */
export const LOG = [];
export function log(t){ LOG.push(new Date().toTimeString().slice(0, 8) + ' ' + t); if(LOG.length > 60) LOG.shift(); }

/* ---------- equipos ---------- */
export async function devices(){ let list = []; try{ list = await SP.devices(); }catch(e){}
  if(SDK.ready && !list.some(d => d.id === SDK.id)) list.unshift({ id: SDK.id, name: 'Este computador', type: 'Computer', is_active: false });
  return list; }
export function setDevice(d){ P.dev = d.id; P.devName = d.id === SDK.id ? 'Este computador' : d.name; LS.set('dev', d.id === SDK.id ? 'sdk' : d.id); LS.set('devName', P.devName); changed(); }
/* el equipo guardado (p. ej. la Alexa) si está disponible; si no, este navegador; si no, el que esté activo */
async function pickDev(){
  const saved = LS.get('dev', null);
  if(SDK_OK && (!saved || saved === 'sdk')){ if(!SDK.ready) await Promise.race([SDK.load(), wait(6000)]); if(SDK.ready){ P.dev = SDK.id; P.devName = 'Este computador'; return P.dev; } }
  const list = await devices();
  const s = list.find(d => d.id === saved) || list.find(d => d.name === LS.get('devName', '~'));
  if(s){ P.dev = s.id; P.devName = s.id === SDK.id ? 'Este computador' : s.name; return P.dev; }
  const a = list.find(d => d.is_active) || (list.length === 1 && list[0]);
  if(a){ P.dev = a.id; P.devName = a.name; return P.dev; }
  return null;
}
async function playOn(dev, body){
  const list = await devices(), d = list.find(x => x.id === dev);
  if(d && !d.is_active && dev !== SDK.id){ try{ await SP.transfer(dev, false); }catch(e){} await wait(700); }
  for(let k = 0; ; k++){
    try{ return await SP.play(body, dev); }
    catch(e){ if(!(e.status >= 500 || e.status === 404) || k >= 2) throw e; if(k === 0){ try{ await SP.transfer(dev, false); }catch(_){} } await wait(900 + k * 600); }
  }
}

/* ---------- cargar y tocar ---------- */
export function load(rec, tracks, demo){ P.rec = rec; P.tracks = tracks; P.demo = !!demo; P.idx = 0; P.pos = 0; P.ended = 0; changed(); }
export async function play(i){
  i = Math.max(0, Math.min(P.tracks.length - 1, i)); P.idx = i; P.pos = 0; P.baseAt = performance.now(); P.ended = 0;
  if(P.demo){ demoMusic(true); P.playing = true; changed(); return true; }
  try{
    SDK.activate();
    const dev = await pickDev();
    if(!dev){ P.playing = false; changed(); P.onNeedDevice && P.onNeedDevice(); return false; }
    await playOn(dev, { uris: P.tracks.slice(0, 100).map(t => t.uri), offset: { position: Math.min(i, 99) }, position_ms: 0 });
    log('play: ' + (P.rec && P.rec.name) + ' tema ' + (i + 1) + ' en ' + P.devName);
    P.playing = true; P.baseAt = performance.now(); P.startedAt = performance.now(); lastPoll = performance.now() + 1500; changed(); return true;
  }catch(e){ handleErr(e); return false; }
}
export async function pause(){ if(!P.playing) return; P.pos = P.cur(); P.playing = false; changed(); log('pausa');
  if(P.demo) demoMusic(false); else await SP.pause(P.dev); }
export async function resume(){ if(P.playing || !P.rec) return;
  if(P.demo){ demoMusic(true); P.playing = true; P.baseAt = performance.now(); changed(); return; }
  try{ await SP.resume(P.dev); P.playing = true; P.baseAt = performance.now(); changed(); }catch(e){ handleErr(e); } }
export async function stop(){ const was = P.playing; P.playing = false; P.pos = 0; changed();
  if(P.demo) demoMusic(false); else if(was) await SP.pause(P.dev); P.rec = null; P.tracks = []; changed(); }
function handleErr(e){ console.warn(e); log('error: ' + (e.status || '') + ' ' + e.message); P.playing = false; changed();
  if(e.status === 404){ toast('No encuentro dónde sonar. Elige un equipo (tecla E).', 6000); P.onNeedDevice && P.onNeedDevice(); }
  else if(e.status === 403) toast('Spotify exige una cuenta Premium para tocar música desde aquí.', 6000);
  else if(e.status === 401) toast('La sesión de Spotify venció. Vuelve a conectar (tecla S).', 6000);
  else toast('Spotify no respondió: ' + e.message, 6000); }

/* ---------- reloj y sincronía ---------- */
let lastPoll = 0;
function endOfRecord(){ log('fin del disco'); P.playing = false; P.pos = 0; P.ended = performance.now(); if(P.demo) demoMusic(false); changed(); P.onEnd && P.onEnd(); }
function matchItem(s){ const it = s.item; if(!it) return -1; const alt = it.linked_from && it.linked_from.uri, nm = x => (x || '').toLowerCase().trim();
  let i = P.tracks.findIndex(t => t.uri === it.uri || t.ctx === it.uri || (alt && (t.uri === alt || t.ctx === alt)));
  if(i < 0) i = P.tracks.findIndex(t => nm(t.name) === nm(it.name) && Math.abs((t.ms || 0) - (it.duration_ms || 0)) < 4000);
  return i; }
async function poll(){
  if(P.demo || !SP.connected || !P.rec) return;
  try{ const s = await SP.state();
    if(!s || !s.item){ if(P.playing && P.dev !== SDK.id && performance.now() - P.startedAt > 8000){ P.playing = false; changed(); } return; }
    const i = matchItem(s);
    if(i >= 0){ P.ended = 0; if(i !== P.idx || Math.abs(P.cur() - s.progress_ms) > 2500 || P.playing !== s.is_playing){ P.idx = i; P.pos = s.progress_ms; P.baseAt = performance.now(); P.playing = s.is_playing; changed(); }
      if(s.device && s.device.id && s.device.id !== P.dev){ P.dev = s.device.id; P.devName = s.device.id === SDK.id ? 'Este computador' : s.device.name; changed(); } }
    else if(s.is_playing){
      /* Spotify siguió con su reproducción automática después del último tema: se pausa, como un disco que termina */
      if(P.ended && performance.now() - P.ended < 30000){ log('pausa: Spotify siguió con «' + s.item.name + '»'); P.ended = 0; SP.pause(s.device && s.device.id); return; }
      if(P.playing){ toast('Spotify está tocando «' + s.item.name + '», que no es de este disco', 5000); P.playing = false; changed(); } }
  }catch(e){}
}
export function tick(){
  const t = P.track;
  if(P.playing && t && P.cur() >= t.ms){ if(P.idx < P.tracks.length - 1){ P.idx++; P.pos = 0; P.baseAt = performance.now(); changed(); } else { endOfRecord(); lastPoll = performance.now() - 2500; } }
  if(performance.now() - lastPoll > 4000){ lastPoll = performance.now(); if(P.playing || P.ended) poll(); }
}
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') lastPoll = 0; });
SDK.onState = s => { if(!s || P.dev !== SDK.id || !P.rec) return; lastPoll = 0; };
