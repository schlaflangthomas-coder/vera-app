/* Véra · moteur 3D maison : canvas 2D + projection en perspective, aucune bibliothèque.
   - Orbes holographiques (sphère de particules, globe filaire, anneaux gyroscopiques, noyau, radar)
   - Décor : sol quadrillé en fuite, champ d'étoiles « hyperespace », polyèdres flottants
   Tout réagit à l'état de l'IA (repos, réflexion, parole, écoute) et au thème de couleurs. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, PHI = (1 + Math.sqrt(5)) / 2;
  const mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const hex = (s, d) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(s || '').trim()); if (!m) return d; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  const W = { t: 0, state: 'idle', flat: false, still: mqRM.matches, fxOn: true, pal: [], tint: null, px: 0.5, py: 0.5, warp: 0, low: false, floorZ: 0, floorN: 0 };
  const DEF = [[56, 232, 255], [255, 79, 216], [138, 108, 255], [61, 255, 162], [255, 185, 56]];
  // Réglages par état : vitesse, relief, tourbillon, contraction, radar, vitesse du décor, couleurs (indices dans la palette c1…c5)
  const MODES = {
    idle:      { spin: 0.35, amp: 0.035, twist: 0,    pull: 0,    sweep: 0.5, warp: 0,    pal: [0, 2, 1] },
    thinking:  { spin: 1.5,  amp: 0.07,  twist: 1,    pull: 0.06, sweep: 2.6, warp: 1,    pal: [2, 1, 4] },
    speaking:  { spin: 0.65, amp: 0.17,  twist: 0.12, pull: 0,    sweep: 1,   warp: 0.35, pal: [4, 1, 0] },
    listening: { spin: 0.45, amp: 0.05,  twist: 0,    pull: 0.14, sweep: 1.3, warp: 0.15, pal: [3, 0, 2] },
  };

  function readTheme() {
    const root = document.documentElement, cs = getComputedStyle(root);
    W.pal = [1, 2, 3, 4, 5].map((i, k) => hex(cs.getPropertyValue('--c' + i), DEF[k]));
    const th = root.dataset.theme;
    W.flat = th === 'light' || th === 'contrast';
    W.fxOn = !W.flat && !W.still;
    if (!W.tint) W.tint = MODES.idle.pal.map((i) => W.pal[i].slice());
  }

  /* ───────────── Outils 3D ───────────── */
  let _x = 0, _y = 0, _z = 0;
  function rot(x, y, z, ca, sa, cb, sb) { // rotation autour de Y (a) puis de X (b)
    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
    _x = x1; _y = y * cb - z1 * sb; _z = y * sb + z1 * cb;
  }
  const GEO = (() => {
    const g = {};
    const edgesBy = (v, len) => { const e = []; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const d = Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]); if (Math.abs(d - len) < 0.02) e.push([i, j]); } return e; };
    const ico = []; for (const a of [-1, 1]) for (const b of [-PHI, PHI]) ico.push([0, a, b], [a, b, 0], [b, 0, a]);
    g.ico = { v: ico.map((p) => { const n = Math.hypot(...p); return p.map((c) => c / n); }), e: edgesBy(ico, 2) };
    const cube = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) cube.push([x, y, z]);
    g.cube = { v: cube.map((p) => p.map((c) => c * 0.62)), e: edgesBy(cube, 2) };
    const oc = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    g.octa = { v: oc, e: edgesBy(oc, Math.SQRT2) };
    const te = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    g.tetra = { v: te.map((p) => p.map((c) => c * 0.7)), e: edgesBy(te, 2 * Math.SQRT2) };
    const ring = [], re = []; for (let i = 0; i < 56; i++) { const a = (i / 56) * TAU; ring.push([Math.cos(a), Math.sin(a), 0]); re.push([i, (i + 1) % 56]); }
    g.ring = { v: ring, e: re };
    return g;
  })();

  /* ───────────── Orbes ───────────── */
  const orbs = new Set();
  let io = null;
  function addOrb(el) {
    if (el._o) return;
    const cv = el.querySelector('canvas'); if (!cv) return;
    const cl = el.classList, q = cl.contains('xs') ? 0 : cl.contains('sm') ? 1 : 2;
    const N = [44, 130, 520][q];
    const pts = new Float32Array(N * 3), from = new Float32Array(N * 3), ph = new Float32Array(N), bk = new Uint8Array(N);
    const lists = [[], [], [], [], [], []];
    for (let i = 0; i < N; i++) {
      const y = 1 - ((i + 0.5) * 2) / N, r = Math.sqrt(1 - y * y), th = i * 2.39996323;
      pts[i * 3] = Math.cos(th) * r; pts[i * 3 + 1] = y; pts[i * 3 + 2] = Math.sin(th) * r;
      const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), sc = 1.8 + Math.random() * 2.4;
      from[i * 3] = Math.sin(b) * Math.cos(a) * sc; from[i * 3 + 1] = Math.sin(b) * Math.sin(a) * sc; from[i * 3 + 2] = Math.cos(b) * sc;
      ph[i] = Math.random() * TAU; bk[i] = Math.min(5, Math.floor(((y + 1) / 2) * 6)); lists[bk[i]].push(i);
    }
    const o = {
      el, cv, ctx: cv.getContext('2d'), q, N, pts, from, ph, lists, sx: new Float32Array(N), sy: new Float32Array(N), sa: new Float32Array(N), ss: new Float32Array(N),
      t: Math.random() * 20, ay: Math.random() * TAU, asm: W.still ? 1 : 0, asmDur: cl.contains('big') ? 2.6 : q === 2 ? 1.5 : 0.5, mode: null, shock: 0, vis: true,
      cur: { spin: 0.35, amp: 0.035, twist: 0, pull: 0, sweep: 0.5, col: [W.pal[0].slice(), W.pal[2].slice(), W.pal[1].slice()] },
    };
    el._o = o; orbs.add(o);
    if (io) io.observe(el);
    kick();
  }
  function scan() { document.querySelectorAll('.orb').forEach(addOrb); }

  function drawOrb(o, dt) {
    const el = o.el, cssW = el.clientWidth; if (!cssW || !o.vis) return;
    const dpr = Math.min(window.devicePixelRatio || 1, W.low ? 1 : 2), w = Math.round(cssW * dpr);
    if (o.cv.width !== w) { o.cv.width = w; o.cv.height = w; }
    const ctx = o.ctx, cx = w / 2, cy = w / 2, R = w * 0.29, q = o.q, flat = W.flat, cur = o.cur;
    const mode = el.classList.contains('live') ? 'thinking' : el.classList.contains('main') ? W.state : 'idle';
    const M = MODES[mode];
    if (o.mode !== mode) { if (o.mode && !W.still) o.shock = 1; o.mode = mode; }
    const k = W.still ? 1 : 1 - Math.exp(-dt * 4);
    cur.spin = lerp(cur.spin, M.spin, k); cur.amp = lerp(cur.amp, M.amp, k); cur.twist = lerp(cur.twist, M.twist, k);
    cur.pull = lerp(cur.pull, M.pull, k); cur.sweep = lerp(cur.sweep, M.sweep, k);
    for (let j = 0; j < 3; j++) cur.col[j] = mixc(cur.col[j], W.pal[M.pal[j]], k);
    const [c0, c1, c2] = cur.col;
    o.t += dt; o.asm = Math.min(1, o.asm + dt / o.asmDur); o.ay += dt * cur.spin * 0.7;
    const asm = ease(o.asm), t = o.t, ax = 0.38 + Math.sin(t * 0.35) * 0.16;
    const env = 0.5 + 0.5 * Math.sin(t * 8.3) * Math.sin(t * 3.1 + 1.2) * Math.sin(t * 1.7);
    const amp = cur.amp * (mode === 'speaking' ? 0.35 + env * 1.1 : 1);
    const pull = cur.pull * (0.5 + 0.5 * Math.sin(t * 3));
    const F = R * 3.2, cb = Math.cos(ax), sb = Math.sin(ax);

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, w);
    ctx.globalCompositeOperation = flat ? 'source-over' : 'lighter';
    ctx.lineCap = 'round';

    // 1. halo
    let g = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.9);
    g.addColorStop(0, rgba(c1, flat ? 0.1 : 0.2)); g.addColorStop(1, rgba(c1, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);

    // 2. couronne graduée + radar
    if (q >= 1) {
      const tr = R * 1.64;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * cur.sweep * 0.3);
      const n = q === 2 ? 72 : 36;
      ctx.strokeStyle = rgba(c2, 0.75); ctx.lineWidth = Math.max(1, w * 0.004); ctx.beginPath();
      for (let i = 0; i < n; i += q === 2 ? 6 : 6) { const a = (i / n) * TAU, r0 = tr - w * 0.032; ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * tr, Math.sin(a) * tr); }
      ctx.stroke();
      ctx.strokeStyle = rgba(c2, 0.4); ctx.lineWidth = Math.max(1, w * 0.0025); ctx.beginPath();
      for (let i = 0; i < n; i++) { if (i % 6 === 0) continue; const a = (i / n) * TAU, r0 = tr - w * 0.015; ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * tr, Math.sin(a) * tr); }
      ctx.stroke(); ctx.restore();
      if (q === 2 && ctx.createConicGradient) {
        const cg = ctx.createConicGradient(t * cur.sweep, cx, cy);
        cg.addColorStop(0, rgba(c0, 0)); cg.addColorStop(0.16, rgba(c0, flat ? 0.2 : 0.34)); cg.addColorStop(0.165, rgba(c0, 0)); cg.addColorStop(1, rgba(c0, 0));
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, tr - w * 0.03, 0, TAU); ctx.fill();
      }
    }

    // anneaux gyroscopiques : on prépare leurs points
    const RINGS = q === 0 ? [] : q === 1 ? [[1.2, 1.15, 0.5, 1, 0], [1.42, 1.95, -0.4, -1, 1]] : [[1.2, 1.15, 0.5, 1, 0, 0], [1.38, 1.9, -0.4, -1, 1, 0], [1.54, 0.55, 0.3, 1, 2, 1]];
    const ringPts = RINGS.map(([rad, tilt, spd, dir], ri) => {
      const SEG = 72, arr = new Float32Array((SEG + 1) * 3), rz = t * spd * cur.spin * 0.6 * dir + ri * 1.7, rx = tilt + Math.sin(t * 0.5 + ri) * 0.18;
      const cz = Math.cos(rz), sz = Math.sin(rz), cxr = Math.cos(rx), sxr = Math.sin(rx);
      const grow = 0.4 + 0.6 * asm;
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG) * TAU; let x = Math.cos(a) * rad * grow, y = 0, z = Math.sin(a) * rad * grow;
        const y1 = y * cxr - z * sxr, z1 = y * sxr + z * cxr; // rotation X
        const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;    // rotation Z
        // légère rotation globale autour de Y pour que les anneaux « précessent »
        const ca = Math.cos(o.ay * 0.25 * dir), sa = Math.sin(o.ay * 0.25 * dir);
        arr[i * 3] = x2 * ca + z1 * sa; arr[i * 3 + 1] = y2; arr[i * 3 + 2] = -x2 * sa + z1 * ca;
      }
      return arr;
    });
    const strokeRing = (ri, front) => {
      const arr = ringPts[ri], col = cur.col[RINGS[ri][4]], dash = RINGS[ri][5];
      ctx.strokeStyle = rgba(col, front ? 0.95 : 0.28); ctx.lineWidth = Math.max(1, w * (front ? 0.0075 : 0.004));
      if (dash) ctx.setLineDash([w * 0.018, w * 0.014]); else ctx.setLineDash([]);
      ctx.beginPath(); let pen = false;
      for (let i = 0; i <= 72; i++) {
        const zz = arr[i * 3 + 2], isFront = zz < 0;
        if (isFront !== front) { pen = false; continue; }
        const s = F / (F + zz * R), x = cx + arr[i * 3] * R * s, y = cy + arr[i * 3 + 1] * R * s;
        if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.setLineDash([]);
    };
    const sat = (ri, front) => {
      const arr = ringPts[ri], idx = Math.floor(((t * (0.12 + ri * 0.05) * (ri % 2 ? -1 : 1) + ri * 0.31) % 1 + 1) % 1 * 72), zz = arr[idx * 3 + 2];
      if ((zz < 0) !== front) return;
      const s = F / (F + zz * R), x = cx + arr[idx * 3] * R * s, y = cy + arr[idx * 3 + 1] * R * s, rr = w * 0.018 * s, col = cur.col[(ri + 1) % 3];
      ctx.fillStyle = rgba(col, 0.25); ctx.beginPath(); ctx.arc(x, y, rr * 3.2, 0, TAU); ctx.fill();
      ctx.fillStyle = flat ? rgba(col, 1) : 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    };

    // 3. globe filaire (partie arrière des anneaux d'abord)
    for (let i = 0; i < RINGS.length; i++) strokeRing(i, false);
    if (q === 2 && !W.low) {
      const ca = Math.cos(o.ay), sa = Math.sin(o.ay);
      ctx.strokeStyle = rgba(c0, flat ? 0.3 : 0.2); ctx.lineWidth = Math.max(1, w * 0.0028);
      ctx.beginPath();
      for (const ly of [-0.62, -0.31, 0, 0.31, 0.62]) {
        const rr = Math.sqrt(1 - ly * ly); let pen = false;
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * TAU; rot(Math.cos(a) * rr, ly, Math.sin(a) * rr, ca, sa, cb, sb);
          if (_z > 0.3) { pen = false; continue; }
          const s = F / (F + _z * R * 1.02), x = cx + _x * R * 1.02 * s, y = cy + _y * R * 1.02 * s;
          if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
        }
      }
      for (let m = 0; m < 6; m++) {
        const ma = (m / 6) * Math.PI; let pen = false;
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * TAU, lx = Math.cos(a) * Math.cos(ma), ly = Math.sin(a), lz = Math.cos(a) * Math.sin(ma);
          rot(lx, ly, lz, ca, sa, cb, sb);
          if (_z > 0.3) { pen = false; continue; }
          const s = F / (F + _z * R * 1.02), x = cx + _x * R * 1.02 * s, y = cy + _y * R * 1.02 * s;
          if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // 4. sphère de particules
    {
      const ca = Math.cos(o.ay), sa = Math.sin(o.ay), N = o.N, P = o.pts, Fm = o.from;
      for (let i = 0; i < N; i++) {
        const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2];
        const tw = cur.twist ? cur.twist * py * 1.6 * Math.sin(t * 0.9) : 0;
        const c = Math.cos(tw), s2 = Math.sin(tw);
        let x = px * c + pz * s2, z = -px * s2 + pz * c, y = py;
        const disp = amp * Math.sin(o.ph[i] + t * 5 + py * 6) + (mode === 'speaking' ? 0 : 0);
        const rr = (1 + disp) * (1 - pull);
        x *= rr; y *= rr; z *= rr;
        if (asm < 1) { const e = asm, sw = (1 - e) * 2.2; x = lerp(Fm[i * 3], x, e); y = lerp(Fm[i * 3 + 1], y, e); z = lerp(Fm[i * 3 + 2], z, e); const cs = Math.cos(sw), sn = Math.sin(sw); const xx = x * cs + z * sn; z = -x * sn + z * cs; x = xx; }
        rot(x, y, z, ca, sa, cb, sb);
        const s = F / (F + _z * R), front = clamp((-_z + 1) / 2, 0, 1), lit = clamp(0.5 + 0.5 * (-_z * 0.6 - _y * 0.5 - _x * 0.35), 0, 1);
        o.sx[i] = cx + _x * R * s; o.sy[i] = cy + _y * R * s;
        o.sa[i] = (0.12 + 0.88 * Math.pow(front, 1.3)) * (flat ? 0.9 : 0.5 + 0.5 * lit); o.ss[i] = Math.max(dpr * 1.1, (w / 200) * (0.7 + 1.6 * front) * (0.8 + 0.5 * lit) * s);
      }
      for (let b = 0; b < 6; b++) {
        const col = b < 3 ? mixc(c0, c2, b / 2.5) : mixc(c2, c1, (b - 3) / 2.5);
        ctx.fillStyle = rgba(col, 1);
        const L = o.lists[b];
        for (let j = 0; j < L.length; j++) { const i = L[j]; ctx.globalAlpha = o.sa[i]; const sz = o.ss[i]; ctx.fillRect(o.sx[i] - sz / 2, o.sy[i] - sz / 2, sz, sz); }
      }
      ctx.globalAlpha = 1;
    }

    // 5. noyau lumineux
    {
      const pul = mode === 'speaking' ? 0.5 + 0.5 * env : mode === 'thinking' ? 0.5 + 0.5 * Math.sin(t * 6) : 0.5 + 0.5 * Math.sin(t * 1.6);
      const cr = R * (0.4 + 0.15 * pul) * (0.3 + 0.7 * asm), rg = cr * 2.3;
      g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rg);
      g.addColorStop(0, flat ? rgba(c0, 0.95) : 'rgba(255,255,255,.96)'); g.addColorStop(0.16, rgba(c0, 0.85)); g.addColorStop(0.5, rgba(c1, 0.26)); g.addColorStop(1, rgba(c1, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rg, 0, TAU); ctx.fill();
    }

    // 6. icosaèdre interne
    if (q === 2 && !W.low) {
      const ca = Math.cos(-o.ay * 1.7), sa = Math.sin(-o.ay * 1.7), V = GEO.ico.v, pr = [];
      for (const v of V) { rot(v[0], v[1], v[2], ca, sa, Math.cos(t * 0.5), Math.sin(t * 0.5)); const s = F / (F + _z * R); pr.push([cx + _x * R * 0.52 * s, cy + _y * R * 0.52 * s]); }
      ctx.strokeStyle = rgba(c2, 0.6); ctx.lineWidth = Math.max(1, w * 0.0032); ctx.beginPath();
      for (const [i, j] of GEO.ico.e) { ctx.moveTo(pr[i][0], pr[i][1]); ctx.lineTo(pr[j][0], pr[j][1]); }
      ctx.stroke();
    }

    // 7. anneaux : partie avant + satellites
    for (let i = 0; i < RINGS.length; i++) { sat(i, false); strokeRing(i, true); sat(i, true); }

    // 8. onde de choc au changement d'état + balayage « hologramme »
    if (o.shock > 0) {
      o.shock = Math.max(0, o.shock - dt * 1.3);
      ctx.strokeStyle = rgba(c0, o.shock * 0.8); ctx.lineWidth = Math.max(1, w * 0.012 * o.shock);
      ctx.beginPath(); ctx.arc(cx, cy, R * (0.7 + (1 - o.shock) * 1.3), 0, TAU); ctx.stroke();
    }
    if (q === 2 && !flat) {
      const rr = R * 1.05, sy = Math.sin(t * 0.9) * rr, half = Math.sqrt(Math.max(0, rr * rr - sy * sy));
      ctx.strokeStyle = rgba(c0, 0.55); ctx.lineWidth = Math.max(1, w * 0.004);
      ctx.beginPath(); ctx.moveTo(cx - half, cy + sy); ctx.lineTo(cx + half, cy + sy); ctx.stroke();
      ctx.fillStyle = rgba(c0, 0.06); ctx.fillRect(cx - half, cy + sy - w * 0.018, half * 2, w * 0.036);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ───────────── Décor plein écran : tunnel métallique, foyer, braises ───────────── */
  const fx = { cv: null, ctx: null, embers: [], shapes: [], yaw: 0, pit: 0 };
  const RX = 6.6, RY = 4.5, SP = 2.4, NF = 24;
  function fxInit() {
    fx.cv = document.getElementById('fx'); if (!fx.cv) return;
    fx.ctx = fx.cv.getContext('2d');
    const rs = () => ({ x: (Math.random() - 0.5) * 11, y: (Math.random() - 0.5) * 7, z: 2 + Math.random() * 40, k: (Math.random() * 3) | 0, ph: Math.random() * TAU });
    fx.embers = Array.from({ length: 130 }, rs); fx.rs = rs;
    fx.shapes = [
      { g: 'ico', p: [-3.4, 1.5, 9], s: 0.9, r: [0.25, 0.35], c: 0 }, { g: 'octa', p: [3.6, -1.3, 12], s: 1.1, r: [0.3, -0.22], c: 4 },
      { g: 'cube', p: [-2.8, -1.7, 16], s: 1.1, r: [-0.2, 0.28], c: 2 }, { g: 'tetra', p: [2.9, 2.0, 7], s: 0.75, r: [0.32, 0.2], c: 1 },
      { g: 'ring', p: [0, 0, 26], s: 4.6, r: [0.12, 0.3], c: 0, ring: true }, { g: 'ring', p: [0, 0, 33], s: 3.6, r: [-0.1, -0.24], c: 1, ring: true },
    ];
  }
  function drawFx(dt) {
    const cv = fx.cv; if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, W.low ? 1 : 1.5), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const ctx = fx.ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    if (!W.fxOn) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const T = W.tint, k = 1 - Math.exp(-dt * 2.5), M = MODES[W.state];
    for (let j = 0; j < 3; j++) T[j] = mixc(T[j], W.pal[M.pal[j]], k);
    W.warp = lerp(W.warp, M.warp, k);
    const kk2 = 1 - Math.exp(-dt * 3);
    fx.yaw = lerp(fx.yaw, (W.px - 0.5) * 0.5, kk2); fx.pit = lerp(fx.pit, W.py - 0.5, kk2);
    const yaw = fx.yaw + Math.sin(W.t * 0.07) * 0.05, cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const roll = Math.sin(W.t * 0.11) * 0.035 + fx.yaw * 0.14, cr = Math.cos(roll), sr = Math.sin(roll);
    const F = h * 0.85, vx = w / 2, vy = h * 0.42 + fx.pit * h * 0.16;
    let sx = 0, sy = 0, sz = 0, g;
    const P = (X, Y, Z) => { const x = X * cyw + Z * syw, z = -X * syw + Z * cyw; if (z < 0.3) return false; const xr = x * cr - Y * sr, yr = x * sr + Y * cr; sx = vx + (F * xr) / z; sy = vy - (F * yr) / z; sz = z; return true; };

    // foyer incandescent au bout du tunnel
    if (P(0, 0, 90)) {
      const gx = sx, gy = sy, pulse = 0.78 + 0.22 * Math.sin(W.t * (1.3 + W.warp * 5)) * (W.state === 'speaking' ? 1.4 : 1);
      g = ctx.createRadialGradient(gx, gy, 0, gx, gy, h * 0.66);
      g.addColorStop(0, rgba(T[1], 0.42 * pulse)); g.addColorStop(0.22, rgba(T[0], 0.24 * pulse)); g.addColorStop(0.6, rgba(T[2], 0.08)); g.addColorStop(1, rgba(T[2], 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }

    // tunnel : arêtes longitudinales, bandes lumineuses, cadres métalliques
    const sp = 1.1 + W.warp * 7; W.floorZ += (dt * sp) / SP; while (W.floorZ >= 1) { W.floorZ -= 1; W.floorN++; }
    const far = SP * NF, corner = (i, s) => { const a = (i / 8) * TAU + Math.PI / 8; return [Math.cos(a) * RX * s, Math.sin(a) * RY * s]; };
    for (let i = 0; i < 8; i++) {
      const [X, Y] = corner(i, 1), strip = i === 1 || i === 2, low = i === 5 || i === 6;
      if (!P(X, Y, 0.5)) continue; const ax = sx, ay = sy; if (!P(X, Y, far)) continue;
      ctx.strokeStyle = rgba(strip ? T[1] : low ? T[2] : T[0], strip ? 0.5 : low ? 0.34 : 0.2); ctx.lineWidth = Math.max(1, dpr * (strip ? 2.6 : low ? 1.8 : 1));
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(sx, sy); ctx.stroke();
    }
    const poly = (Z, s, al, col, lw) => {
      ctx.strokeStyle = rgba(col, al); ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i < 8; i++) { const [X, Y] = corner(i, s); if (!P(X, Y, Z)) return; if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }
      ctx.closePath(); ctx.stroke();
    };
    for (let kk = NF - 1; kk >= 0; kk--) {
      const Z = (kk + 1 - W.floorZ) * SP, major = (kk + W.floorN) % 4 === 0, fade = Math.pow(1 - Z / far, 1.5);
      poly(Z, 1, fade * (major ? 0.6 : 0.2), major ? T[1] : T[0], Math.max(1, dpr * (major ? 2.4 : 1)));
      if (major) {
        poly(Z + 0.45, 0.9, fade * 0.45, T[2], Math.max(1, dpr * 1.2));
        ctx.strokeStyle = rgba(T[1], fade * 0.3); ctx.lineWidth = Math.max(1, dpr); ctx.beginPath();
        for (let i = 0; i < 8; i++) { const [X, Y] = corner(i, 1), [X2, Y2] = corner(i, 0.9); if (!P(X, Y, Z)) continue; const ax = sx, ay = sy; if (!P(X2, Y2, Z + 0.45)) continue; ctx.moveTo(ax, ay); ctx.lineTo(sx, sy); }
        ctx.stroke();
      }
    }

    // polyèdres et anneaux dans le tunnel
    if (!W.low) {
      ctx.lineWidth = Math.max(1, dpr * 1.2);
      for (const S of fx.shapes) {
        const geo = GEO[S.g], a = W.t * S.r[0], b = W.t * S.r[1], ca = Math.cos(b), sa = Math.sin(b), cb = Math.cos(a), sb = Math.sin(a);
        const bob = Math.sin(W.t * 0.5 + S.p[0]) * 0.25, pr = []; let zAvg = 0, ok = true;
        for (const v of geo.v) {
          rot(v[0], v[1], v[2], ca, sa, cb, sb);
          if (!P(S.p[0] + _x * S.s, S.p[1] + bob + _y * S.s, S.p[2] + _z * S.s)) { ok = false; break; }
          pr.push([sx, sy]); zAvg += sz;
        }
        if (!ok) continue; zAvg /= pr.length;
        ctx.strokeStyle = rgba(W.pal[S.c], clamp(1 - zAvg / 40, 0.1, 0.9) * (S.ring ? 0.45 : 0.3));
        ctx.beginPath(); for (const [i, j] of geo.e) { ctx.moveTo(pr[i][0], pr[i][1]); ctx.lineTo(pr[j][0], pr[j][1]); } ctx.stroke();
      }
    }

    // braises : montent doucement, filent vers vous quand l'IA réfléchit
    const n = W.low ? 60 : fx.embers.length, trail = 0.1 + W.warp * 2.4;
    for (let i = 0; i < n; i++) {
      const s = fx.embers[i];
      s.z -= dt * (1 + W.warp * 14); s.y += dt * 0.18; s.x += Math.sin(W.t * 0.7 + s.ph) * dt * 0.25;
      if (s.z < 0.6 || s.y > 4.5) Object.assign(s, fx.rs(), { z: 40 });
      if (!P(s.x, s.y, s.z)) continue; const ax = sx, ay = sy, az = sz; if (!P(s.x, s.y, s.z + trail)) continue;
      const flick = 0.55 + 0.45 * Math.sin(W.t * 6 + s.ph), col = s.k === 0 ? [255, 236, 200] : s.k === 1 ? W.pal[0] : W.pal[1];
      ctx.strokeStyle = rgba(col, clamp(1 - az / 40, 0.05, 0.8) * flick * clamp((az - 2) / 7, 0, 1)); ctx.lineWidth = Math.max(dpr, (F * 0.011) / az);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(sx + 0.01, sy + 0.01); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ───────────── Boucle ───────────── */
  let raf = 0, last = 0, slow = 0;
  function frame(now) {
    raf = 0;
    const dt = W.still ? 0.016 : Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!document.hidden) {
      W.t += W.still ? 0 : dt;
      if (!W.still) { if (dt > 0.026) slow++; else slow = Math.max(0, slow - 1); if (slow > 140 && !W.low) W.low = true; }
      drawFx(dt);
      for (const o of orbs) { if (!o.el.isConnected) { orbs.delete(o); if (io) io.unobserve(o.el); continue; } drawOrb(o, dt); }
    }
    if (!W.still) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* ───────────── Entrées : souris, inclinaison des cartes, thème, état ───────────── */
  let tiltEl = null, parQ = false;
  const untilt = (el) => { if (el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); } };
  addEventListener('pointermove', (e) => {
    W.px = e.clientX / innerWidth; W.py = e.clientY / innerHeight;
    if (!parQ) { parQ = true; requestAnimationFrame(() => { parQ = false; const wl = document.querySelector('.welcome'); if (wl) { wl.style.setProperty('--mx', (W.px - 0.5).toFixed(3)); wl.style.setProperty('--my', (W.py - 0.5).toFixed(3)); } }); }
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const t = e.target.closest ? e.target.closest('.tilt') : null;
    if (t !== tiltEl) { untilt(tiltEl); tiltEl = t; }
    if (t) { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; t.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); t.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg'); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { untilt(tiltEl); tiltEl = null; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  mqRM.addEventListener && mqRM.addEventListener('change', () => { W.still = mqRM.matches; readTheme(); kick(); });
  addEventListener('resize', () => kick());

  let scanQueued = false;
  function init() {
    readTheme(); fxInit();
    if ('IntersectionObserver' in window) io = new IntersectionObserver((es) => es.forEach((e) => { if (e.target._o) e.target._o.vis = e.isIntersecting; }), { rootMargin: '80px' });
    scan();
    new MutationObserver(() => { if (scanQueued) return; scanQueued = true; requestAnimationFrame(() => { scanQueued = false; scan(); }); }).observe(document.documentElement, { childList: true, subtree: true });
    kick();
  }
  window.Bulle3D = {
    setState(s) { if (MODES[s]) { W.state = s; kick(); } },
    refresh() { readTheme(); kick(); },
    scan, kick,
    get lowPower() { return W.low; },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
