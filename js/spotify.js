/* La Tocata · Spotify (PKCE sin servidor, Web API + Web Playback SDK) */
export const LS = {
  get(k, d){ try{ const v = localStorage.getItem('lt_' + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('lt_' + k, JSON.stringify(v)); }catch(e){} },
  del(k){ try{ localStorage.removeItem('lt_' + k); }catch(e){} }
};
/* Rebobina vive en el mismo dominio: si ya pegaste el Client ID allá, lo usamos */
function rebobinaCid(){ try{ const v = localStorage.getItem('rb_spcid'); return v ? JSON.parse(v) : ''; }catch(e){ return ''; } }

const SCOPES = 'user-read-private user-read-email user-library-read playlist-read-private playlist-read-collaborative user-read-recently-played user-read-playback-state user-modify-playback-state streaming';
const img = (a, i = 0) => (a && a.length ? (a[i] || a[0]).url : '');

export const SP = {
  get cid(){ return LS.get('cid', '') || rebobinaCid(); },
  /* Client ID escrito en ESTE equipo para La Tocata (sin tomarlo prestado de Rebobina) */
  get ownCid(){ return LS.get('cid', ''); },
  setCid(v){ LS.set('cid', (v || '').trim()); },
  get tok(){ return LS.get('tok', null); },
  get connected(){ return !!this.tok; },
  get me(){ return LS.get('me', ''); },
  /* siempre la misma dirección, aunque se abra con index.html, sin barra final o con parámetros */
  redirect(){ let p = location.pathname.replace(/index\.html$/i, ''); if(!p.endsWith('/')) p += '/'; return location.origin + p.toLowerCase(); },
  b64(buf){ return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },

  async login(){
    if(!this.cid) throw new Error('Falta el Client ID de tu app de Spotify');
    const v = this.b64(crypto.getRandomValues(new Uint8Array(48)));
    const ch = this.b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    LS.set('ver', v);
    const p = new URLSearchParams({ client_id: this.cid, response_type: 'code', redirect_uri: this.redirect(), code_challenge_method: 'S256', code_challenge: ch, scope: SCOPES });
    location.href = 'https://accounts.spotify.com/authorize?' + p;
  },
  /* devuelve 'ok' | 'error' | null (si no venimos de Spotify) */
  async handleRedirect(){
    const q = new URLSearchParams(location.search);
    if(!q.get('code') && !q.get('error')) return null;
    history.replaceState(null, '', this.redirect());
    if(q.get('error')){ try{ localStorage.setItem('lt_lastErr', JSON.stringify(q.get('error'))); }catch(_){} return 'error'; }
    try{
      const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: this.cid, grant_type: 'authorization_code', code: q.get('code'), redirect_uri: this.redirect(), code_verifier: LS.get('ver', '') }) });
      const j = await r.json(); if(!r.ok) throw new Error(j.error_description || j.error);
      LS.set('tok', { a: j.access_token, r: j.refresh_token, exp: Date.now() + j.expires_in * 1000 }); LS.del('ver'); if(!this.ownCid) this.setCid(this.cid);
      try{ const me = await this.api('/me'); LS.set('me', me.display_name || me.id); LS.set('premium', me.product === 'premium'); }catch(e){}
      return 'ok';
    }catch(e){ console.warn(e); try{ localStorage.setItem('lt_lastErr', JSON.stringify(String(e.message || e))); }catch(_){} return 'error'; }
  },
  async access(){
    const t = this.tok; if(!t) return null;
    if(Date.now() < t.exp - 60000) return t.a;
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: this.cid, grant_type: 'refresh_token', refresh_token: t.r }) });
    const j = await r.json();
    if(!r.ok){ this.logout(); throw Object.assign(new Error('La sesión de Spotify venció. Vuelve a conectar.'), { status: 401 }); }
    LS.set('tok', { a: j.access_token, r: j.refresh_token || t.r, exp: Date.now() + j.expires_in * 1000 });
    return j.access_token;
  },
  async api(path, opt = {}){
    const a = await this.access(); if(!a) throw Object.assign(new Error('Spotify no está conectado'), { status: 401 });
    const r = await fetch('https://api.spotify.com/v1' + path, Object.assign({}, opt, { headers: { Authorization: 'Bearer ' + a, 'Content-Type': 'application/json' } }));
    if(r.status === 204 || r.status === 202) return null;
    let j = null; try{ j = await r.json(); }catch(e){}
    if(!r.ok){ const er = (j && j.error) || {}; throw Object.assign(new Error(er.message || ('Error ' + r.status)), { status: r.status, reason: er.reason }); }
    return j;
  },
  logout(){ LS.del('tok'); LS.del('me'); },

  /* ---------- la batea ---------- */
  async pages(path, max){ let out = [], url = path; while(url && out.length < max){ const j = await this.api(url); out = out.concat(j.items || []); url = j.next ? j.next.replace('https://api.spotify.com/v1', '') : null; } return out; },
  async albums(){
    const items = await this.pages('/me/albums?limit=50', 200);
    return items.map(it => it.album).filter(Boolean).map(a => ({ id: a.id, kind: 'album', uri: a.uri, name: a.name, artist: a.artists.map(x => x.name).join(', '), img: img(a.images, 1), year: (a.release_date || '').slice(0, 4) }));
  },
  async playlists(){
    const items = await this.pages('/me/playlists?limit=50', 100);
    return items.filter(p => p && p.images && p.images.length).map(p => ({ id: p.id, kind: 'playlist', uri: p.uri, name: p.name, artist: (p.owner && p.owner.display_name) || 'Playlist', img: img(p.images), year: '' }));
  },
  async recent(){
    const j = await this.api('/me/player/recently-played?limit=50'), seen = new Set(), out = [];
    for(const it of (j.items || [])){ const a = it.track && it.track.album; if(!a || seen.has(a.id)) continue; seen.add(a.id);
      out.push({ id: a.id, kind: 'album', uri: a.uri, name: a.name, artist: a.artists.map(x => x.name).join(', '), img: img(a.images, 1), year: (a.release_date || '').slice(0, 4) }); }
    return out;
  },
  async tracks(rec){
    if(rec.kind === 'album'){
      const items = await this.pages(`/albums/${rec.id}/tracks?limit=50&market=from_token`, 50);
      return items.map((t, i) => ({ n: i + 1, name: t.name, ms: t.duration_ms, uri: t.uri, ctx: (t.linked_from && t.linked_from.uri) || t.uri, artist: t.artists.map(x => x.name).join(', ') }));
    }
    const items = await this.pages(`/playlists/${rec.id}/items?limit=50&market=from_token`, 30);
    return items.map(it => it.item || it.track).filter(t => t && t.uri && !t.is_local && t.type !== 'episode')
      .map((t, i) => ({ n: i + 1, name: t.name, ms: t.duration_ms, uri: t.uri, ctx: (t.linked_from && t.linked_from.uri) || t.uri, artist: (t.artists || []).map(x => x.name).join(', ') }));
  },

  /* ---------- reproducción ---------- */
  async devices(){ const j = await this.api('/me/player/devices'); return (j && j.devices) || []; },
  async state(){ return this.api('/me/player?additional_types=track'); },
  async play(body, dev){ return this.api('/me/player/play' + (dev ? '?device_id=' + encodeURIComponent(dev) : ''), { method: 'PUT', body: JSON.stringify(body) }); },
  async pause(dev){ try{ await this.api('/me/player/pause' + (dev ? '?device_id=' + encodeURIComponent(dev) : ''), { method: 'PUT' }); }catch(e){} },
  async resume(dev){ return this.api('/me/player/play' + (dev ? '?device_id=' + encodeURIComponent(dev) : ''), { method: 'PUT' }); },
  async transfer(dev, play){ return this.api('/me/player', { method: 'PUT', body: JSON.stringify({ device_ids: [dev], play: !!play }) }); }
};

/* Reproductor dentro del navegador (escritorio y Android). En iPhone/iPad no reproduce (iOS no soporta el DRM web de Spotify) y en TVs no se usa: ahí suena la app de Spotify. */
const ua = navigator.userAgent;
export const IS_IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && /Mac/.test(ua));
export const SDK_OK = !IS_IOS && !/TV|CrKey|AFT|BRAVIA|Tizen|Web0S|webOS|HbbTV/i.test(ua);
export const SDK = {
  ready: false, id: null, player: null, onState: null, _p: null,
  load(){
    if(!SDK_OK || !LS.get('premium', true)) return Promise.resolve(false);
    if(this._p) return this._p;
    this._p = new Promise(res => {
      let done = false; const fin = v => { if(!done){ done = true; res(v); } };
      window.onSpotifyWebPlaybackSDKReady = () => {
        const p = new window.Spotify.Player({ name: 'La Tocata', getOAuthToken: cb => SP.access().then(cb).catch(() => {}), volume: .85 });
        p.addListener('ready', ({ device_id }) => { this.id = device_id; this.ready = true; fin(true); });
        p.addListener('not_ready', () => { this.ready = false; });
        for(const e of ['initialization_error', 'authentication_error', 'account_error', 'playback_error']) p.addListener(e, ({ message }) => { console.warn('SDK', e, message); if(e !== 'playback_error') fin(false); });
        p.addListener('player_state_changed', s => this.onState && this.onState(s));
        p.connect(); this.player = p;
      };
      const s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; s.onerror = () => fin(false); document.head.appendChild(s);
      setTimeout(() => fin(this.ready), 9000);
    });
    return this._p;
  },
  activate(){ try{ this.player && this.player.activateElement(); }catch(e){} }
};
