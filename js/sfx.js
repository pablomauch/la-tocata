/* La Tocata · sonidos sintetizados: moneda, teclas del panel y música de muestra (modo sin Spotify) */
let AC = null, master = null, noise = null, demoG = null, demoTimer = null;

export function initAudio(){
  if(AC){ if(AC.state === 'suspended') AC.resume(); return; }
  try{
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
    const n = AC.sampleRate; noise = AC.createBuffer(1, n, AC.sampleRate); const d = noise.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }catch(e){ AC = null; }
}
function burst(dur, f, q, vol, type = 'bandpass', delay = 0){ if(!AC) return; const t = AC.currentTime + delay, s = AC.createBufferSource(); s.buffer = noise; const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + dur + .05); }
function ping(f, vol, dur, delay = 0, type = 'sine'){ if(!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05); }

/* moneda cayendo dentro de la máquina: tintineo metálico, rebotes y golpe sordo */
export function coin(){
  initAudio(); if(!AC) return;
  [[0, 1], [.11, .55], [.19, .3], [.25, .16]].forEach(([dt, v]) => { [3150, 4730, 6890].forEach((f, i) => ping(f * (1 + dt * .05), .09 * v / (i + 1), .35 * v + .05, dt)); burst(.03, 5200, 3, .05 * v, 'bandpass', dt); });
  burst(.12, 900, 1.2, .12, 'bandpass', .42); burst(.25, 160, 1, .25, 'lowpass', .44); ping(1900, .02, .6, .46);
}
/* tecla del panel: clic de plástico con un pitido corto */
export function key(){ initAudio(); burst(.025, 2400, 3, .07); ping(1320, .025, .07, .01, 'square'); }
export function blip(){ initAudio(); ping(880, .03, .12, 0, 'square'); }

const CH = [[50, 57, 60, 64, 67], [43, 53, 57, 59, 64], [48, 55, 59, 62, 64], [45, 55, 60, 64, 67]];
export function demoMusic(on){
  initAudio(); if(!AC) return;
  if(!demoG){ demoG = AC.createGain(); demoG.gain.value = 0; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; demoG.connect(lp).connect(master); }
  demoG.gain.setTargetAtTime(on ? .24 : 0, AC.currentTime, .3); clearInterval(demoTimer); if(!on) return; let k = 0;
  const chord = () => { const t = AC.currentTime, c = CH[k++ % 4];
    c.forEach((m, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = 440 * 2 ** ((m - 69) / 12) * (i ? 1 : .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .05 : .12, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + 2.3); o.connect(g).connect(demoG); o.start(t); o.stop(t + 2.4); });
    [0, .6, 1.2, 1.8].forEach((dt, j) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((c[2 + (j % 3)] + 12 - 69) / 12); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(.035, t + dt + .02); g.gain.exponentialRampToValueAtTime(.001, t + dt + .5); o.connect(g).connect(demoG); o.start(t + dt); o.stop(t + dt + .55); }); };
  chord(); demoTimer = setInterval(chord, 2400);
}
