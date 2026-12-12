/* La Tocata · sonidos: lluvia, campanita, hojear, aguja, crujido y música de muestra */
let AC = null, master = null, rainG = null, rainLP = null, crackG = null, demoG = null, demoTimer = null, noise = null;
export const SND = { muted: true };

export function initAudio(){
  if(AC){ if(AC.state === 'suspended') AC.resume(); return; }
  try{
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
    const n = AC.sampleRate * 2; noise = AC.createBuffer(1, n, AC.sampleRate); const d = noise.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    /* lluvia: ruido filtrado con gotas */
    const rb = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), r = rb.getChannelData(0); let l = 0;
    for(let i = 0; i < r.length; i++){ const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; r[i] = w * .3 + l * 2.2 + (Math.random() < .0009 ? (Math.random() - .5) * 1.4 : 0); }
    const s = AC.createBufferSource(); s.buffer = rb; s.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; rainLP = lp; const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 250;
    rainG = AC.createGain(); rainG.gain.value = 0; s.connect(lp).connect(hp).connect(rainG).connect(master); s.start();
  }catch(e){ AC = null; }
}
export function rain(v, muffled){ if(!AC) return; rainG.gain.setTargetAtTime(SND.muted ? 0 : v, AC.currentTime, .5); if(muffled !== undefined) rainLP.frequency.setTargetAtTime(muffled ? 520 : 3200, AC.currentTime, .4); }
function burst(dur, f, q, vol, type = 'bandpass', delay = 0){ if(!AC) return; const t = AC.currentTime + delay, s = AC.createBufferSource(); s.buffer = noise; const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + dur + .05); }
export function sfx(k){
  initAudio(); if(!AC || SND.muted && !['drop', 'stepOut', 'stepIn', 'handle', 'creak', 'bell', 'thud'].includes(k)) return;
  const t = AC.currentTime;
  if(k === 'bell'){ [[0, 2093], [.16, 2637]].forEach(([dt, f]) => [1, 2.76, 5.4].forEach((m, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(.08 / (i + 1), t + dt + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dt + 1.6 / (i + 1)); o.connect(g).connect(master); o.start(t + dt); o.stop(t + dt + 1.7); })); }
  else if(k === 'flip'){ burst(.14, 2600, .8, .06); burst(.07, 600, 1, .05, 'bandpass', .02); }
  else if(k === 'pull'){ burst(.45, 1800, .5, .05); }
  else if(k === 'drop'){ burst(.08, 130, 1, .3, 'lowpass'); burst(.3, 3200, .8, .04, 'bandpass', .05); }
  else if(k === 'click'){ burst(.04, 1800, 2, .08); }
  else if(k === 'stepOut'){ const v = .7 + Math.random() * .3; burst(.09, 420 + Math.random() * 120, .9, .22 * v, 'lowpass'); burst(.16, 2600 + Math.random() * 900, .7, .05 * v, 'bandpass', .01); }
  else if(k === 'stepIn'){ const v = .7 + Math.random() * .3; burst(.07, 180 + Math.random() * 60, 1, .3 * v, 'lowpass'); burst(.03, 1400, 3, .05 * v, 'bandpass', .005); }
  else if(k === 'handle'){ burst(.03, 3400, 6, .12); burst(.05, 2200, 5, .08, 'bandpass', .09); }
  else if(k === 'creak'){ const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(150, t + .5); o.frequency.linearRampToValueAtTime(120, t + 1.1);
    lfo.frequency.value = 23; lg.gain.value = 14; lfo.connect(lg).connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .12); g.gain.linearRampToValueAtTime(.03, t + .8); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2);
    o.connect(f).connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + 1.25); lfo.stop(t + 1.25); }
  else if(k === 'thud'){ burst(.18, 120, 1, .35, 'lowpass'); burst(.05, 2400, 4, .06, 'bandpass', .01); }
}
export function crackle(on){
  if(!AC) return;
  if(!crackG){ const n = AC.sampleRate * 3, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for(let i = 0; i < n; i++){ d[i] = (Math.random() * 2 - 1) * .015; if(Math.random() < .0005) d[i] = (Math.random() * 2 - 1) * .9; }
    const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = .4; crackG = AC.createGain(); crackG.gain.value = 0; s.connect(f).connect(crackG).connect(master); s.start(); }
  crackG.gain.setTargetAtTime(on ? .45 : 0, AC.currentTime, .15);
}
const CH = [[50, 57, 60, 64, 67], [43, 53, 57, 59, 64], [48, 55, 59, 62, 64], [45, 55, 60, 64, 67]];
export function demoMusic(on){
  if(!AC) return;
  if(!demoG){ demoG = AC.createGain(); demoG.gain.value = 0; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; demoG.connect(lp).connect(master); }
  demoG.gain.setTargetAtTime(on ? .22 : 0, AC.currentTime, .3); clearInterval(demoTimer); if(!on) return; let k = 0;
  const chord = () => { const t = AC.currentTime, c = CH[k++ % 4];
    c.forEach((m, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = 440 * 2 ** ((m - 69) / 12) * (i ? 1 : .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .05 : .12, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + 2.3); o.connect(g).connect(demoG); o.start(t); o.stop(t + 2.4); });
    [0, .6, 1.2, 1.8].forEach((dt, j) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((c[2 + (j % 3)] + 12 - 69) / 12); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(.035, t + dt + .02); g.gain.exponentialRampToValueAtTime(.001, t + dt + .5); o.connect(g).connect(demoG); o.start(t + dt); o.stop(t + dt + .55); }); };
  chord(); demoTimer = setInterval(chord, 2400);
}
