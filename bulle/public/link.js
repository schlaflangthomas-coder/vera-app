/* Véra · Lien entre appareils
   Connexion directe (WebRTC) entre deux appareils, SANS passer par aucun serveur.
   Rien ne se fait sans action volontaire des deux côtés :
   - l'appareil A crée un code, l'appareil B doit le COLLER lui-même pour répondre,
   - A doit COLLER la réponse de B pour que la liaison s'ouvre.
   Tant que ces deux étapes n'ont pas été faites à la main, aucune donnée ne circule.
   Une fois reliés, on peut s'envoyer un texte, un lien ou un fichier (image, vidéo…) ;
   l'appareil qui reçoit garde la main : rien ne s'affiche en plein écran tout seul,
   il doit lui-même ouvrir ce qu'on lui envoie. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const STUN = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
  const CHUNK = 16 * 1024;

  function toast(t) { if (window.BulleToast) { window.BulleToast(t); return; } const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  async function waitIce(pc) {
    if (pc.iceGatheringState === 'complete') return;
    await new Promise((res) => {
      const t = setTimeout(res, 2500); // au cas où le réseau bloque certains serveurs : on part avec ce qu'on a
      pc.addEventListener('icegatheringstatechange', function h() { if (pc.iceGatheringState === 'complete') { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', h); res(); } });
    });
  }
  const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  const unb64 = (s) => JSON.parse(decodeURIComponent(escape(atob(s.trim()))));

  let pc = null, dc = null, role = null, incoming = null;

  function setupDC(ch) {
    dc = ch; dc.binaryType = 'arraybuffer';
    dc.onopen = () => { $('link-steps').hidden = true; $('link-connected').hidden = false; toast('Appareils reliés'); };
    dc.onclose = () => { toast('Liaison terminée'); $('link-steps').hidden = false; $('link-connected').hidden = true; reset(); };
    dc.onmessage = (e) => {
      if (typeof e.data === 'string') {
        let msg; try { msg = JSON.parse(e.data); } catch { return; }
        if (msg.type === 'text') addReceived({ kind: 'text', text: msg.text });
        else if (msg.type === 'file-meta') incoming = { ...msg, chunks: [], got: 0 };
        else if (msg.type === 'file-end' && incoming) { const blob = new Blob(incoming.chunks, { type: incoming.mime || 'application/octet-stream' }); addReceived({ kind: 'file', name: incoming.name, blob }); incoming = null; }
      } else if (incoming) { incoming.chunks.push(e.data); incoming.got += e.data.byteLength; }
    };
  }
  function addReceived(it) {
    const li = document.createElement('li');
    if (it.kind === 'text') {
      const isUrl = /^https?:\/\//i.test(it.text.trim());
      li.innerHTML = `<b>Message reçu :</b> ${isUrl ? `<a href="${esc(it.text)}" target="_blank" rel="noopener">${esc(it.text)}</a>` : `<span>${esc(it.text)}</span>`}`;
    } else {
      const url = URL.createObjectURL(it.blob);
      li.innerHTML = `<b>Fichier reçu :</b> ${esc(it.name || 'fichier')} <button class="btn btn-sm" type="button"><span>Ouvrir</span></button>`;
      li.querySelector('button').onclick = () => window.open(url, '_blank');
    }
    $('link-received').prepend(li);
    toast('Nouvel élément reçu — touchez « Ouvrir » pour le voir');
  }
  function mkPc() {
    pc = new RTCPeerConnection(STUN);
    pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) toast('Connexion interrompue'); };
    return pc;
  }
  function reset() { try { dc && dc.close(); } catch { /* ignoré */ } try { pc && pc.close(); } catch { /* ignoré */ } pc = null; dc = null; role = null; incoming = null; }

  async function create() {
    reset(); role = 'a'; mkPc(); setupDC(pc.createDataChannel('bulle'));
    await pc.setLocalDescription(await pc.createOffer());
    await waitIce(pc);
    $('link-code-out').value = b64(pc.localDescription);
    $('link-join-box').hidden = true; $('link-code-box').hidden = false;
  }
  function join() { reset(); role = 'b'; $('link-code-box').hidden = true; $('link-join-box').hidden = false; }
  async function joinGo() {
    const code = $('link-join-in').value; if (!code.trim()) return;
    mkPc(); pc.ondatachannel = (e) => setupDC(e.channel);
    try { await pc.setRemoteDescription(unb64(code)); } catch { toast('Ce code ne semble pas valide'); return; }
    await pc.setLocalDescription(await pc.createAnswer());
    await waitIce(pc);
    $('link-accept-out').value = b64(pc.localDescription);
    $('link-accept-box').hidden = false;
  }
  async function answerGo() {
    const code = $('link-answer-in').value; if (!code.trim() || !pc) return;
    try { await pc.setRemoteDescription(unb64(code)); } catch { toast('Ce code ne semble pas valide'); }
  }

  function sendText(e) {
    e.preventDefault(); const inp = $('link-text-in'), v = inp.value.trim();
    if (!v || !dc || dc.readyState !== 'open') return;
    dc.send(JSON.stringify({ type: 'text', text: v })); inp.value = ''; toast('Envoyé');
  }
  async function sendFile() {
    const f = $('link-file-in').files[0]; if (!f || !dc || dc.readyState !== 'open') return;
    if (f.size > 120 * 1024 * 1024) { toast('Ce fichier est trop volumineux (120 Mo maximum)'); return; }
    const id = Date.now() + '';
    dc.send(JSON.stringify({ type: 'file-meta', id, name: f.name, mime: f.type, size: f.size }));
    const box = $('link-progress'), bar = box.querySelector('i'), t = $('link-progress-t'); box.hidden = false;
    const buf = await f.arrayBuffer(); let off = 0;
    while (off < buf.byteLength) {
      if (dc.bufferedAmount > 4 * CHUNK) { await new Promise((r) => setTimeout(r, 15)); continue; }
      const slice = buf.slice(off, off + CHUNK); dc.send(slice); off += slice.byteLength;
      const pct = Math.round((off / buf.byteLength) * 100); bar.style.width = pct + '%'; t.textContent = pct + ' %';
      if (off % (CHUNK * 8) === 0) await new Promise((r) => setTimeout(r, 0));
    }
    dc.send(JSON.stringify({ type: 'file-end', id }));
    setTimeout(() => { box.hidden = true; bar.style.width = '0%'; }, 700);
    $('link-file-in').value = ''; toast('Fichier envoyé');
  }

  function openDlg() { reset(); $('link-code-box').hidden = true; $('link-join-box').hidden = true; $('link-accept-box').hidden = true; $('link-steps').hidden = false; $('link-connected').hidden = true; $('link-received').innerHTML = ''; const d = $('linkdlg'); if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  function closeDlg() { const d = $('linkdlg'); if (d.open) d.close(); reset(); }

  $('linkbtn') && ($('linkbtn').onclick = openDlg);
  $('link-close') && ($('link-close').onclick = closeDlg);
  $('linkdlg') && $('linkdlg').addEventListener('close', reset);
  $('link-create') && ($('link-create').onclick = create);
  $('link-join') && ($('link-join').onclick = join);
  $('link-join-go') && ($('link-join-go').onclick = joinGo);
  $('link-answer-go') && ($('link-answer-go').onclick = answerGo);
  $('link-code-copy') && ($('link-code-copy').onclick = () => { $('link-code-out').select(); navigator.clipboard?.writeText($('link-code-out').value).catch(() => {}); toast('Code copié'); });
  $('link-accept-copy') && ($('link-accept-copy').onclick = () => { $('link-accept-out').select(); navigator.clipboard?.writeText($('link-accept-out').value).catch(() => {}); toast('Code copié'); });
  $('link-text-form') && $('link-text-form').addEventListener('submit', sendText);
  $('link-file-in') && $('link-file-in').addEventListener('change', sendFile);
})();
