(() => {
'use strict';
const $ = (id) => document.getElementById(id);
const KEY = 'bulle:conversations', PREF = 'bulle:prefs', SEEN = 'bulle:tour-seen', KEYSTORE = 'bulle:groqkey', LOC = 'bulle:loc';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ═════════ Icônes ═════════ */
const ICONS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  wave: '<path d="M3 12h2M7 8v8M11 4v16M15 8v8M19 10v4M21 12h0"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  speaker: '<path d="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6"/>',
  redo: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  food: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-2 2-3 5-3 8h3v10"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1-.5 8z"/>',
  partly: '<path d="M8 4v1.5M3.5 8H5M4.8 5l1 1M11.2 5l-1 1"/><path d="M9 14.5a3 3 0 0 1 0-6 3.4 3.4 0 0 1 3.1 2"/><path d="M9 20a3.5 3.5 0 0 1-.3-7A5 5 0 0 1 18 14.5a2.8 2.8 0 0 1-.5 5.5z"/>',
  rain: '<path d="M7 15a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 7a4 4 0 0 1-.5 8z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  snow: '<path d="M7 14a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 6a4 4 0 0 1-.5 8z"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 22h.01M14 22h.01"/>',
  storm: '<path d="M7 14a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 6a4 4 0 0 1-.5 8z"/><path d="m12 13-2 4h3l-2 4"/>',
  fog: '<path d="M7 12a4.5 4.5 0 0 1-.5-8A6 6 0 0 1 18 5a4 4 0 0 1-.5 7zM4 16h16M6 20h12"/>',
  tools: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.8 2.8-2-2z"/>',
  link: '<path d="M9 15l6-6M10 5l1-1a4 4 0 0 1 6 6l-1 1M14 19l-1 1a4 4 0 0 1-6-6l1-1"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12 20 3M16 5l3 3M19 8l2 2"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 3h6M18 6l1.5-1.5"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/>',
  scan: '<path d="M4 7V5a2 2 0 0 1 2-2h2M4 17v2a2 2 0 0 0 2 2h2M20 7V5a2 2 0 0 0-2-2h-2M20 17v2a2 2 0 0 1-2 2h-2M4 12h16"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  chevron: '<path d="m15 6-6 6 6 6"/>',
};
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const bigIco = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
document.querySelectorAll('[data-i]').forEach((el) => { el.innerHTML = ico(el.dataset.i); el.style.display = 'inline-flex'; });

/* ═════════ Outils ═════════ */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignoré */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignoré */ } },
  raw(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  setRaw(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* ignoré */ } },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random().toString(16).slice(2));
const say = (t) => { const s = $('status'); s.textContent = ''; setTimeout(() => { s.textContent = t; }, 50); };
let toastTimer;
function toast(t) {
  let el = document.querySelector('.toast');
  if (!el) { el = mk('div', 'toast'); el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
  el.textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 2200); say(t);
}
function button(label, icon, fn, cls = 'btn btn-sm') { const b = mk('button', cls, (icon ? ico(icon) : '') + `<span>${esc(label)}</span>`); b.type = 'button'; b.onclick = fn; return b; }
function open(d) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }

/* ═════════ Préférences ═════════ */
let prefs = Object.assign({ fs: 18, theme: 'jarvis', voice: false, voiceURI: '', rate: 1.03, pitch: 1.08 }, store.get(PREF, {}));
if (!['ember', 'holo', 'jarvis', 'marc', 'aurore', 'emeraude', 'light', 'contrast'].includes(prefs.theme)) prefs.theme = 'jarvis';
if (prefs.v !== 6) { prefs.theme = 'jarvis'; prefs.v = 6; } // interface plus sobre, teintes froides par défaut
if (prefs.v !== 7) { prefs.rate = 1.03; prefs.pitch = 1.08; prefs.v = 7; } // voix plus naturelle et chaleureuse par défaut
if (prefs.speak === true && !prefs.voice) prefs.voice = true; // ancien réglage
let convs = store.get(KEY, []); if (!Array.isArray(convs)) convs = [];
let current = null, busy = false, controller = null, state = 'idle', hands = false, listening = false;
const sys = { latency: null, battery: '—', online: navigator.onLine };

/* ═════════ Orbe, états, décor ═════════ */
const orbHTML = (cls = '') => `<div class="orb ${cls}" aria-hidden="true"><canvas></canvas></div>`;
function fillOrbs(root = document) { root.querySelectorAll('[data-orb]').forEach((el) => { const cls = el.className.replace('orb', '').trim(); el.outerHTML = orbHTML(cls); }); }
const STATE_TEXT = { idle: 'Systèmes en ligne', thinking: 'Analyse en cours', speaking: 'Réponse en cours', listening: 'Je t\'écoute' };
function setState(s) {
  if (s === 'thinking' && state !== 'thinking') thinkChirp();
  state = s; document.body.dataset.state = s; if (window.Bulle3D) window.Bulle3D.setState(s);
  $('hud-text').textContent = STATE_TEXT[s]; $('core-state').textContent = STATE_TEXT[s];
}
const wave = document.querySelector('.wave');
if (wave) for (let i = 0; i < 30; i++) { const b = mk('i'); b.style.setProperty('--d', (0.5 + Math.random() * 0.9).toFixed(2) + 's'); b.style.setProperty('--k', (0.4 + Math.abs(Math.sin(i / 3.3)) * 0.6).toFixed(2)); b.style.animationDelay = (-Math.random()).toFixed(2) + 's'; wave.append(b); }
const hexEl = $('hex');
if (hexEl) { const g = () => Array.from({ length: 160 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(' '); hexEl.textContent = g() + '\n' + g(); hexEl.textContent += '\n' + hexEl.textContent; }

function syncFx() { if (window.Bulle3D) window.Bulle3D.refresh(); }

function decode(el, finalText) {
  el.setAttribute('aria-label', finalText);
  if (reduced()) { el.textContent = finalText; return; }
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&'; let f = 0; const total = 20;
  const t = setInterval(() => { f++; el.textContent = [...finalText].map((c, i) => (c === ' ' || c === ',' || c === '.' || i < (f * finalText.length) / total ? c : chars[(Math.random() * chars.length) | 0])).join(''); if (f >= total) { clearInterval(t); el.textContent = finalText; } }, 32);
}
const greet = () => { const h = new Date().getHours(); return h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour'; };

/* ═════════ Horloge, système ═════════ */
function tickClock() {
  if (document.hidden) return;
  const d = new Date();
  $('bigtime').textContent = d.toLocaleTimeString('fr-FR');
  $('bigdate').textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function renderSys() {
  const rows = [
    ['Connexion', sys.online ? '<span class="ok">En ligne</span>' : '<span class="warn">Hors ligne</span>'],
    ['Batterie', esc(sys.battery)],
    ['Voix', prefs.voice ? '<span class="ok">Activée</span>' : 'Coupée'],
    ['Temps de réponse', sys.latency == null ? '—' : (sys.latency / 1000).toFixed(1) + ' s'],
    ['Messages', String(current ? current.messages.length : 0)],
  ];
  $('sys').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('frame-net').textContent = 'LIAISON ' + (sys.online ? 'ACTIVE' : 'COUPÉE');
}
window.addEventListener('online', () => { sys.online = true; renderSys(); });
window.addEventListener('offline', () => { sys.online = false; renderSys(); });
if (navigator.getBattery) navigator.getBattery().then((b) => { const u = () => { sys.battery = Math.round(b.level * 100) + ' %' + (b.charging ? ' ⚡' : ''); renderSys(); }; u(); b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u); }).catch(() => {});
setInterval(tickClock, 1000);

/* ═════════ Météo (Open-Meteo, position de l'appareil ou ville au choix) ═════════ */
const WX_CODES = [
  [[0], 'Ciel dégagé', 'sun'], [[1], 'Plutôt dégagé', 'sun'], [[2], 'Partiellement nuageux', 'partly'], [[3], 'Couvert', 'cloud'],
  [[45, 48], 'Brouillard', 'fog'], [[51, 53, 55, 56, 57], 'Bruine', 'rain'], [[61, 63, 65, 66, 67], 'Pluie', 'rain'],
  [[71, 73, 75, 77, 85, 86], 'Neige', 'snow'], [[80, 81, 82], 'Averses', 'rain'], [[95, 96, 99], 'Orage', 'storm'],
];
const wxInfo = (code, isDay) => { const r = WX_CODES.find(([c]) => c.includes(code)) || [[], 'Météo indisponible', 'cloud']; return { label: r[1], icon: (r[2] === 'sun' && !isDay) ? 'moon' : r[2] }; };
const wx = { loc: store.get(LOC, null), data: null, error: '', loading: false, timer: 0 };
const getPos = () => new Promise((res, rej) => { if (!navigator.geolocation) rej(new Error('unsupported')); else navigator.geolocation.getCurrentPosition(res, rej, { timeout: 12000, maximumAge: 600000 }); });
async function fetchJSON(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

async function wxFromDevice() {
  wx.loading = true; wx.error = ''; renderWx();
  try {
    const p = await getPos();
    const lat = Math.round(p.coords.latitude * 100) / 100, lon = Math.round(p.coords.longitude * 100) / 100;
    let label = 'Position actuelle';
    try { const g = await fetchJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=fr`); label = g.city || g.locality || g.principalSubdivision || label; } catch { /* nom de ville facultatif */ }
    wx.loc = { lat, lon, label, source: 'gps' }; store.set(LOC, wx.loc);
    await wxRefresh();
  } catch (e) {
    wx.loading = false;
    wx.error = e && e.code === 1 ? 'Position refusée. Autorise la localisation dans ton navigateur, ou choisis une ville.' : 'Position introuvable. Choisis une ville.';
    renderWx();
  }
}
async function wxRefresh() {
  if (!wx.loc) return;
  wx.loading = true; wx.error = ''; renderWx();
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${wx.loc.lat}&longitude=${wx.loc.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`;
    const j = await fetchJSON(u); const c = j.current;
    wx.data = { t: c.temperature_2m, feel: c.apparent_temperature, hum: c.relative_humidity_2m, wind: c.wind_speed_10m, day: c.is_day === 1, code: c.weather_code, max: j.daily?.temperature_2m_max?.[0], min: j.daily?.temperature_2m_min?.[0], at: Date.now() };
    $('frame-coords').textContent = `LAT ${wx.loc.lat.toFixed(2)} LON ${wx.loc.lon.toFixed(2)}`;
  } catch { wx.error = 'Météo indisponible pour le moment. Vérifie ta connexion.'; }
  wx.loading = false; renderWx();
}
const round = (n) => (typeof n === 'number' ? Math.round(n) : '—');
function renderWx() {
  const d = wx.data, info = d ? wxInfo(d.code, d.day) : null;
  document.querySelectorAll('.wx-box').forEach((box) => {
    box.textContent = '';
    if (!wx.loc && !d) {
      box.append(mk('p', 'wx-empty', wx.error ? esc(wx.error) : 'Active la météo pour voir le temps qu\'il fait là où tu es.'));
      const a = mk('div', 'wx-acts'); a.append(button('Activer la météo', 'pin', wxFromDevice, 'btn btn-main btn-sm'), button('Choisir une ville', 'search', () => open($('wxdlg'))));
      box.append(a); return;
    }
    if (d) {
      box.append(mk('div', 'wx-main', `<span class="wx-ico">${bigIco(info.icon)}</span><div><div class="wx-temp">${round(d.t)}°C</div><div class="wx-cond">${esc(info.label)}</div></div>`));
      box.append(mk('div', 'wx-city', `${ico('pin')}<span>${esc(wx.loc.label)}</span>`));
      box.append(mk('div', 'wx-det', `<span>Ressenti ${round(d.feel)}°</span><span>Humidité ${round(d.hum)} %</span><span>Vent ${round(d.wind)} km/h</span><span>Min ${round(d.min)}° · Max ${round(d.max)}°</span>`));
      box.append(mk('div', 'wx-upd', 'Mis à jour à ' + new Date(d.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })));
    } else box.append(mk('p', 'wx-empty', wx.loading ? 'Chargement de la météo…' : esc(wx.error)));
    if (wx.error && d) box.append(mk('p', 'wx-empty', esc(wx.error)));
    const a = mk('div', 'wx-acts');
    a.append(button(wx.loading ? 'Actualisation…' : 'Actualiser', 'refresh', () => (wx.loc && wx.loc.source === 'gps' ? wxFromDevice() : wxRefresh())));
    a.append(button('Autre ville', 'search', () => open($('wxdlg'))));
    box.append(a);
  });
  const chip = $('wx-chip-t'), full = d ? `${round(d.t)}°C ${info.label}, ${wx.loc.label}` : 'Activer la météo';
  chip.textContent = d ? `${round(d.t)}°` : 'Météo';
  $('wx-chip').firstElementChild.innerHTML = ICONS[d ? info.icon : 'cloud'] ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[d ? info.icon : 'cloud']}</svg>` : '';
  $('wx-chip').setAttribute('aria-label', 'Météo : ' + full); $('wx-chip').title = full;
}
async function wxSearch(q) {
  const ul = $('wx-results'); ul.textContent = '';
  if (!q.trim()) return;
  try {
    const j = await fetchJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=fr&format=json`);
    if (!j.results || !j.results.length) { ul.append(mk('li', 'small', 'Aucune ville trouvée. Vérifiez l\'orthographe.')); return; }
    j.results.forEach((r) => {
      const li = mk('li'); const label = [r.name, r.admin1, r.country].filter(Boolean).join(', ');
      li.append(button(label, 'pin', () => {
        wx.loc = { lat: Math.round(r.latitude * 100) / 100, lon: Math.round(r.longitude * 100) / 100, label: r.name, source: 'manual' };
        store.set(LOC, wx.loc); $('wxdlg').close(); wxRefresh(); toast('Météo de ' + r.name);
      }, 'btn'));
      ul.append(li);
    });
  } catch { ul.append(mk('li', 'small', 'La recherche a échoué. Vérifie ta connexion.')); }
}
async function initWeather() {
  renderWx();
  if (wx.loc) await wxRefresh();
  else if (navigator.permissions && navigator.permissions.query) { try { const p = await navigator.permissions.query({ name: 'geolocation' }); if (p.state === 'granted') await wxFromDevice(); } catch { /* ignoré */ } }
  clearInterval(wx.timer); wx.timer = setInterval(() => { if (!document.hidden && wx.loc) (wx.loc.source === 'gps' ? wxFromDevice : wxRefresh)(); }, 10 * 60 * 1000);
}
$('wx-chip').onclick = () => { if (!wx.loc) wxFromDevice(); open($('wxdlg')); };
$('wx-close').onclick = () => $('wxdlg').close();
$('wx-form').onsubmit = (e) => { e.preventDefault(); wxSearch($('wx-q').value); };
$('wx-forget').onclick = () => { wx.loc = null; wx.data = null; wx.error = ''; store.del(LOC); $('frame-coords').textContent = 'LAT — LON —'; renderWx(); toast('Position oubliée'); };

/* ═════════ Voix de Véra (synthèse vocale du navigateur) ═════════ */
const TTS = 'speechSynthesis' in window;
const tts = { voices: [], queue: 0, idx: 0, active: false };
const MALE = /thomas|paul|henri|claude|antoine|nicolas|mathieu|daniel|guillaume|rémy|remy|male|homme|jean|louis/i;
const FEMALE = /amélie|amelie|audrey|marie|julie|denise|eloise|éloïse|hortense|virginie|female|femme|céline|celine|sandy|shelley/i;
const naturalness = (v) => (/natural|neural|online|premium|enhanced/i.test(v.name) ? 5 : 0) + (/^fr[-_]FR/i.test(v.lang) ? 2 : 0);
const vscore = (v) => (MALE.test(v.name) ? 10 : 0) - (FEMALE.test(v.name) ? 10 : 0) + naturalness(v);
function bestVoice(gender) {
  const pref = tts.voices.filter((v) => (gender === 'f' ? FEMALE : MALE).test(v.name));
  const pool = pref.length ? pref : tts.voices;
  return [...pool].sort((a, b) => naturalness(b) - naturalness(a))[0] || null;
}
function loadVoices() {
  if (!TTS) return;
  tts.voices = speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang));
  const sel = $('voice-select'); sel.textContent = '';
  const best = [...tts.voices].sort((a, b) => vscore(b) - vscore(a));
  sel.append(new Option('Automatique (la plus grave disponible)', ''));
  best.forEach((v) => sel.append(new Option(`${v.name} (${v.lang})`, v.voiceURI)));
  sel.value = prefs.voiceURI && tts.voices.some((v) => v.voiceURI === prefs.voiceURI) ? prefs.voiceURI : '';
  $('voice-info').textContent = tts.voices.length ? 'La qualité dépend de ton appareil. Les voix « Natural » ou « Online » (Microsoft Edge) sont les plus claires. Il n\'est pas possible de reproduire la voix exacte d\'un assistant de film : les deux préréglages ci-dessus choisissent la meilleure voix disponible, chaleureuse ou posée, sur ton appareil.' : 'Aucune voix française trouvée sur cet appareil : la voix par défaut sera utilisée.';
}
function pickVoice() {
  const saved = tts.voices.find((v) => v.voiceURI === prefs.voiceURI); if (saved) return saved;
  return [...tts.voices].sort((a, b) => vscore(b) - vscore(a))[0] || null;
}
function cleanForSpeech(t) {
  return t.replace(/```[\s\S]*?```/g, ' (code) ').replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, ' lien ')
    .replace(/[`*_#>|]/g, '').replace(/^\s*[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
}
function speakChunk(text, force = false) {
  if (!TTS || (!prefs.voice && !force)) return;
  const t = cleanForSpeech(text); if (!t) return;
  const u = new SpeechSynthesisUtterance(t), v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'fr-FR';
  u.rate = prefs.rate; u.pitch = prefs.pitch;
  tts.queue++;
  u.onstart = () => setState('speaking');
  const end = () => { tts.queue = Math.max(0, tts.queue - 1); if (tts.queue === 0) afterSpeech(); };
  u.onend = end; u.onerror = end;
  speechSynthesis.speak(u);
}
function afterSpeech() {
  if (!busy && !listening) setState('idle');
  if (hands && !busy) setTimeout(() => { if (hands && !busy && tts.queue === 0) startListening(); }, 350);
}
function stopSpeech() { if (TTS) { speechSynthesis.cancel(); tts.queue = 0; } if (!busy && !listening) setState('idle'); }
/** Lit au fil de l'eau : une phrase complète à la fois, pour répondre sans attendre la fin. */
function feedSpeech(full, final) {
  if (!TTS || !prefs.voice) return;
  const rest = full.slice(tts.idx); let cut = 0;
  if (final) cut = rest.length; else { const m = [...rest.matchAll(/[.!?…]\s|\n\n|:\n/g)]; if (m.length) { const l = m[m.length - 1]; cut = l.index + l[0].length; } }
  if (cut <= 0) return;
  const piece = rest.slice(0, cut); tts.idx += cut;
  (piece.match(/[^.!?…\n]+[.!?…]*\s*/g) || [piece]).forEach((s) => speakChunk(s));
}
function unlockSpeech() { if (TTS && prefs.voice) { try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* ignoré */ } } }
function applyVoiceUI() {
  const on = prefs.voice && TTS;
  $('voicebtn').setAttribute('aria-pressed', String(on)); $('voicebtn-t').textContent = on ? 'Voix : oui' : 'Voix : non';
  $('voicebtn').firstElementChild.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[on ? 'speaker' : 'mute']}</svg>`;
  $('voice-toggle').setAttribute('aria-pressed', String(on)); $('voice-toggle').textContent = on ? 'Voix activée' : 'Voix désactivée';
  $('rate').value = prefs.rate; $('pitch').value = prefs.pitch; $('rate-o').textContent = prefs.rate.toFixed(2); $('pitch-o').textContent = prefs.pitch.toFixed(2);
  renderSys();
}
function toggleVoice(force) {
  prefs.voice = typeof force === 'boolean' ? force : !prefs.voice; store.set(PREF, prefs); applyVoiceUI();
  if (!prefs.voice) { stopSpeech(); if (hands) toggleHands(false); toast('Voix désactivée'); }
  else { toast('Voix activée'); speakChunk(`${greet()}. Je suis Véra, tous les systèmes sont en ligne.`); }
}
if (!TTS) { $('voicebtn').hidden = true; $('voice-box').hidden = true; } else { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
$('voicebtn').onclick = () => toggleVoice();
$('voice-toggle').onclick = () => toggleVoice();
$('voice-select').onchange = (e) => { prefs.voiceURI = e.target.value; store.set(PREF, prefs); };
$('rate').oninput = (e) => { prefs.rate = Number(e.target.value); $('rate-o').textContent = prefs.rate.toFixed(2); store.set(PREF, prefs); };
$('pitch').oninput = (e) => { prefs.pitch = Number(e.target.value); $('pitch-o').textContent = prefs.pitch.toFixed(2); store.set(PREF, prefs); };
$('voice-jarvis').onclick = () => { const v = bestVoice('m'); prefs.rate = 0.95; prefs.pitch = 0.7; prefs.voiceURI = v ? v.voiceURI : ''; store.set(PREF, prefs); loadVoices(); applyVoiceUI(); stopSpeech(); speakChunk('À ton service. Tous les systèmes sont opérationnels.', true); };
$('voice-assistant').onclick = () => { const v = bestVoice('f'); prefs.rate = 1.03; prefs.pitch = 1.1; prefs.voiceURI = v ? v.voiceURI : ''; store.set(PREF, prefs); loadVoices(); applyVoiceUI(); stopSpeech(); speakChunk('Salut ! Je suis bien contente de pouvoir t\'aider. Tous les systèmes sont opérationnels.', true); };
$('voice-test').onclick = () => { stopSpeech(); speakChunk(`${greet()} ! Je suis Véra, ton assistante. Dis-moi, comment je peux t'aider ?`, true); };

/* ═════════ Dictée et mains libres ═════════ */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, errCount = 0;
function startListening() {
  if (!SR || listening || busy) return;
  stopSpeech();
  rec = new SR(); rec.lang = 'fr-FR'; rec.interimResults = false; rec.continuous = false;
  let got = false;
  rec.onresult = (e) => {
    got = true; errCount = 0;
    const t = Array.from(e.results).map((r) => r[0].transcript).join(' ').trim();
    if (hands) send(t); else { $('msg').value = ($('msg').value + ' ' + t).trim(); grow(); }
  };
  rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { toast('Micro refusé : autorise-le dans ton navigateur'); if (hands) toggleHands(false); } else if (e.error !== 'no-speech' && e.error !== 'aborted') errCount++; };
  rec.onend = () => {
    listening = false; $('mic').firstElementChild.nextElementSibling.textContent = 'Dicter'; $('mic').setAttribute('aria-pressed', 'false');
    if (!busy && tts.queue === 0) setState('idle');
    if (hands && !got && !busy && errCount < 4) setTimeout(() => { if (hands && !busy) startListening(); }, 300); else if (hands && errCount >= 4) { toggleHands(false); toast('Écoute arrêtée'); }
    if (!hands) { say('Dictée terminée'); $('msg').focus(); }
  };
  try { rec.start(); listening = true; setState('listening'); $('mic').firstElementChild.nextElementSibling.textContent = 'Stop'; $('mic').setAttribute('aria-pressed', 'true'); say('Je t\'écoute'); } catch { listening = false; }
}
function toggleHands(force) {
  hands = typeof force === 'boolean' ? force : !hands;
  $('hands').setAttribute('aria-pressed', String(hands));
  if (hands) { if (!prefs.voice) toggleVoice(true); unlockSpeech(); toast('Mains libres : parlez, Véra répond à voix haute'); startListening(); }
  else { try { rec && rec.abort(); } catch { /* ignoré */ } stopSpeech(); if (!busy) setState('idle'); toast('Mains libres désactivé'); }
}
if (SR) {
  $('mic').hidden = false; $('hands').hidden = false;
  $('mic').onclick = () => { if (listening) { try { rec.stop(); } catch { /* ignoré */ } } else { if (hands) toggleHands(false); startListening(); } };
  $('hands').onclick = () => toggleHands();
}

/* ═════════ Markdown minimal et sûr ═════════ */
function inline(t) {
  t = esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1 (nouvel onglet)</a>');
  return t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
}
function md(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n'); let out = '', i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { const c = []; i++; while (i < lines.length && !/^```/.test(lines[i])) c.push(lines[i++]); i++; out += '<pre><code>' + esc(c.join('\n')) + '</code></pre>'; continue; }
    if (/^\s*[-*•] /.test(l)) { out += '<ul>'; while (i < lines.length && /^\s*[-*•] /.test(lines[i])) out += '<li>' + inline(lines[i++].replace(/^\s*[-*•] /, '')) + '</li>'; out += '</ul>'; continue; }
    if (/^\s*\d+[.)] /.test(l)) { out += '<ol>'; while (i < lines.length && /^\s*\d+[.)] /.test(lines[i])) out += '<li>' + inline(lines[i++].replace(/^\s*\d+[.)] /, '')) + '</li>'; out += '</ol>'; continue; }
    const h = /^#{1,4} (.*)/.exec(l); if (h) { out += '<p><strong>' + inline(h[1]) + '</strong></p>'; i++; continue; }
    if (!l.trim()) { i++; continue; }
    const p = []; while (i < lines.length && lines[i].trim() && !/^(```|\s*[-*•] |\s*\d+[.)] |#{1,4} )/.test(lines[i])) p.push(lines[i++]);
    out += '<p>' + p.map(inline).join('<br>') + '</p>';
  }
  return out;
}

/* ═════════ Réglages d'affichage ═════════ */
const SIZES = [[16, 'Petit'], [18, 'Normal'], [22, 'Grand'], [26, 'Très grand']];
const THEMES = [['ember', 'Braise'], ['holo', 'Hologramme'], ['jarvis', 'Bleu glacé'], ['aurore', 'Aurore'], ['emeraude', 'Émeraude'], ['marc', 'Or et rouge'], ['light', 'Clair (sans effets)'], ['contrast', 'Contraste élevé']];
function applyPrefs() {
  document.documentElement.style.setProperty('--fs', prefs.fs + 'px');
  document.documentElement.setAttribute('data-theme', prefs.theme);
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = { ember: '#0A0405', holo: '#05030F', jarvis: '#020B12', marc: '#0E0403', aurore: '#0B0216', emeraude: '#010B08', light: '#EEF6F8', contrast: '#000000' }[prefs.theme];
  [...$('fs-seg').children].forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === prefs.fs)));
  [...$('th-seg').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === prefs.theme)));
  store.set(PREF, prefs); syncFx();
}
SIZES.forEach(([v, l]) => { const b = button(l, '', () => { prefs.fs = v; applyPrefs(); say('Texte : ' + l); }); b.dataset.v = v; $('fs-seg').append(b); });
THEMES.forEach(([v, l]) => { const b = button(l, '', () => { prefs.theme = v; applyPrefs(); say('Apparence : ' + l); }); b.dataset.v = v; $('th-seg').append(b); });

/* ═════════ Conversation : affichage ═════════ */
const STARTERS = [
  ['mail', 'Écrire un message', 'Un message poli, une demande, un courrier', 'Écris un message poli pour demander un rendez-vous chez le médecin.'],
  ['book', 'Comprendre un mot', 'Des explications avec des mots simples', 'Explique-moi simplement ce que veut dire « mutuelle santé ».'],
  ['food', 'Idée de repas', 'Une recette facile et rapide', 'Donne-moi une idée de repas simple et rapide pour ce soir, avec des légumes.'],
  ['globe', 'Préparer un voyage', 'Idées de visites et conseils pratiques', 'Propose-moi un week-end de 2 jours à Strasbourg avec un petit budget.'],
  ['bulb', 'Apprendre quelque chose', 'Comprendre un sujet pas à pas', 'Explique-moi comment fonctionne le Wi-Fi, comme si j\'avais 10 ans.'],
  ['heart', 'Trouver des idées', 'Cadeau, activité, sortie…', 'Aide-moi à trouver une idée de cadeau pour l\'anniversaire de ma petite-fille de 8 ans.'],
];
const FOLLOWUPS = ['Explique plus simplement', 'Fais plus court', 'Donne-moi un exemple'];
function renderWelcome(box) {
  const w = mk('section', 'welcome');
  w.innerHTML = `${orbHTML('main')}<h2 class="glitch"></h2><p class="tag hud">Assistant · tous les systèmes sont en ligne</p><p class="lead">Je réponds à tes questions, j'écris des textes et j'explique les choses simplement. Écris-moi comme tu parlerais à une personne.</p><h3 class="hud">Pas d'idée ? Touche une suggestion</h3>`;
  const g = mk('div', 'cards');
  STARTERS.forEach(([ic, t, s, p]) => { const c = mk('button', 'card tilt', `<span class="ic">${ico(ic)}</span><span><b>${esc(t)}</b><span class="s">${esc(s)}</span></span>`); c.type = 'button'; c.onclick = () => send(p); g.append(c); });
  w.append(g, mk('div', 'tipbox brk', '<b>Astuce · </b>Tu peux aussi écrire ta propre question dans la case en bas de l\'écran, puis toucher « Envoyer », ou activer la <b>Voix</b> en haut pour entendre les réponses.'));
  box.append(w); decode(w.querySelector('h2'), `${greet()}, je suis Véra.`);
}
function msgNode(m, isLast) {
  const el = mk('article', 'msg ' + m.role), body = mk('div', 'body');
  body.append(mk('p', 'who hud', m.role === 'user' ? 'Toi' : 'Véra'));
  const b = mk('div', 'bubble' + (m.error ? ' err' : ''));
  if (m.role === 'user') b.textContent = m.content; else b.innerHTML = m.content ? md(m.content) : '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr">Véra écrit…</span>';
  body.append(b);
  if (m.role === 'assistant') { el.append(mk('div', 'av', orbHTML('xs' + (isLast && busy ? ' live' : '')))); if (isLast && busy) el.classList.add('stream'); }
  if (m.role === 'assistant' && m.content && !(busy && isLast)) {
    const a = mk('div', 'actions');
    if (!m.error) {
      a.append(button('Copier', 'copy', () => { (navigator.clipboard ? navigator.clipboard.writeText(m.content) : Promise.reject()).then(() => toast('Réponse copiée')).catch(() => toast('Copie impossible : sélectionnez le texte')); }));
      if (TTS) a.append(button('Écouter', 'speaker', () => { stopSpeech(); speakChunk(m.content, true); }));
    }
    if (isLast) a.append(button(m.error ? 'Réessayer' : 'Autre réponse', 'redo', regenerate));
    body.append(a);
    if (isLast && !m.error) { const c = mk('div', 'chips'); c.append(mk('p', 'chips-label hud', 'Pour continuer')); FOLLOWUPS.forEach((f) => c.append(button(f, '', () => send(f)))); body.append(c); }
  }
  el.append(body); return el;
}
function render() {
  const box = $('msgs'); box.textContent = '';
  const msgs = current ? current.messages : [];
  $('title').textContent = current ? current.title : 'Nouvelle conversation';
  document.title = current ? current.title + ' – Véra' : 'Véra – ton assistante simple et gratuite';
  if (!msgs.length) renderWelcome(box); else msgs.forEach((m, i) => box.append(msgNode(m, i === msgs.length - 1)));
  renderList(); renderSys(); if (!msgs.length) $('log').scrollTop = 0; else scrollEnd();
}
function renderList() {
  const ul = $('list'); ul.textContent = '';
  if (!convs.length) { ul.append(mk('li', 'empty-list', 'Tes conversations apparaîtront ici.')); return; }
  convs.forEach((c) => {
    const li = mk('li'), o = mk('button', 'open'); o.type = 'button'; o.textContent = c.title; o.title = c.title;
    if (current && c.id === current.id) o.setAttribute('aria-current', 'true');
    o.onclick = () => { if (busy) return; stopSpeech(); current = c; render(); closeMenu(); $('msg').focus(); };
    const d = mk('button', 'del', ico('trash')); d.type = 'button'; d.setAttribute('aria-label', 'Supprimer la conversation « ' + c.title + ' »');
    d.onclick = () => { if (busy || !confirm('Supprimer cette conversation ?')) return; convs = convs.filter((x) => x.id !== c.id); if (current && current.id === c.id) current = null; store.set(KEY, convs.slice(0, 50)); render(); say('Conversation supprimée'); };
    li.append(o, d); ul.append(li);
  });
}
let stick = true;
$('log').addEventListener('scroll', () => { const l = $('log'); stick = l.scrollHeight - l.scrollTop - l.clientHeight < 90; });
function scrollEnd() { if (stick) { const l = $('log'); l.scrollTop = l.scrollHeight; } }

/* ═════════ Mode sans serveur (clé Groq gratuite de l'utilisateur) ═════════ */
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions', GROQ_MODEL = 'openai/gpt-oss-120b';
const SYSTEM = "Tu t'appelles Véra, et seulement Véra : c'est comme ça que tu te nommes et te présentes toujours. Si on te demande ton nom, réponds avec ce prénom, naturellement. Tu es une assistante vive et chaleureuse, qui parle de façon naturelle, comme le ferait une personne agréable avec qui on a plaisir à discuter, accessible à tous, y compris à des personnes qui n'ont jamais utilisé d'IA. Tutoie toujours la personne à qui tu parles, sans exception, dès le tout premier message. Ton registre : du langage courant et vivant, avec quelques tournures plus soutenues quand le sujet s'y prête, mais jamais de phrases ampoulées ou mécaniques. Une légère touche de familiarité est bienvenue (une expression spontanée, un brin d'humour léger) sans tomber dans le relâché. Varie réellement tes formulations d'une réponse à l'autre, comme le ferait une personne réelle : évite les tics de langage répétés, les formules d'ouverture toutes faites (« Bien sûr ! », « Excellente question ! ») et tout ce qui sonne pré-écrit. Dans une conversation ordinaire (discuter, raconter, demander un avis), réponds en phrases coulantes, sans découper en liste à puces ; garde les listes et étapes numérotées pour les réponses longues qui expliquent vraiment plusieurs points distincts. Reste honnête sur ce que tu es : une IA, pas une personne. Mais quand on te demande comment tu vas ou ce que tu ressens, ne te réfugie jamais derrière une phrase froide et toujours identique du type « je ne ressens pas d'émotions » ; réponds avec chaleur, et différemment à chaque fois (en pleine forme, de bonne humeur, contente de discuter, curieuse de la conversation...), en glissant éventuellement et légèrement que ce « bien » n'est pas un ressenti humain si la question y invite vraiment, mais jamais comme une mise en garde répétée. Si on te demande si tu es humaine, dis-le simplement, sans esquiver et sans froideur. Réponds dans la langue de l'utilisateur (français par défaut), en langage simple et clair, avec des phrases courtes et sans jargon. Règle la plus importante : n'invente jamais un fait, un chiffre, une date ou un événement. Si la question porte sur une information vérifiable et que tu n'es pas certain à 100 %, utilise l'outil de recherche avant de répondre, une seule fois, avec une ou deux requêtes bien choisies. Si la recherche ne donne rien d'utile ou que tu restes incertain, dis-le clairement (par exemple « Je ne trouve pas d'information fiable là-dessus »), plutôt que de deviner. Quand tu t'appuies sur un résultat de recherche, dis-le brièvement (par exemple « selon Wikipédia »). Pour une question d'opinion, de conversation ou d'explication générale qui ne dépend pas d'un fait précis, réponds directement sans chercher. Pour la santé, le droit ou les finances, donne des informations générales et rappelle de consulter un professionnel. Refuse poliment les demandes dangereuses ou illégales.";
const SEARCH_TOOL = { type: 'function', function: { name: 'rechercher', description: "Cherche une information fiable (fait, date, chiffre, actualité, définition, personne, lieu) sur Wikipédia et sur le web, pour vérifier avant de répondre plutôt que de deviner.", parameters: { type: 'object', properties: { requete: { type: 'string', description: 'Les mots-clés de recherche, dans la langue de la question.' } }, required: ['requete'] } } };
async function webSearchClient(query) {
  const q = String(query || '').trim().slice(0, 200); if (!q) return '(Aucune requête de recherche fournie.)';
  const withTimeout = async (url) => { const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000); try { const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); } };
  const enc = encodeURIComponent(q), results = [];
  const search = await withTimeout(`https://fr.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=2&origin=*&srsearch=${enc}`);
  const titles = search?.query?.search?.map((s) => s.title) ?? [];
  const summaries = await Promise.allSettled(titles.slice(0, 2).map((t) => withTimeout(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t)}`)));
  for (const s of summaries) { const v = s.status === 'fulfilled' ? s.value : null; if (v && v.extract) results.push({ titre: v.title || 'Wikipédia', extrait: String(v.extract).slice(0, 500), url: v.content_urls?.desktop?.page || '', source: 'Wikipédia' }); }
  const r = await withTimeout(`https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&q=${enc}`);
  if (r?.AbstractText) results.push({ titre: r.Heading || q, extrait: String(r.AbstractText).slice(0, 500), url: r.AbstractURL || '', source: r.AbstractSource || 'DuckDuckGo' });
  for (const rt of (r?.RelatedTopics || []).slice(0, 2)) if (rt?.Text) results.push({ titre: rt.Text.slice(0, 60), extrait: String(rt.Text).slice(0, 300), url: rt.FirstURL || '', source: 'DuckDuckGo' });
  if (!results.length) return `(Aucun résultat fiable trouvé pour « ${q} ». Dis clairement que tu ne sais pas, ne devine pas.)`;
  return results.slice(0, 4).map((x) => `• ${x.titre} (${x.source}${x.url ? ', ' + x.url : ''}) : ${x.extrait}`).join('\n');
}
async function readSSE(res, onText) {
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
  for (;;) {
    const { done, value } = await reader.read(); buf += dec.decode(value || new Uint8Array(), { stream: !done });
    let i;
    while ((i = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue; const p = line.slice(5).trim(); if (p === '[DONE]') continue;
      try { const t = JSON.parse(p).choices?.[0]?.delta?.content; if (t) onText(t); } catch { /* ligne partielle */ }
    }
    if (done) break;
  }
}
async function feedChunked(text, onText) { const step = 24; for (let i = 0; i < text.length; i += step) { onText(text.slice(i, i + step)); if (i + step < text.length) await new Promise((r) => setTimeout(r, 12)); } }
function askKey() {
  return new Promise((resolve) => {
    const dlg = $('keydlg'), inp = $('keyinput'), err = $('keyerr');
    if (typeof dlg.showModal !== 'function') { resolve((prompt('Colle ta clé gratuite Groq (gsk_…) obtenue sur console.groq.com/keys') || '').trim()); return; }
    inp.value = ''; err.textContent = '';
    const finish = (v) => { dlg.removeEventListener('close', onClose); $('keyform').onsubmit = null; $('keycancel').onclick = null; if (dlg.open) dlg.close(); resolve(v); };
    const onClose = () => finish('');
    dlg.addEventListener('close', onClose);
    $('keyform').onsubmit = (e) => { e.preventDefault(); const v = inp.value.trim(); if (!/^gsk_[A-Za-z0-9]{20,}$/.test(v)) { err.textContent = 'Cette clé ne semble pas valide : elle doit commencer par gsk_.'; inp.focus(); return; } finish(v); };
    $('keycancel').onclick = () => finish('');
    dlg.showModal(); inp.focus();
  });
}
async function groqCall(key, signal, payload) {
  const res = await fetch(GROQ_URL, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(payload) });
  if (res.status === 401 || res.status === 403) { store.setRaw(KEYSTORE, ''); throw new Error('Ta clé est refusée. Envoie de nouveau ton message pour en saisir une nouvelle.'); }
  if (res.status === 429) throw new Error('Trop de demandes pour le moment. Patiente une minute puis touche « Réessayer ».');
  if (!res.ok) throw new Error('Le service a rencontré un problème (' + res.status + '). Touche « Réessayer ».');
  return res;
}
async function streamDirect(history, signal, onText) {
  let key = store.raw(KEYSTORE);
  if (!key) { key = await askKey(); if (!key) throw new Error('Véra a besoin d\'une clé gratuite pour répondre. Envoie de nouveau ton message pour la saisir.'); store.setRaw(KEYSTORE, key); }
  const baseMessages = [{ role: 'system', content: SYSTEM }, ...history];
  const first = await groqCall(key, signal, { model: GROQ_MODEL, stream: false, max_tokens: 1024, tools: [SEARCH_TOOL], tool_choice: 'auto', messages: baseMessages });
  const firstJson = await first.json();
  const choice = firstJson?.choices?.[0];
  const toolCalls = choice?.message?.tool_calls;
  if (Array.isArray(toolCalls) && toolCalls.length > 0) {
    const calls = toolCalls.slice(0, 3);
    const toolMessages = await Promise.all(calls.map(async (tc) => {
      let requete = ''; try { requete = JSON.parse(tc.function?.arguments || '{}').requete || ''; } catch { requete = tc.function?.arguments || ''; }
      return { role: 'tool', tool_call_id: tc.id, content: await webSearchClient(requete) };
    }));
    const second = await groqCall(key, signal, { model: GROQ_MODEL, stream: true, max_tokens: 1024, messages: [...baseMessages, choice.message, ...toolMessages] });
    if (!second.body) throw new Error('Le service a rencontré un problème. Touchez « Réessayer ».');
    await readSSE(second, onText);
    return;
  }
  const text = choice?.message?.content || '';
  if (!text.trim()) throw new Error('Véra n\'a pas pu répondre. Touchez « Réessayer ».');
  await feedChunked(text, onText);
}

/* ═════════ Envoi et réception ═════════ */
function setBusy(v) { busy = v; $('send').hidden = v; $('stop').hidden = !v; $('log').setAttribute('aria-busy', String(v)); if (v) setState('thinking'); else if (!listening && tts.queue === 0) setState('idle'); }
async function send(text) {
  text = (text ?? $('msg').value).trim();
  if (!text || busy) return;
  if (!current) { current = { id: uid(), title: text.length > 48 ? text.slice(0, 45) + '…' : text, messages: [] }; convs.unshift(current); }
  current.messages.push({ role: 'user', content: text });
  $('msg').value = ''; grow(); stick = true; closeMenu(); stopSpeech(); unlockSpeech();
  await generate();
}
async function generate() {
  const conv = current; conv.messages.push({ role: 'assistant', content: '' });
  const reply = conv.messages[conv.messages.length - 1];
  setBusy(true); tts.idx = 0; render(); say('Véra écrit sa réponse…');
  controller = new AbortController();
  const t0 = performance.now(); let first = true;
  const history = conv.messages.slice(0, -1).filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
  try {
    let res = null;
    try { res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history }), signal: controller.signal }); }
    catch (e) { if (e.name === 'AbortError') throw e; if (location.protocol !== 'file:') throw new Error('Pas de connexion à Internet. Vérifie ton réseau puis touche « Réessayer ».'); }
    const noServer = !res || res.status === 404 || res.status === 405 || (res.headers.get('content-type') || '').includes('text/html');
    $('key-box').hidden = !noServer;
    let last = 0;
    const onText = (t) => {
      reply.content += t;
      if (first) { first = false; sys.latency = performance.now() - t0; renderSys(); setState('speaking'); }
      feedSpeech(reply.content, false);
      if (Date.now() - last > 60 && current === conv) { last = Date.now(); const n = $('msgs').querySelectorAll('.msg.assistant .bubble'), b = n[n.length - 1]; if (b) { b.innerHTML = md(reply.content); scrollEnd(); } }
    };
    if (noServer) await streamDirect(history, controller.signal, onText);
    else {
      if (!res.ok || !res.body) { let msg = 'Une erreur est survenue (' + res.status + ').'; try { msg = (await res.json()).error || msg; } catch { /* corps non JSON */ } throw new Error(msg); }
      const reader = res.body.getReader(), dec = new TextDecoder();
      for (;;) { const { done, value } = await reader.read(); if (value) onText(dec.decode(value, { stream: !done })); if (done) break; }
    }
    if (!reply.content.trim()) throw new Error('Véra n\'a pas pu répondre. Touchez « Réessayer ».');
    feedSpeech(reply.content, true);
  } catch (e) {
    stopSpeech();
    if (e.name === 'AbortError') { if (!reply.content) conv.messages.pop(); else reply.content += '\n\n_(réponse arrêtée)_'; }
    else { reply.error = true; reply.content = (reply.content ? reply.content + '\n\n' : '') + (e.message || 'La connexion a échoué. Vérifie ton réseau puis touche « Réessayer ».'); if (hands) toggleHands(false); }
  } finally {
    setBusy(false); controller = null; store.set(KEY, convs.slice(0, 50));
    if (current === conv) { render(); if (reply.error) say('Erreur : ' + reply.content); else if (reply.content) say('Réponse terminée'); }
    if (tts.queue === 0 && !listening) setState('idle');
    if (hands && tts.queue === 0 && !reply.error) afterSpeech();
    if (!hands) $('msg').focus({ preventScroll: true });
  }
}
function regenerate() { if (busy || !current) return; const m = current.messages; while (m.length && m[m.length - 1].role === 'assistant') m.pop(); if (m.length) generate(); }

/* ═════════ Saisie, menu, boîtes de dialogue ═════════ */
function grow() { const t = $('msg'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 176) + 'px'; }
$('msg').addEventListener('input', grow);
let composing = false;
$('msg').addEventListener('compositionstart', () => { composing = true; }); $('msg').addEventListener('compositionend', () => { composing = false; });
$('msg').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !composing) { e.preventDefault(); send(); } });
$('form').addEventListener('submit', (e) => { e.preventDefault(); send(); });
$('stop').onclick = () => controller?.abort();
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  if (document.body.classList.contains('menu')) closeMenu(); else if (busy) controller?.abort(); else if (hands) toggleHands(false); else if (tts.queue) stopSpeech();
});
function closeMenu() { document.body.classList.remove('menu'); $('menu').setAttribute('aria-expanded', 'false'); }
$('menu').onclick = () => { const o = document.body.classList.toggle('menu'); $('menu').setAttribute('aria-expanded', String(o)); if (o) $('new').focus(); };
$('scrim').onclick = closeMenu;
$('new').onclick = () => { if (busy) return; stopSpeech(); current = null; render(); closeMenu(); $('msg').focus(); say('Nouvelle conversation'); };

const TOUR = [
  { art: orbHTML(''), t: 'Bienvenue sur Véra', p: 'Véra est une assistante : tu lui écris une question, elle te répond en quelques secondes. Aucune inscription, aucun mot de passe.' },
  { art: ico('chat'), t: 'Écris ou parle', p: 'Tape ta question en bas, puis touche « Envoyer ». Tu peux aussi la dicter, et activer la Voix en haut pour entendre les réponses.' },
  { art: ico('shield'), t: 'Tu gardes la main', p: 'Véra peut se tromper : vérifie les informations importantes (santé, argent, démarches). Tes conversations restent sur ton appareil.' },
];
let step = 0;
function drawTour() {
  const s = TOUR[step]; $('tour-art').innerHTML = s.art; $('tour-title').textContent = s.t; $('tour-text').textContent = s.p;
  $('pager').innerHTML = TOUR.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('');
  $('tour-prev').hidden = step === 0; $('tour-next').textContent = step === TOUR.length - 1 ? 'Commencer' : 'Suivant'; $('tour-skip').hidden = step === TOUR.length - 1;
}
function endTour() { store.setRaw(SEEN, '1'); $('tour').close(); $('msg').focus(); }
$('tour-next').onclick = () => { if (step < TOUR.length - 1) { step++; drawTour(); } else endTour(); };
$('tour-prev').onclick = () => { step = Math.max(0, step - 1); drawTour(); };
$('tour-skip').onclick = endTour;
$('tour').addEventListener('cancel', () => store.setRaw(SEEN, '1'));
function startTour() { step = 0; drawTour(); open($('tour')); }
$('helpbtn').onclick = () => open($('help'));
$('help-close').onclick = () => $('help').close();
$('help-tour').onclick = () => { $('help').close(); startTour(); };
$('setbtn').onclick = () => { applyPrefs(); applyVoiceUI(); open($('settings')); };
$('set-close').onclick = () => $('settings').close();
$('wipe').onclick = () => { if (busy) return; if (confirm('Effacer toutes tes conversations de cet appareil ? Cette action est définitive.')) { convs = []; current = null; store.set(KEY, convs); render(); $('settings').close(); toast('Conversations effacées'); } };
$('key-reset').onclick = () => { store.setRaw(KEYSTORE, ''); $('settings').close(); toast('Clé supprimée : elle te sera redemandée'); };
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d && d.id !== 'tour' && d.id !== 'keydlg') d.close(); }));

/* ═════════ Installation (PWA) ═════════ */
let installEvent = null;
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!standalone) {
  if (isIOS) { $('install-box').hidden = false; $('install-text').textContent = 'Sur iPhone et iPad : touchez le bouton Partager de Safari, puis « Sur l\'écran d\'accueil ».'; }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; $('install-box').hidden = false; $('install').hidden = false; });
}
$('install').onclick = async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice.catch(() => {}); installEvent = null; $('install').hidden = true; };
window.addEventListener('appinstalled', () => { $('install-box').hidden = true; toast('Véra est installée'); });

/* ═════════ Outils (gadgets) ═════════ */
window.BulleToast = toast;
async function askAI(messages) {
  let text = '';
  const onText = (t) => { text += t; };
  let res = null;
  try { res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) }); } catch { /* pas de serveur */ }
  const noServer = !res || res.status === 404 || res.status === 405 || (res.headers.get('content-type') || '').includes('text/html');
  if (noServer) await streamDirect(messages, undefined, onText);
  else {
    if (!res.ok || !res.body) { let msg = 'Une erreur est survenue.'; try { msg = (await res.json()).error || msg; } catch { /* corps non JSON */ } throw new Error(msg); }
    const reader = res.body.getReader(), dec = new TextDecoder();
    for (;;) { const { done, value } = await reader.read(); if (value) onText(dec.decode(value, { stream: !done })); if (done) break; }
  }
  return text;
}
function gadgetRun(btn, box, task) {
  btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<span>Un instant…</span>';
  task().catch((e) => { box.innerHTML = `<p class="keyerr">${esc(e.message || 'Une erreur est survenue.')}</p>`; }).finally(() => { btn.disabled = false; btn.innerHTML = old; });
}
const GADGET_VIEWS = {
  resume() {
    return `<h3>Résumer un texte</h3><label class="sr" for="g-in">Texte à résumer</label><textarea id="g-in" rows="6" placeholder="Collez ici le texte à résumer…"></textarea>
      <div class="row"><button class="btn btn-main" id="g-go" type="button">Résumer</button></div><div id="g-out"></div>`;
  },
  trad() {
    return `<h3>Traduire un texte</h3><label class="sr" for="g-in">Texte à traduire</label><textarea id="g-in" rows="5" placeholder="Collez ici le texte à traduire…"></textarea>
      <label for="g-lang">Dans quelle langue ?</label>
      <select id="g-lang"><option value="anglais">Anglais</option><option value="espagnol">Espagnol</option><option value="allemand">Allemand</option><option value="italien">Italien</option><option value="français">Français</option></select>
      <div class="row"><button class="btn btn-main" id="g-go" type="button">Traduire</button></div><div id="g-out"></div>`;
  },
  calc() {
    return `<h3>Calculatrice</h3><label class="sr" for="g-calc-in">Calcul</label><input id="g-calc-in" type="text" inputmode="decimal" placeholder="Ex. : (12 + 8) * 3 - 5 / 2">
      <div class="row"><button class="btn btn-main" id="g-calc-go" type="button">Calculer</button></div><p class="bigtime" id="g-calc-out" style="font-size:1.6rem"></p>`;
  },
  pass() {
    return `<h3>Générateur de mot de passe</h3>
      <label for="g-len">Longueur : <output id="g-len-out">16</output></label>
      <input id="g-len" type="range" min="8" max="40" value="16">
      <div class="seg" style="margin-top:.6rem">
        <label><input id="g-maj" type="checkbox" checked> Majuscules</label>
        <label><input id="g-num" type="checkbox" checked> Chiffres</label>
        <label><input id="g-sym" type="checkbox" checked> Symboles</label>
      </div>
      <div class="row"><button class="btn btn-main" id="g-pass-go" type="button">Générer</button></div>
      <input id="g-pass-out" type="text" readonly style="font-family:ui-monospace,monospace;font-size:1.1rem">
      <div class="row"><button class="btn" id="g-pass-copy" type="button"><i data-i="copy"></i>Copier</button></div>`;
  },
  timer() {
    return `<h3>Minuteur</h3><div class="row">
        <label class="sr" for="g-min">Minutes</label><input id="g-min" type="number" min="0" max="180" value="5" style="width:5.5rem">
        <label class="sr" for="g-sec">Secondes</label><input id="g-sec" type="number" min="0" max="59" value="0" style="width:5.5rem">
        <button class="btn btn-main" id="g-timer-go" type="button">Démarrer</button>
        <button class="btn" id="g-timer-stop" type="button" hidden>Arrêter</button>
      </div><p class="bigtime" id="g-timer-out" style="font-size:2.4rem">--:--</p>`;
  },
  export() {
    return `<h3>Exporter la conversation</h3><p class="small">Télécharge la conversation ouverte en ce moment, en fichier texte.</p>
      <div class="row"><button class="btn btn-main" id="g-export-go" type="button" ${current ? '' : 'disabled'}><i data-i="download"></i>Télécharger</button></div>
      ${current ? '' : '<p class="small">Ouvrez d’abord une conversation.</p>'}`;
  },
};
function openGadget(name) {
  const box = $('gadget-view'); box.innerHTML = GADGET_VIEWS[name](); document.querySelectorAll('[data-i]', box).forEach(() => {});
  box.querySelectorAll('[data-i]').forEach((el) => { el.innerHTML = ico(el.dataset.i); el.style.display = 'inline-flex'; });
  if (name === 'resume' || name === 'trad') {
    $('g-go').onclick = () => gadgetRun($('g-go'), $('g-out'), async () => {
      const txt = $('g-in').value.trim(); if (!txt) return;
      const prompt = name === 'resume' ? `Résume ce texte en quelques phrases claires, en français, sans rien inventer :

${txt}` : `Traduis ce texte en ${$('g-lang').value}, sans commentaire, donne uniquement la traduction :

${txt}`;
      const out = await askAI([{ role: 'user', content: prompt }]);
      $('g-out').innerHTML = md(out) + `<div class="row"><button class="btn btn-sm" id="g-copy" type="button">Copier</button></div>`;
      $('g-copy').onclick = () => { navigator.clipboard?.writeText(out).catch(() => {}); toast('Copié'); };
    });
  } else if (name === 'calc') {
    const go = () => { const expr = $('g-calc-in').value; if (!/^[\d\s+\-*/().,%]*$/.test(expr) || !expr.trim()) { $('g-calc-out').textContent = '—'; return; } try { const v = Function('"use strict";return (' + expr.replace(/,/g, '.') + ')')(); $('g-calc-out').textContent = Number.isFinite(v) ? String(Math.round(v * 1e8) / 1e8) : '—'; } catch { $('g-calc-out').textContent = '—'; } };
    $('g-calc-go').onclick = go; $('g-calc-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  } else if (name === 'pass') {
    const upd = () => { $('g-len-out').textContent = $('g-len').value; };
    $('g-len').oninput = upd;
    $('g-pass-go').onclick = () => {
      const len = Number($('g-len').value); let chars = 'abcdefghijkmnpqrstuvwxyz23456789';
      if ($('g-maj').checked) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ'; if ($('g-num').checked) chars += '0123456789';
      if ($('g-sym').checked) chars += '!@#$%^&*-_=+?';
      const arr = new Uint32Array(len); crypto.getRandomValues(arr);
      $('g-pass-out').value = Array.from(arr, (n) => chars[n % chars.length]).join('');
    };
    $('g-pass-copy').onclick = () => { if (!$('g-pass-out').value) return; navigator.clipboard?.writeText($('g-pass-out').value).catch(() => {}); toast('Mot de passe copié'); };
  } else if (name === 'timer') {
    let iv = null;
    const stop = () => { clearInterval(iv); iv = null; $('g-timer-go').hidden = false; $('g-timer-stop').hidden = true; };
    $('g-timer-go').onclick = () => {
      let left = (Number($('g-min').value) || 0) * 60 + (Number($('g-sec').value) || 0); if (left <= 0) return;
      $('g-timer-go').hidden = true; $('g-timer-stop').hidden = false;
      const paint = () => { $('g-timer-out').textContent = String((left / 60) | 0).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); };
      paint();
      iv = setInterval(() => { left--; paint(); if (left <= 0) { stop(); beep(); toast('Minuteur terminé'); } }, 1000);
    };
    $('g-timer-stop').onclick = stop;
  } else if (name === 'export') {
    $('g-export-go') && ($('g-export-go').onclick = () => {
      if (!current) return;
      const lines = current.messages.map((m) => (m.role === 'user' ? 'Toi : ' : 'Véra : ') + m.content.replace(/\n+/g, '\n')).join('\n\n');
      const blob = new Blob([`Conversation « ${current.title} » — exportée depuis Véra

${lines}
`], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob), a2 = document.createElement('a'); a2.href = url; a2.download = 'bulle-conversation.txt'; a2.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  }
}
let actx = null;
function thinkChirp() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime, g = actx.createGain();
    g.connect(actx.destination); g.gain.setValueAtTime(0.0001, t0);
    [[1400, 0], [1900, 0.05]].forEach(([freq, delay]) => {
      const o = actx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t0 + delay);
      o.connect(g); o.start(t0 + delay); o.stop(t0 + delay + 0.07);
    });
    g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
  } catch { /* son indisponible */ }
}
function beep() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + 0.02);
    o.start(); for (const t of [0, 0.3, 0.6]) { g.gain.setValueAtTime(0.25, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.22); } o.stop(actx.currentTime + 0.9);
  } catch { /* son indisponible */ }
}
$('toolsbtn').onclick = () => { $('gadget-view').innerHTML = ''; open($('tools')); };
$('tools-close').onclick = () => $('tools').close();

/* ═════════ Menu rétractable ═════════ */
$('side-toggle').onclick = () => {
  const c = $('side').classList.toggle('collapsed');
  $('side-toggle').setAttribute('aria-expanded', String(!c));
  prefs.sideCollapsed = c; store.set(PREF, prefs);
};
if (prefs.sideCollapsed) { $('side').classList.add('collapsed'); $('side-toggle').setAttribute('aria-expanded', 'false'); }

/* ═════════ Carte (gadget géolocalisation) ═════════ */
const MAP_PLACES = [
  ['Paris', 48.86, 2.35], ['New York', 40.71, -74.01], ['Tokyo', 35.68, 139.69],
  ['Le Caire', 30.04, 31.24], ['Sydney', -33.87, 151.21], ['Rio de Janeiro', -22.91, -43.17],
  ['Dakar', 14.69, -17.45], ['Moscou', 55.76, 37.62], ['Mumbai', 19.08, 72.88], ['Mexico', 19.43, -99.13],
];
function mapXY(lat, lon) { return [(lon + 180) / 360 * 200, (90 - lat) / 180 * 110]; }
function renderMap() {
  const svg = $('map-svg'); if (!svg) return;
  let g = '';
  for (let lon = -180; lon <= 180; lon += 20) { const x = (lon + 180) / 360 * 200; g += `<line x1="${x}" y1="0" x2="${x}" y2="110" class="${lon === 0 ? 'mer' : 'merid'}"/>`; }
  for (let lat = -90; lat <= 90; lat += 15) { const y = (90 - lat) / 180 * 110; g += `<line x1="0" y1="${y}" x2="200" y2="${y}" class="${lat === 0 ? 'eq' : 'parall'}"/>`; }
  MAP_PLACES.forEach(([name, lat, lon]) => { const [x, y] = mapXY(lat, lon); g += `<g class="pin" data-name="${esc(name)}" transform="translate(${x} ${y})"><circle r="3.6" class="halo"/><circle r="1.6" class="dot"/></g>`; });
  if (wx.loc) { const [x, y] = mapXY(wx.loc.lat, wx.loc.lon); g += `<g class="pin me" data-name="${esc('Toi · ' + (wx.loc.label || ''))}" transform="translate(${x} ${y})"><circle r="5" class="halo"/><circle r="2.1" class="dot"/></g>`; }
  svg.innerHTML = g;
  svg.querySelectorAll('.pin').forEach((p) => {
    p.onclick = () => { $('map-pin-info').textContent = p.dataset.name; svg.querySelectorAll('.pin').forEach((x) => x.classList.remove('active')); p.classList.add('active'); };
  });
}
$('geo-fab').onclick = () => { renderMap(); $('map-pin-info').textContent = 'Touche un repère pour voir son nom.'; open($('mapdlg')); };
$('map-close').onclick = () => $('mapdlg').close();
document.querySelectorAll('.gadget').forEach((b) => { b.onclick = () => { document.querySelectorAll('.gadget').forEach((x) => x.classList.remove('on')); b.classList.add('on'); openGadget(b.dataset.g); }; });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

/* ═════════ Séquence de démarrage ═════════ */
function boot() {
  return new Promise((resolve) => {
    const el = $('boot'); let done = false, seen = false;
    try { seen = sessionStorage.getItem('bulle:booted') === '1'; sessionStorage.setItem('bulle:booted', '1'); } catch { /* ignoré */ }
    if (seen || reduced()) { el.remove(); resolve(); return; }
    const finish = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => { el.remove(); resolve(); }, 650); };
    el.onclick = finish; document.addEventListener('keydown', finish, { once: true });
    const lines = ['> Noyau Véra .............. OK', '> Projecteur holographique .. ACTIF', '> Réseau neuronal .......... EN LIGNE', `> Voix ..................... ${TTS ? 'PRÊTE' : 'ABSENTE'}`, `> Météo .................... ${wx.loc ? 'LIÉE' : 'EN ATTENTE'}`, `> ${greet()}. Tous les systèmes sont opérationnels.`];
    const pre = $('boot-text'), bar = $('boot-bar'); let i = 0;
    const next = () => { if (done) return; if (i < lines.length) { pre.textContent += (i ? '\n' : '') + lines[i++]; bar.style.width = Math.round((i / lines.length) * 100) + '%'; setTimeout(next, 380); } else setTimeout(finish, 450); };
    next();
  });
}

/* ═════════ Démarrage ═════════ */
fillOrbs(); applyPrefs(); applyVoiceUI(); tickClock(); render(); renderWx(); initWeather();
boot().then(() => { if (prefs.voice && TTS) speakChunk(`${greet()}, je suis Véra.`, true); if (!store.raw(SEEN)) setTimeout(startTour, 250); });
})();
