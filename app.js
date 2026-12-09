/* =========================================================
   EDITH · Mission Control website
   Plain JavaScript, no build step.
   ========================================================= */
'use strict';

/* ---------------- CONFIG (edit here) ---------------- */
const CONFIG = {
  instagram: 'https://www.instagram.com/edith2026_',
  tiktok: 'https://www.tiktok.com/@_edith2026',
  linkedin: 'https://www.linkedin.com/in/edith-cansat-09253a452',
  // Mission Day: 12 December 2026, 00:00 Bahrain time (UTC+3)
  missionDate: new Date('2026-12-12T00:00:00+03:00'),
  // Countdown progress bar start (used only for the progress bar)
  journeyStart: new Date('2026-01-01T00:00:00+03:00'),
  // Put your final public website address here once it is online.
  // If left empty, the current page address is used.
  siteUrl: 'https://1teamedith1-dot.github.io/'
};
function siteUrl() {
  if (CONFIG.siteUrl) return CONFIG.siteUrl;
  return location.origin + location.pathname.replace(/index\.html$/, '');
}
function siteLabel() { return siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, ''); }

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove(); return ok;
  }
}
async function copySiteLink() {
  const ok = await copyText(siteUrl());
  toast(ok ? 'Website link copied! Paste it in your story with the Link sticker.' : 'Could not copy. The link is: ' + siteUrl());
}
async function shareSite() {
  const data = { title: 'EDITH · CanSat Mission', text: 'Follow Team EDITH from Bahrain Polytechnic on their CanSat mission!', url: siteUrl() };
  if (navigator.share) {
    try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  copySiteLink();
}

/* ---------------- social icons ---------------- */
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2M12 0C8.7 0 8.3 0 7.1.1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.1 1.4C1.3 2.6.9 3.3.6 4.1.3 4.9.1 5.8.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.1 1.3.3 2.2.6 2.9.3.8.7 1.5 1.4 2.1.7.7 1.3 1.1 2.1 1.4.8.3 1.6.5 2.9.6 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c1.3-.1 2.2-.3 2.9-.6.8-.3 1.5-.7 2.1-1.4.7-.7 1.1-1.3 1.4-2.1.3-.8.5-1.6.6-2.9.1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.1-1.3-.3-2.2-.6-2.9-.3-.8-.7-1.5-1.4-2.1C21.4 1.3 20.7.9 19.9.6 19.1.3 18.2.1 16.9.1 15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 6.7a5.6 5.6 0 0 1-3.4-1.2A5.6 5.6 0 0 1 14 1.2h-3.6v14.6a3.1 3.1 0 1 1-2.2-3V9.1a6.7 6.7 0 1 0 5.8 6.7V8.4a9.1 9.1 0 0 0 5.6 1.9V6.7z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>'
};
function initSocial() {
  $$('[data-social]').forEach(a => { const k = a.dataset.social; a.href = CONFIG[k]; a.innerHTML = ICONS[k]; });
  $$('[data-link]').forEach(a => { a.href = CONFIG[a.dataset.link]; });
  $$('[data-icon]').forEach(s => { s.innerHTML = ICONS[s.dataset.icon]; });
}

/* =========================================================
   WELCOME EXPERIENCE
   ========================================================= */
function initIntro() {
  const cv = $('#introStars'), ctx = cv.getContext('2d');
  let W, H, stars = [], speed = 0.4, running = true;
  function size() { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; }
  size(); addEventListener('resize', size);
  for (let i = 0; i < 500; i++) stars.push({ x: rand(-1, 1), y: rand(-1, 1), z: rand(0.05, 1) });
  function frame() {
    if (!running) return;
    ctx.fillStyle = speed > 2 ? 'rgba(2,6,14,.35)' : '#02060e';
    ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      const pz = s.z;
      s.z -= 0.0025 * speed;
      if (s.z <= 0.02) { s.x = rand(-1, 1); s.y = rand(-1, 1); s.z = 1; continue; }
      const sx = W / 2 + (s.x / s.z) * W * 0.5, sy = H / 2 + (s.y / s.z) * H * 0.5;
      const px = W / 2 + (s.x / pz) * W * 0.5, py = H / 2 + (s.y / pz) * H * 0.5;
      const a = 1 - s.z;
      ctx.strokeStyle = `rgba(${170 + a * 85},${210 + a * 45},255,${a})`;
      ctx.lineWidth = a * 2.2 * devicePixelRatio;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
    }
    requestAnimationFrame(frame);
  }
  frame();

  // boot text typing
  const lines = ['> Connecting to Mission Control…', '> Systems check: OK', '> Parachute: packed', '> Waiting for engineer'];
  const boot = $('#introBoot'); let li = 0, ci = 0;
  (function type() {
    if (li >= lines.length) return;
    const l = lines[li];
    boot.textContent = l.slice(0, ++ci);
    if (ci >= l.length) { li++; ci = 0; setTimeout(type, 450); } else setTimeout(type, 28);
  })();

  const intro = $('#intro');
  function enter() {
    $('#initiateBtn').disabled = true;
    boot.textContent = '> Mission initiated. Welcome aboard.';
    const t0 = performance.now();
    (function accel(t) { speed = 0.4 + Math.min(14, (t - t0) / 60); if (speed < 14) requestAnimationFrame(accel); })(t0);
    setTimeout(() => intro.classList.add('launching'), reduceMotion ? 0 : 700);
    setTimeout(() => {
      document.body.classList.remove('locked');
      document.body.classList.add('entered');
      intro.classList.add('opening');
      startCountUpHero();
    }, reduceMotion ? 50 : 1500);
    setTimeout(() => { intro.classList.add('gone'); running = false; }, reduceMotion ? 100 : 2500);
  }
  $('#initiateBtn').addEventListener('click', enter);
  // allow deep links to skip intro (e.g. #supporter)
  if (location.hash && location.hash.length > 1 && $(location.hash)) {
    intro.classList.add('gone'); running = false;
    document.body.classList.remove('locked'); document.body.classList.add('entered');
    setTimeout(() => $(location.hash).scrollIntoView(), 60);
  }
}
function startCountUpHero() { /* hook kept for future hero intro effects */ }

/* =========================================================
   NAVIGATION
   ========================================================= */
function initNav() {
  const nav = $('#mainNav'), hb = $('#hamburger');
  hb.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open); hb.setAttribute('aria-expanded', open);
  });
  $$('#mainNav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); hb.setAttribute('aria-expanded', 'false'); }));
  const links = $$('#mainNav a');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => io.observe(s));

  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: .12 });
  $$('.reveal').forEach(el => rio.observe(el));
}

/* =========================================================
   HERO CANVAS — stars, Earth glow, CanSat descending under parachute
   ========================================================= */
function initHero() {
  const cv = $('#heroCanvas'), ctx = cv.getContext('2d');
  let W, H, dpr, stars = [], mx = 0, my = 0, t = 0;
  const cans = [];
  function size() {
    dpr = Math.min(devicePixelRatio, 2);
    W = cv.width = cv.clientWidth * dpr; H = cv.height = cv.clientHeight * dpr;
    stars = Array.from({ length: Math.floor(W * H / 9000) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.4 * dpr, d: rand(.2, 1), tw: Math.random() * 6 }));
  }
  size(); addEventListener('resize', size);
  addEventListener('mousemove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  function spawn(first) {
    return { x: rand(.55, .92), y: first ? rand(-.1, .5) : -.15, s: rand(.6, 1.1), v: rand(.00035, .0006), ph: Math.random() * 6 };
  }
  cans.push(spawn(true)); cans.push({ ...spawn(true), x: .7, y: .1, s: 1.2 });
  function drawCanSat(x, y, s, sway) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(sway); ctx.scale(s * dpr, s * dpr);
    // parachute canopy
    const g = ctx.createLinearGradient(-40, -95, 40, -60);
    g.addColorStop(0, '#8EC5F0'); g.addColorStop(1, '#3A8FD6');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-42, -70); ctx.quadraticCurveTo(0, -125, 42, -70);
    for (let i = 3; i >= -3; i--) ctx.quadraticCurveTo(i * 12 + 6, -64, i * 12, -70);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(234,243,255,.6)'; ctx.lineWidth = .8;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 13, -69); ctx.lineTo(0, -12); ctx.stroke(); }
    // can body
    ctx.fillStyle = '#d7e3f2'; ctx.fillRect(-8, -12, 16, 26);
    ctx.fillStyle = '#0B2A52'; ctx.fillRect(-8, -12, 16, 4); ctx.fillRect(-8, 10, 16, 4);
    ctx.fillStyle = '#3A8FD6'; ctx.fillRect(-8, -2, 16, 3);
    ctx.restore();
  }
  function frame() {
    t += 1;
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const a = .4 + .6 * Math.abs(Math.sin(t * .01 + s.tw));
      ctx.fillStyle = `rgba(220,235,255,${a * s.d})`;
      ctx.fillRect(s.x + mx * 20 * s.d * dpr, s.y + my * 14 * s.d * dpr, s.r, s.r);
    }
    // Earth horizon glow
    const ey = H * 1.55 + my * 20 * dpr;
    const eg = ctx.createRadialGradient(W * .5, ey, H * .6, W * .5, ey, H * 1.05);
    eg.addColorStop(0, 'rgba(11,42,82,1)'); eg.addColorStop(.9, 'rgba(58,143,214,.35)'); eg.addColorStop(1, 'rgba(58,143,214,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(W * .5, ey, H * 1.05, 0, Math.PI * 2); ctx.fill();
    // descending CanSats (move DOWN only)
    for (let i = 0; i < cans.length; i++) {
      const c = cans[i];
      c.y += reduceMotion ? 0 : c.v;
      if (c.y > 1.2) cans[i] = spawn(false);
      const sway = Math.sin(t * .02 + c.ph) * .12;
      const x = (c.x + Math.sin(t * .006 + c.ph) * .01) * W + mx * 30 * dpr;
      drawCanSat(x, c.y * H, c.s, sway);
      // falling direction hint: faint upward streaks (air moving past)
      ctx.strokeStyle = 'rgba(142,197,240,.15)'; ctx.lineWidth = dpr;
      for (let k = 0; k < 3; k++) { const ox = (k - 1) * 10 * dpr * c.s; ctx.beginPath(); ctx.moveTo(x + ox, c.y * H + 30 * dpr * c.s); ctx.lineTo(x + ox, c.y * H + (60 + k * 8) * dpr * c.s); ctx.stroke(); }
    }
    requestAnimationFrame(frame);
  }
  frame();

  // ticker
  const items = [
    ['MISSION', 'CanSat Bahrain 2026'], ['RELEASE', '≈150 m · downward only'], ['PARACHUTE', 'slows the fall'],
    ['PRIMARY', 'particles across three 50 m altitude bands'],
    ['SECONDARY', 'motion, LoRa link quality and AI positioning'],
    ['TEAM', 'Bahrain Polytechnic'], ['FIRST', 'CanSat competition in the GCC'], ['STATUS', 'preparing for Mission Day']
  ];
  const html = items.map(([k, v]) => `<span><b>${k}</b> · ${v}</span>`).join('');
  $('#tickerTrack').innerHTML = html + html;
}

/* =========================================================
   COUNTDOWN
   ========================================================= */
function initCountdown() {
  const el = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM'), s: $('#cdS') };
  const prev = {};
  function set(k, v) {
    const str = String(v).padStart(2, '0');
    if (prev[k] !== str) { el[k].textContent = str; el[k].classList.remove('tick'); void el[k].offsetWidth; el[k].classList.add('tick'); prev[k] = str; }
  }
  function tick() {
    const now = Date.now(), diff = CONFIG.missionDate - now;
    if (diff <= 0) {
      set('d', 0); set('h', 0); set('m', 0); set('s', 0);
      $('.cd-label').textContent = 'Mission Day is here!';
      $('#cdBar').style.width = '100%';
      return;
    }
    const s = Math.floor(diff / 1000);
    set('d', Math.floor(s / 86400)); set('h', Math.floor(s % 86400 / 3600)); set('m', Math.floor(s % 3600 / 60)); set('s', s % 60);
    const total = CONFIG.missionDate - CONFIG.journeyStart;
    $('#cdBar').style.width = clamp((now - CONFIG.journeyStart) / total * 100, 0, 100) + '%';
  }
  tick(); setInterval(tick, 1000);
}

/* =========================================================
   TEAM
   ========================================================= */
// Mission roles from the EDITH Mission Concept Review (team role map).
const TEAM = [
  { name: 'Fatima', last: 'Ahmed', role: 'Project Manager', spec: 'Electronics Engineering', owns: 'Keeps the team on schedule, handles submissions and coordinates the whole mission.' },
  { name: 'Ali', last: 'Aljazeeri', role: 'Mechanical Lead', spec: 'Mechanical Engineering', owns: 'Designs the CanSat body in CAD, keeps the mass in check, and plans camera mounting, sensor airflow and recovery.' },
  { name: 'Malak', last: 'Almusawi', role: 'Electrical Lead', spec: 'Electromechanical Engineering', owns: 'Looks after the power system, wiring, sensors and the radio link.' },
  { name: 'Mohammed', last: 'Almahdi', role: 'Software & Data Lead', spec: 'Electrical Engineering', owns: 'Writes the flight software, data logging and camera trigger, runs the ground station and analyses the data.' },
  { name: 'Mariam', last: 'Mahmood', role: 'Science & Outreach Lead', spec: 'Electromechanical Engineering', owns: 'Leads the mission science, experiment checks, success criteria, documentation and outreach.' }
];
const SPEC_TEXT = {
  'Electromechanical Engineering': 'Combines mechanical parts and electrical systems — perfect for a CanSat where structure and electronics must work together.',
  'Mechanical Engineering': 'Designs the physical parts: the shell, the parachute attachment, and how everything fits and survives the landing.',
  'Electronics Engineering': 'Works with circuits, sensors and boards — the small electronic parts that measure and record data.',
  'Electrical Engineering': 'Handles power, wiring and radio — making sure the CanSat has energy and can talk to the ground.'
};
function initTeam() {
  $('#teamGrid').innerHTML = TEAM.map((m, i) => `
    <div class="tcard reveal" tabindex="0" style="transition-delay:${i * 80}ms" aria-label="${m.name} ${m.last}, ${m.role}, ${m.spec}">
      <div class="tcard-inner">
        <div class="tface front">
          <div class="avatar">${m.name[0]}${m.last[0]}</div>
          <div class="tname">${m.name} ${m.last}</div>
          <div class="trole ${m.role ? '' : 'tbc'}">${m.role ? m.role : 'Mission role: to be confirmed'}</div>
          <div class="tspec">${m.spec}</div>
          <div class="tuni">Bahrain Polytechnic</div>
        </div>
        <div class="tface back">
          <p class="trole">${m.role}</p>
          <h4>What ${m.name} does</h4>
          <p>${m.owns}</p>
          <p class="small" style="margin-top:.8rem"><b>${m.spec}:</b> ${SPEC_TEXT[m.spec]}</p>
        </div>
      </div>
    </div>`).join('');
  $$('.tcard').forEach(c => {
    c.addEventListener('click', () => c.classList.toggle('flip'));
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.classList.toggle('flip'); } });
  });
}

/* =========================================================
   SIMULATOR (educational physics — simulated data only)
   ========================================================= */
function initSimulator() {
  const cv = $('#simCanvas'), ctx = cv.getContext('2d');
  const chart = $('#simChart'), cctx = chart.getContext('2d');
  const CHUTES = [
    { name: 'None', area: 0, cd: 0 },
    { name: 'Small', area: 0.06, cd: 1.2 },
    { name: 'Medium', area: 0.15, cd: 1.2 },
    { name: 'Large', area: 0.25, cd: 1.2 }
  ];
  const RHO = 1.2, G = 9.81, BODY_CDA = 0.8 * 0.0045, START = 150, DEPLOY_T = 1.0;
  let W, H, dpr, state, raf, last;
  const cfg = { chute: 2, mass: 0.45, wind: 2 };

  function size() {
    dpr = Math.min(devicePixelRatio, 2);
    W = cv.width = cv.clientWidth * dpr; H = cv.height = cv.clientHeight * dpr;
    chart.width = chart.clientWidth * dpr; chart.height = chart.clientHeight * dpr;
    draw(); drawChart();
  }
  function reset() {
    cancelAnimationFrame(raf);
    state = { phase: 'armed', t: 0, alt: START, v: 0, x: 0, vx: 0, open: 0, hist: [{ t: 0, a: START }], band: {}, landed: false, puff: 0, sway: 0, trail: [] };
    $('#simOverlay').classList.remove('off');
    $('#simResult').classList.add('hidden');
    updateTele(); draw(); drawChart();
  }
  function terminal(m, c) { const cda = c.area * c.cd + BODY_CDA; return Math.sqrt(2 * m * G / (RHO * cda)); }
  function updateTip() {
    const c = CHUTES[cfg.chute], vt = terminal(cfg.mass, c);
    const tip = $('#simTip');
    let msg = `Expected steady speed: about ${vt.toFixed(1)} m/s. `;
    if (vt > 11) { msg += 'That is fast — the CanSat could break on landing!'; tip.classList.add('warn'); }
    else if (vt < 5) { msg += 'Very slow — it will drift far with the wind.'; tip.classList.remove('warn'); }
    else { msg += 'Inside the 5–11 m/s target zone.'; tip.classList.remove('warn'); }
    tip.textContent = msg;
  }
  function release() {
    if (state.phase !== 'armed') reset();
    state.phase = 'freefall';
    $('#simOverlay').classList.add('off');
    last = performance.now();
    raf = requestAnimationFrame(step);
  }
  function step(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    const s = state, c = CHUTES[cfg.chute];
    const sub = 4; dt /= sub;
    for (let i = 0; i < sub; i++) {
      s.t += dt;
      if (s.phase === 'freefall' && s.t >= DEPLOY_T && c.area > 0) s.phase = 'descent';
      if (s.phase === 'descent') s.open = Math.min(1, s.open + dt / 0.8);
      const cda = c.area * c.cd * s.open + BODY_CDA;
      const a = G - 0.5 * RHO * cda * s.v * s.v / cfg.mass;
      s.v += a * dt;
      s.alt -= s.v * dt;
      const k = s.open > 0 ? 0.7 : 0.15;
      s.vx += (cfg.wind - s.vx) * k * dt;
      s.x += s.vx * dt;
    }
    s.sway = Math.sin(s.t * 2.2) * 0.12 * s.open + (cfg.wind / 10) * 0.15 * s.open;
    const band = s.alt > 125 ? '150 m' : s.alt > 75 ? '100 m' : s.alt > 25 ? '50 m' : 'Ground';
    const sec = Math.floor(s.t);
    if (s.lastSec !== sec) { s.lastSec = sec; s.band[band] = (s.band[band] || 0) + 1; s.hist.push({ t: s.t, a: Math.max(0, s.alt) }); }
    if (s.trail.length === 0 || s.t - s.trail[s.trail.length - 1].t > 0.25) s.trail.push({ t: s.t, x: s.x, a: s.alt });
    if (s.alt <= 0) {
      s.alt = 0; s.landed = true; s.phase = 'landed'; s.puff = 1; s.landV = s.v;
      s.hist.push({ t: s.t, a: 0 });
      updateTele(); draw(); drawChart(); showResult();
      animatePuff(); return;
    }
    updateTele(); draw(); drawChart();
    raf = requestAnimationFrame(step);
  }
  function animatePuff() {
    if (state.puff <= 0) return;
    state.puff -= 0.02; draw();
    requestAnimationFrame(animatePuff);
  }
  function updateTele() {
    const s = state;
    $('#tAlt').textContent = s.alt.toFixed(1) + ' m';
    $('#tSpd').textContent = s.v.toFixed(1) + ' m/s';
    $('#tTime').textContent = s.t.toFixed(1) + ' s';
    $('#tDrift').textContent = Math.round(s.x) + ' m';
    $('#tChute').textContent = CHUTES[cfg.chute].area === 0 ? 'None' : s.open >= 1 ? 'Open' : s.open > 0 ? 'Opening…' : 'Packed';
    $('#tPhase').textContent = { armed: 'Armed', freefall: 'Released', descent: 'Descent', landed: 'Landed' }[s.phase];
    $('#tPMLabel').textContent = 'Pressure (sim)';
    if (s.phase === 'armed') { $('#tPM').textContent = '— hPa'; $('#tSig').textContent = '—'; }
    else {
      $('#tPM').textContent = (1013.25 * Math.pow(1 - Math.max(0, s.alt) / 44330, 5.255)).toFixed(1) + ' hPa';
      const rssi = -55 - (150 - s.alt) * 0.03 - Math.abs(Math.sin(s.t * 2.2)) * 6 * s.open + rand(-1, 1);
      $('#tSig').textContent = s.phase === 'landed' ? 'Beacon' : rssi.toFixed(0) + ' dBm';
    }
  }
  function showResult() {
    const s = state, r = $('#simResult');
    const v = s.landV;
    let verdict, cls;
    if (v > 11) { verdict = '⚠️ Too fast! In real life the CanSat could crack on landing. Try a bigger parachute or a lighter CanSat.'; cls = 'warn'; }
    else if (v < 5) { verdict = '🌬️ Very gentle landing — but slow descents drift further in the wind, so the CanSat may land far away.'; cls = ''; }
    else { verdict = '✅ Great landing! The speed is inside the 5–11 m/s target zone, and the sensors had plenty of time to collect data.'; cls = 'ok'; }
    r.innerHTML = `
      <h4>Simulation result <span class="chip sim">Simulated</span></h4>
      <div class="r"><span>Time in the air</span><b>${s.t.toFixed(1)} s</b></div>
      <div class="r"><span>Landing speed</span><b>${v.toFixed(1)} m/s</b></div>
      <div class="r"><span>Wind drift</span><b>${Math.round(s.x)} m</b></div>
      <div class="r"><span>Samples (1 per second)</span><b>${Math.max(0, Math.floor(s.t))}</b></div>
      <p>${verdict}</p>
      <p class="small">Remember: this is a simple learning model, not real mission data.</p>`;
    r.classList.remove('hidden');
    if (cls === 'warn') r.style.borderColor = 'var(--warn)'; else if (cls === 'ok') r.style.borderColor = 'var(--ok)'; else r.style.borderColor = '';
  }
  function draw() {
    if (!W) return;
    const s = state;
    const top = 60 * dpr, bottom = H - 70 * dpr, scaleY = (bottom - top) / START;
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07152d'); sky.addColorStop(.55, '#0f2f5a'); sky.addColorStop(1, '#2b5f8f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // sun glow
    const sg = ctx.createRadialGradient(W * .85, H * .82, 0, W * .85, H * .82, H * .5);
    sg.addColorStop(0, 'rgba(255,200,120,.25)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    // altitude bands
    ctx.font = `${11 * dpr}px JetBrains Mono, monospace`;
    [150, 100, 50].forEach(h => {
      const y = bottom - h * scaleY;
      ctx.strokeStyle = 'rgba(142,197,240,.25)'; ctx.setLineDash([6 * dpr, 6 * dpr]); ctx.lineWidth = dpr;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(234,243,255,.75)'; ctx.fillText(h + ' m', 10 * dpr, y - 6 * dpr);
    });
    // release marker
    const ry = bottom - START * scaleY;
    ctx.fillStyle = 'rgba(245,185,66,.9)';
    ctx.textAlign = 'right';
    ctx.fillText('▼ RELEASE POINT (≈150 m)', W - 12 * dpr, ry - 6 * dpr);
    ctx.textAlign = 'start';
    // ground: Bahrain-style flat land, palms, buildings
    ctx.fillStyle = '#1a2f45';
    ctx.beginPath(); ctx.moveTo(0, bottom);
    for (let x = 0; x <= W; x += 40 * dpr) ctx.lineTo(x, bottom - (Math.sin(x * .004) * 6 + 18) * dpr * ((x / W) > .55 && (x / W) < .8 ? 2.4 : 1));
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = '#c9a77a'; ctx.fillRect(0, bottom, W, H - bottom);
    ctx.fillStyle = '#b8956a'; ctx.fillRect(0, bottom, W, 4 * dpr);
    ctx.fillStyle = 'rgba(234,243,255,.75)'; ctx.fillText('Ground (0 m)', 10 * dpr, bottom + 20 * dpr);
    // horizontal mapping
    const pxPerM = 3 * dpr, cx0 = W * 0.35;
    const cx = cx0 + s.x * pxPerM;
    // landing target
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2 * dpr;
    ctx.beginPath(); ctx.ellipse(cx0, bottom + 6 * dpr, 30 * dpr, 7 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
    // wind arrows
    if (cfg.wind > 0) {
      ctx.strokeStyle = 'rgba(234,243,255,.25)'; ctx.lineWidth = 1.5 * dpr;
      const off = (performance.now() * .05 * cfg.wind) % (120 * dpr);
      for (let y = top + 40 * dpr; y < bottom - 30 * dpr; y += 90 * dpr) for (let x = -120 * dpr + off; x < W; x += 160 * dpr) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 * dpr, y); ctx.lineTo(x + 20 * dpr, y - 4 * dpr); ctx.moveTo(x + 26 * dpr, y); ctx.lineTo(x + 20 * dpr, y + 4 * dpr); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(234,243,255,.6)'; ctx.fillText(`Wind → ${cfg.wind} m/s`, W - 130 * dpr, top - 30 * dpr);
    }
    // trail
    ctx.fillStyle = 'rgba(142,197,240,.5)';
    for (const p of s.trail) { ctx.beginPath(); ctx.arc(cx0 + p.x * pxPerM, bottom - p.a * scaleY, 1.6 * dpr, 0, Math.PI * 2); ctx.fill(); }
    // CanSat
    const cy = bottom - s.alt * scaleY - 13 * dpr;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.landed ? 0 : s.sway);
    const k = dpr * 1.1;
    if (s.open > 0 && !s.landed) {
      const o = s.open, w = 46 * o + 6, hgt = 40 * o + 8;
      const g = ctx.createLinearGradient(0, -hgt - 40, 0, -40);
      g.addColorStop(0, '#8EC5F0'); g.addColorStop(1, '#3A8FD6');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-w * k, -40 * k); ctx.quadraticCurveTo(0, (-40 - hgt * 1.6) * k, w * k, -40 * k);
      ctx.quadraticCurveTo(0, -30 * k, -w * k, -40 * k); ctx.fill();
      ctx.strokeStyle = 'rgba(234,243,255,.7)'; ctx.lineWidth = dpr * .8;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * w / 2 * k, -38 * k); ctx.lineTo(0, -12 * k); ctx.stroke(); }
    } else if (s.landed && CHUTES[cfg.chute].area > 0) {
      ctx.fillStyle = '#3A8FD6'; ctx.beginPath(); ctx.ellipse(26 * k, 10 * k, 30 * k, 5 * k, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8eff8'; ctx.fillRect(-8 * k, -12 * k, 16 * k, 25 * k);
    ctx.fillStyle = '#0B2A52'; ctx.fillRect(-8 * k, -12 * k, 16 * k, 4 * k); ctx.fillRect(-8 * k, 9 * k, 16 * k, 4 * k);
    ctx.fillStyle = '#3A8FD6'; ctx.fillRect(-8 * k, -1 * k, 16 * k, 3 * k);
    ctx.strokeStyle = '#bcd'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(4 * k, -12 * k); ctx.lineTo(4 * k, -22 * k); ctx.stroke();
    ctx.restore();
    // speed streaks while falling
    if (s.phase === 'freefall' || s.phase === 'descent') {
      ctx.strokeStyle = 'rgba(234,243,255,.25)'; ctx.lineWidth = dpr;
      const len = clamp(s.v * 2.4, 4, 60) * dpr;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 7 * dpr, cy + 18 * dpr); ctx.lineTo(cx + i * 7 * dpr, cy + 18 * dpr + len); ctx.stroke(); }
    }
    // landing puff
    if (s.puff > 0) {
      ctx.fillStyle = `rgba(210,180,140,${s.puff * .6})`;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(cx + (i - 2.5) * 10 * dpr * (2 - s.puff), bottom - 4 * dpr, (6 + (1 - s.puff) * 12) * dpr, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.font = `600 ${14 * dpr}px Space Grotesk, sans-serif`; ctx.fillText('LANDED', cx - 28 * dpr, bottom - 40 * dpr);
    }
  }
  function drawChart() {
    const w = chart.width, h = chart.height; if (!w) return;
    cctx.clearRect(0, 0, w, h);
    cctx.strokeStyle = 'rgba(142,197,240,.12)'; cctx.lineWidth = 1;
    for (let i = 1; i < 3; i++) { cctx.beginPath(); cctx.moveTo(0, h * i / 3); cctx.lineTo(w, h * i / 3); cctx.stroke(); }
    const hist = state.hist; if (hist.length < 2) return;
    const tMax = Math.max(35, state.t);
    cctx.strokeStyle = '#f5b942'; cctx.lineWidth = 2 * dpr; cctx.beginPath();
    hist.forEach((p, i) => { const x = p.t / tMax * (w - 10) + 5, y = h - 6 - p.a / START * (h - 14); i ? cctx.lineTo(x, y) : cctx.moveTo(x, y); });
    const x = state.t / tMax * (w - 10) + 5, y = h - 6 - Math.max(0, state.alt) / START * (h - 14);
    cctx.lineTo(x, y); cctx.stroke();
    cctx.fillStyle = '#f5b942'; cctx.beginPath(); cctx.arc(x, y, 3 * dpr, 0, Math.PI * 2); cctx.fill();
  }

  // controls
  const chuteIn = $('#chuteIn'), massIn = $('#massIn'), windIn = $('#windIn');
  function readCfg() {
    cfg.chute = +chuteIn.value; cfg.mass = +massIn.value / 1000; cfg.wind = +windIn.value;
    $('#chuteOut').textContent = CHUTES[cfg.chute].name;
    $('#massOut').textContent = massIn.value + ' g';
    $('#windOut').textContent = windIn.value + ' m/s';
    updateTip(); if (state && state.phase === 'armed') draw();
  }
  [chuteIn, massIn, windIn].forEach(i => i.addEventListener('input', readCfg));
  $('#simRelease').addEventListener('click', release);
  $('#simRelease2').addEventListener('click', release);
  $('#simReset').addEventListener('click', reset);
  reset(); readCfg();
  new ResizeObserver(size).observe(cv);
  size();
  // idle redraw for wind animation
  setInterval(() => { if (state.phase === 'armed') draw(); }, 60);
}

/* =========================================================
   RESEARCH HUB
   ========================================================= */
const RESEARCH = [
  { icon: '🛰️', tab: 'What is a CanSat?', title: 'What is a CanSat?', body: `
    <p>A <strong>CanSat</strong> is a mini satellite that fits inside the size of a drink can. It has the same main parts as a real satellite — a power supply, sensors, a small computer and a radio — just much smaller.</p>
    <p>Instead of going to space, a CanSat is released from a height and comes down under a parachute. During the short fall, it collects data and sends it to a ground station.</p>
    <div class="key"><b>Key idea:</b> CanSats let students practise real space engineering — design, build, test and fly — on a small budget.</div>`,
    art: 'cansat' },
  { icon: '🌫️', tab: 'Air pollution (PM)', title: 'Particulate matter: tiny particles, big effect', body: `
    <p><strong>Particulate matter (PM)</strong> means tiny solid or liquid bits floating in the air — like dust, sand, smoke and pollution from cars and factories.</p>
    <ul><li><b>PM10</b> — particles 10 micrometres or smaller (like fine dust).</li>
    <li><b>PM2.5</b> — 2.5 micrometres or smaller. They can go deep into the lungs.</li>
    <li><b>PM1.0</b> — 1 micrometre or smaller. The tiniest — some can reach the blood.</li></ul>
    <p>A micrometre (µm) is one-thousandth of a millimetre. A human hair is about 70 µm wide!</p>
    <div class="key"><b>Why it matters:</b> measuring these particles helps scientists understand the air we breathe and how clean it is.</div>`,
    art: 'pm' },
  { icon: '🪂', tab: 'Parachutes & drag', title: 'How a parachute slows the fall', body: `
    <p>When something falls, <strong>gravity</strong> pulls it down. The air pushes back — this push is called <strong>drag</strong>.</p>
    <p>A parachute has a big surface, so it catches lots of air and creates lots of drag. Soon the drag equals the weight, and the CanSat stops speeding up. It falls at a steady speed called <strong>terminal velocity</strong>.</p>
    <ul><li>Bigger parachute → more drag → slower fall.</li><li>Heavier CanSat → needs more drag → faster fall.</li></ul>
    <div class="key"><b>For EDITH:</b> a slower fall means a safer landing and more time for the sensors to collect data. At about 5 m/s, falling 150 m takes about 30 seconds.</div>`,
    art: 'chute' },
  { icon: '📏', tab: 'Pressure = height', title: 'Measuring height with air pressure', body: `
    <p>The air above us has weight. Near the ground there is more air pressing down, so the <strong>pressure is higher</strong>. As you go up, there is less air above you, so the pressure drops.</p>
    <p>A <strong>barometer</strong> measures this pressure. With a simple formula, the CanSat turns pressure into height. That is how a CanSat knows its height during the fall.</p>
    <div class="key"><b>Try it:</b> open the "Pressure &amp; Height" experiment in the Space Lab below.</div>`,
    art: 'pressure' },
  { icon: '📡', tab: 'Radio telemetry', title: 'Talking to the ground by radio', body: `
    <p><strong>Telemetry</strong> means sending measurements from far away. EDITH uses a long-range, low-power radio called <strong>LoRa</strong> to send a small data message about once every second.</p>
    <p>The ground station measures how strong each message is (signal strength) and how clear it is compared with background noise.</p>
    <p>When a CanSat spins or tilts under the parachute, its antenna points in different directions — and that can change the signal.</p>
    <div class="key"><b>Smart backup:</b> EDITH also saves everything on a memory card. A lost radio message never means lost data.</div>`,
    art: 'radio' },
  { icon: '🧪', tab: 'Engineering & testing', title: 'Why engineers test everything', body: `
    <p>Engineers follow a careful process: <strong>plan → design → review → build → test → fly</strong>. Each step is checked by reviews, such as the Mission Concept Review and the Preliminary Design Review.</p>
    <ul><li><b>Requirements</b> — clear goals with numbers, like "fits inside the can size".</li>
    <li><b>Budgets</b> — making sure mass and power stay within limits, with a safety margin.</li>
    <li><b>Tests</b> — drop tests, strength tests and full mission rehearsals before the real flight.</li></ul>
    <div class="key"><b>Golden rule:</b> test as you fly, fly as you test.</div>`,
    art: 'test' }
];
const ART = {
  cansat: `<svg viewBox="0 0 200 220"><defs><linearGradient id="ac" x1="0" x2="1"><stop offset="0" stop-color="#8EC5F0"/><stop offset="1" stop-color="#3A8FD6"/></linearGradient></defs><path d="M40 70 Q100 -10 160 70 Q130 60 100 70 Q70 60 40 70Z" fill="url(#ac)"/><g stroke="#cfe3f7" stroke-width="1.2"><path d="M42 70 L92 130"/><path d="M100 70 L100 130"/><path d="M158 70 L108 130"/></g><rect x="82" y="130" width="36" height="62" rx="5" fill="#e8eff8"/><rect x="82" y="130" width="36" height="9" fill="#0B2A52"/><rect x="82" y="183" width="36" height="9" fill="#0B2A52"/><rect x="82" y="157" width="36" height="6" fill="#3A8FD6"/><path d="M100 196v18" stroke="#8EC5F0" stroke-dasharray="3 4" stroke-width="2"/></svg>`,
  pm: `<svg viewBox="0 0 220 200"><rect x="10" y="80" width="200" height="40" rx="6" fill="#a78560"/><text x="110" y="105" text-anchor="middle" fill="#fff" font-size="11" font-family="monospace">human hair ≈ 70 µm</text><circle cx="50" cy="45" r="16" fill="#8EC5F0"/><text x="50" y="75" text-anchor="middle" fill="#cfe3f7" font-size="10" font-family="monospace">PM10</text><circle cx="110" cy="50" r="5" fill="#f5b942"/><text x="110" y="75" text-anchor="middle" fill="#cfe3f7" font-size="10" font-family="monospace">PM2.5</text><circle cx="165" cy="52" r="2.5" fill="#ff6b6b"/><text x="165" y="75" text-anchor="middle" fill="#cfe3f7" font-size="10" font-family="monospace">PM1</text><g fill="#8EC5F0" opacity=".5"><circle cx="30" cy="160" r="3"/><circle cx="60" cy="150" r="2"/><circle cx="95" cy="170" r="4"/><circle cx="140" cy="155" r="2"/><circle cx="180" cy="168" r="3"/></g></svg>`,
  chute: `<svg viewBox="0 0 200 220"><path d="M30 80 Q100 0 170 80Z" fill="#3A8FD6"/><g stroke="#cfe3f7"><path d="M32 80 L95 140"/><path d="M168 80 L105 140"/></g><rect x="88" y="140" width="24" height="40" rx="4" fill="#e8eff8"/><g stroke="#43d39e" stroke-width="3" fill="#43d39e"><path d="M60 40 V20"/><path d="M54 26 L60 16 L66 26Z"/><path d="M140 40 V20"/><path d="M134 26 L140 16 L146 26Z"/></g><text x="100" y="15" fill="#43d39e" font-size="11" text-anchor="middle" font-family="monospace">drag ↑</text><g stroke="#ff6b6b" stroke-width="3" fill="#ff6b6b"><path d="M100 185 V205"/><path d="M94 199 L100 209 L106 199Z"/></g><text x="125" y="205" fill="#ff6b6b" font-size="11" font-family="monospace">weight ↓</text></svg>`,
  pressure: `<svg viewBox="0 0 200 220"><rect x="20" y="10" width="160" height="200" rx="10" fill="#0d2a52"/>${Array.from({ length: 60 }, (_, i) => { const y = 15 + Math.pow(Math.random(), 0.6) * 190; return `<circle cx="${25 + Math.random() * 150}" cy="${y}" r="2.2" fill="#8EC5F0" opacity="${0.3 + y / 300}"/>`; }).join('')}<text x="100" y="30" fill="#fff" font-size="11" text-anchor="middle" font-family="monospace">high · low pressure</text><text x="100" y="200" fill="#fff" font-size="11" text-anchor="middle" font-family="monospace">ground · high pressure</text></svg>`,
  radio: `<svg viewBox="0 0 220 200"><rect x="30" y="40" width="24" height="40" rx="4" fill="#e8eff8" transform="rotate(-18 42 60)"/><path d="M40 38 L36 20" stroke="#cfe3f7" stroke-width="2"/><g fill="none" stroke="#8EC5F0" stroke-width="2"><path d="M70 50 q15 15 0 30" opacity=".9"/><path d="M85 40 q25 25 0 50" opacity=".6"/><path d="M100 30 q35 35 0 70" opacity=".35"/></g><path d="M160 180 L175 120 L190 180Z" fill="none" stroke="#cfe3f7" stroke-width="2"/><circle cx="175" cy="115" r="5" fill="#3A8FD6"/><rect x="140" y="182" width="70" height="8" rx="3" fill="#3A8FD6"/><text x="175" y="105" fill="#cfe3f7" font-size="10" text-anchor="middle" font-family="monospace">ground station</text></svg>`,
  nav: `<svg viewBox="0 0 220 200"><rect x="20" y="70" width="180" height="120" rx="6" fill="#1d3f28"/><path d="M20 140 H200 M110 70 V190" stroke="#c9a77a" stroke-width="5"/><rect x="40" y="90" width="30" height="25" fill="#8C949E"/><rect x="140" y="150" width="40" height="25" fill="#8C949E"/><circle cx="160" cy="100" r="14" fill="#3A8FD6"/><path d="M110 10 L60 70 M110 10 L160 70" stroke="#f5b942" stroke-dasharray="4 4"/><rect x="100" y="0" width="20" height="18" rx="3" fill="#e8eff8"/><circle cx="110" cy="140" r="7" fill="none" stroke="#ff6b6b" stroke-width="2.5"/></svg>`,
  test: `<svg viewBox="0 0 220 200"><g font-family="monospace" font-size="10" fill="#fff" text-anchor="middle">${['PLAN', 'DESIGN', 'REVIEW', 'BUILD', 'TEST', 'FLY'].map((s, i) => { const a = i / 6 * Math.PI * 2 - Math.PI / 2, x = 110 + Math.cos(a) * 70, y = 100 + Math.sin(a) * 70; return `<circle cx="${x}" cy="${y}" r="24" fill="${i === 5 ? '#3A8FD6' : '#0d2a52'}" stroke="#8EC5F0"/><text x="${x}" y="${y + 4}">${s}</text>`; }).join('')}</g><circle cx="110" cy="100" r="30" fill="none" stroke="#8EC5F0" stroke-dasharray="4 5"/></svg>`
};
function initResearch() {
  const tabs = $('#researchTabs'), body = $('#researchBody');
  tabs.innerHTML = RESEARCH.map((r, i) => `<button class="rtab ${i ? '' : 'active'}" role="tab" data-i="${i}"><span>${r.icon}</span>${r.tab}</button>`).join('');
  function show(i) {
    const r = RESEARCH[i];
    body.innerHTML = `<div class="fade-in"><h3>${r.title}</h3>${r.body}</div><div class="research-art fade-in">${ART[r.art]}</div>`;
    $$('.rtab').forEach(t => t.classList.toggle('active', +t.dataset.i === i));
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('.rtab'); if (b) show(+b.dataset.i); });
  show(0);

  // PM size explorer: real ratios. Hair 70 µm.
  const zoom = $('#pmZoom'), view = $('#pmView');
  function upd() {
    const z = +zoom.value / 100;
    const pxPerUm = lerp(1.2, 22, z * z); // zoom in
    const hair = 70 * pxPerUm;
    $('#pmHair').style.height = hair + 'px';
    $('#pmHair').style.opacity = hair > view.clientHeight * 1.6 ? .35 : 1;
    [['#pm10d', 10], ['#pm25d', 2.5], ['#pm1d', 1]].forEach(([id, um]) => {
      const d = Math.max(2, um * pxPerUm);
      $(id).style.width = d + 'px'; $(id).style.height = d + 'px';
    });
  }
  zoom.addEventListener('input', upd); upd();
  addEventListener('resize', upd);
}

/* =========================================================
   SPACE LAB
   ========================================================= */
function initLab() {
  $$('.lab-tab').forEach(t => t.addEventListener('click', () => {
    $$('.lab-tab').forEach(x => x.classList.toggle('active', x === t));
    $$('.lab-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === t.dataset.lab));
  }));
  initGame(); initPressure(); initSorter(); initQuiz();
}

/* ---- Land the CanSat game ---- */
function initGame() {
  const cv = $('#gameCanvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, GROUND = H - 40;
  let g = null, raf, last, steer = 0, best = +(localStorage.getItem('edithBest') || 0);
  $('#gameBest').textContent = best;
  const keys = {};
  function start() {
    g = { x: W / 2, y: 40, vx: 0, wind: rand(-30, 30), windT: 0, target: rand(120, W - 120), t: 0, over: false };
    $('#gameOverlay').classList.add('off');
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    g.t += dt; g.windT -= dt;
    if (g.windT <= 0) { g.wind = rand(-45, 45); g.windT = rand(1.2, 2.5); }
    const input = (keys.ArrowLeft || keys.a ? -1 : 0) + (keys.ArrowRight || keys.d ? 1 : 0) + steer;
    g.vx += ((g.wind + input * 90) - g.vx) * 1.5 * dt;
    g.x = clamp(g.x + g.vx * dt, 20, W - 20);
    g.y += 52 * dt; // steady descent under parachute
    if (g.y >= GROUND - 14) { g.y = GROUND - 14; end(); }
    draw();
    if (!g.over) raf = requestAnimationFrame(loop);
  }
  function end() {
    g.over = true;
    const dist = Math.abs(g.x - g.target);
    const score = Math.max(0, Math.round(100 - dist * .6));
    if (score > best) { best = score; localStorage.setItem('edithBest', best); $('#gameBest').textContent = best; }
    const msg = score >= 90 ? `Bullseye! ${score} points 🎯` : score >= 60 ? `Nice landing! ${score} points` : score > 0 ? `Landed ${Math.round(dist / 3)} m away · ${score} points` : 'Missed the pad! Try again.';
    $('#gameMsg').textContent = msg;
    $('#gameStart').textContent = 'Play again ↓';
    $('#gameOverlay').classList.remove('off');
  }
  function draw() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#06142a'); sky.addColorStop(1, '#1f4e7e');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c9a77a'; ctx.fillRect(0, GROUND, W, H - GROUND);
    if (!g) return;
    // target
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(g.target - 60, GROUND - 4, 120, 4);
    [[50, '#ff6b6b'], [30, '#fff'], [12, '#ff6b6b']].forEach(([r, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(g.target, GROUND + 6, r, r * .22, 0, 0, Math.PI * 2); ctx.fill(); });
    // wind indicator
    ctx.fillStyle = 'rgba(234,243,255,.8)'; ctx.font = '14px JetBrains Mono, monospace';
    ctx.fillText(`Wind ${g.wind > 0 ? '→' : '←'} ${Math.abs(g.wind / 9).toFixed(1)} m/s`, 16, 26);
    ctx.fillText(`Height ${Math.max(0, Math.round((GROUND - 14 - g.y) / (GROUND - 54) * 150))} m`, W - 150, 26);
    ctx.strokeStyle = 'rgba(234,243,255,.2)';
    for (let i = 0; i < 6; i++) { const y = 60 + i * 60, off = (g.t * g.wind * 2) % W; ctx.beginPath(); ctx.moveTo((off + i * 140) % W, y); ctx.lineTo((off + i * 140) % W + 30 * Math.sign(g.wind || 1), y); ctx.stroke(); }
    // cansat with parachute
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(clamp(g.vx / 300, -.35, .35));
    if (!g.over) {
      ctx.fillStyle = '#3A8FD6'; ctx.beginPath(); ctx.moveTo(-36, -38); ctx.quadraticCurveTo(0, -92, 36, -38); ctx.quadraticCurveTo(0, -30, -36, -38); ctx.fill();
      ctx.strokeStyle = '#cfe3f7'; ctx.lineWidth = 1; [-30, -10, 10, 30].forEach(x => { ctx.beginPath(); ctx.moveTo(x, -36); ctx.lineTo(0, -12); ctx.stroke(); });
    }
    ctx.fillStyle = '#e8eff8'; ctx.fillRect(-9, -12, 18, 26);
    ctx.fillStyle = '#0B2A52'; ctx.fillRect(-9, -12, 18, 5); ctx.fillRect(-9, 9, 18, 5);
    ctx.restore();
  }
  draw();
  $('#gameStart').addEventListener('click', start);
  addEventListener('keydown', e => {
    if (!g || g.over) return;
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { keys[e.key] = true; e.preventDefault(); }
    if (['a', 'd'].includes(e.key)) keys[e.key] = true;
  });
  addEventListener('keyup', e => { keys[e.key] = false; });
  function hold(btn, dir) {
    const on = e => { e.preventDefault(); steer = dir; }, off = () => { steer = 0; };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
  }
  hold($('#gameLeft'), -1); hold($('#gameRight'), 1);
  // touch the canvas: left half / right half
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); steer = (e.clientX - r.left) < r.width / 2 ? -1 : 1; });
  cv.addEventListener('pointerup', () => steer = 0); cv.addEventListener('pointerleave', () => steer = 0);
}

/* ---- Pressure & height ---- */
function initPressure() {
  const inp = $('#pIn'), cv = $('#pCanvas'), ctx = cv.getContext('2d');
  const P0 = 1013.25;
  const hFromP = p => 44330 * (1 - Math.pow(p / P0, 0.1903));
  const dots = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.pow(Math.random(), .55) }));
  function upd() {
    const p = +inp.value, h = Math.max(0, hFromP(p));
    $('#pOut').textContent = p.toFixed(2) + ' hPa';
    $('#hOut').textContent = h.toFixed(0) + ' m';
    const W = cv.width, H = cv.height, ground = H * .6;
    ctx.clearRect(0, 0, W, H);
    const top = 20, maxH = 200, sy = (ground - top) / maxH;
    for (const d of dots) { ctx.fillStyle = `rgba(142,197,240,${.25 + d.y * .5})`; ctx.beginPath(); ctx.arc(d.x * W, top + d.y * (ground - top), 1.8, 0, 7); ctx.fill(); }
    ctx.font = '11px JetBrains Mono, monospace';
    [0, 50, 100, 150, 200].forEach(v => { const y = ground - v * sy; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W, y); ctx.stroke(); ctx.fillStyle = '#cfe3f7'; ctx.fillText(v + ' m', 4, y + 4); });
    const y = ground - Math.min(h, maxH) * sy;
    ctx.fillStyle = '#3A8FD6'; ctx.beginPath(); ctx.moveTo(W / 2 - 28, y - 30); ctx.quadraticCurveTo(W / 2, y - 62, W / 2 + 28, y - 30); ctx.fill();
    ctx.strokeStyle = '#cfe3f7'; ctx.beginPath(); ctx.moveTo(W / 2 - 26, y - 30); ctx.lineTo(W / 2, y - 10); ctx.lineTo(W / 2 + 26, y - 30); ctx.stroke();
    ctx.fillStyle = '#e8eff8'; ctx.fillRect(W / 2 - 7, y - 10, 14, 20);
    ctx.fillStyle = '#f5b942'; ctx.fillText(`${p.toFixed(1)} hPa`, W / 2 + 22, y + 4);
  }
  inp.addEventListener('input', upd);
  $$('[data-p]').forEach(b => b.addEventListener('click', () => {
    const target = +b.dataset.p, from = +inp.value, t0 = performance.now();
    (function anim(t) { const k = Math.min(1, (t - t0) / 600); inp.value = lerp(from, target, 1 - Math.pow(1 - k, 3)); upd(); if (k < 1) requestAnimationFrame(anim); })(t0);
  }));
  upd();
}

/* ---- Particle sorter ---- */
function initSorter() {
  const SIZES = [0.3, 0.5, 0.8, 1.5, 2, 2.4, 4, 6, 8, 9.5, 15, 25, 40];
  let parts = [], picked = null, score = 0, done = 0;
  const binOf = s => s <= 1 ? 'pm1' : s <= 2.5 ? 'pm25' : s <= 10 ? 'pm10' : 'big';
  const NAMES = { pm1: 'PM1.0', pm25: 'PM2.5', pm10: 'PM10', big: 'Too big' };
  function setup() {
    parts = Array.from({ length: 10 }, (_, i) => ({ id: i, s: SIZES[Math.floor(Math.random() * SIZES.length)] }));
    picked = null; score = 0; done = 0; $('#sortScore').textContent = 0;
    $('#sortFeedback').textContent = 'Tap a particle to pick it up.';
    render();
  }
  function render() {
    $('#sortSource').innerHTML = parts.map(p => {
      const d = Math.round(26 + Math.log10(p.s * 10) * 26);
      return `<button class="particle ${picked === p.id ? 'picked' : ''}" data-id="${p.id}" style="width:${d}px;height:${d}px" aria-label="Particle ${p.s} micrometres">${p.s}µm</button>`;
    }).join('') || '<p class="small">All sorted! 🎉</p>';
  }
  $('#sortSource').addEventListener('click', e => {
    const b = e.target.closest('.particle'); if (!b) return;
    picked = +b.dataset.id; render();
    const p = parts.find(x => x.id === picked);
    $('#sortFeedback').textContent = `Picked a ${p.s} µm particle. Now tap the right bin.`;
  });
  $$('.bin').forEach(bin => bin.addEventListener('click', () => {
    if (picked === null) { $('#sortFeedback').textContent = 'First tap a particle above.'; return; }
    const p = parts.find(x => x.id === picked), right = binOf(p.s);
    const ok = bin.dataset.bin === right;
    bin.classList.remove('good', 'bad'); void bin.offsetWidth; bin.classList.add(ok ? 'good' : 'bad');
    setTimeout(() => bin.classList.remove('good', 'bad'), 700);
    if (ok) score++;
    done++;
    $('#sortScore').textContent = score;
    $('#sortFeedback').textContent = ok ? `Correct! ${p.s} µm belongs in ${NAMES[right]}.` : `Not quite — ${p.s} µm belongs in ${NAMES[right]}.`;
    parts = parts.filter(x => x.id !== picked); picked = null; render();
    if (done === 10) $('#sortFeedback').textContent = `Finished! You sorted ${score}/10 correctly. (Fun fact: PM2.5 also includes all PM1 particles, because they are smaller than 2.5 µm too.)`;
  }));
  $('#sortReset').addEventListener('click', setup);
  setup();
}

/* ---- Quiz ---- */
const QUIZ = [
  { q: 'How does the EDITH CanSat start its mission?', o: ['It launches upward like a rocket', 'It is released from about 150 m and falls down', 'It is thrown by hand', 'It rolls down a hill'], a: 1, e: 'EDITH does not fly up. It is released from about 150 metres and comes down under its parachute.' },
  { q: 'Why does the CanSat use a parachute?', o: ['To go faster', 'To slow the fall, give more time to measure and land safely', 'To look nice', 'To send radio signals'], a: 1, e: 'The parachute creates drag, which slows the fall. Slower means safer landing and more time for measurements.' },
  { q: 'What does "PM2.5" mean?', o: ['A time of day', 'Particles 2.5 micrometres or smaller', 'A radio channel', 'A type of battery'], a: 1, e: 'PM2.5 means particulate matter that is 2.5 micrometres or smaller — tiny enough to enter deep into the lungs.' },
  { q: 'How does the CanSat know its height?', o: ['By measuring air pressure', 'By counting seconds', 'By looking at the clouds', 'It guesses'], a: 0, e: 'Air pressure drops as you go higher. A barometer measures it and the CanSat turns it into height.' },
  { q: 'At about 5 m/s, how long does it take to fall 150 m?', o: ['3 seconds', '30 seconds', '5 minutes', '1 hour'], a: 1, e: 'Time = distance ÷ speed = 150 ÷ 5 = 30 seconds.' },
  { q: 'Why does EDITH save data on a memory card as well as sending it by radio?', o: ['Radio messages can be lost', 'Memory cards are faster than light', 'It is required to play music', 'No reason'], a: 0, e: 'If a radio message is lost, the data is still safe on the memory card.' },
  { q: 'What is "telemetry"?', o: ['A type of parachute', 'Sending measurements from far away by radio', 'A kind of battery', 'A camera lens'], a: 1, e: 'Telemetry means sending measurements from far away. A CanSat sends its data to the ground station by radio.' },
  { q: 'How big is a CanSat?', o: ['As big as a car', 'About the size of a drink can', 'As small as a coin', 'As big as a house'], a: 1, e: 'A CanSat must fit inside a volume about the size of a soft-drink can.' },
  { q: 'Which is wider: a human hair or a PM10 particle?', o: ['PM10 particle', 'Human hair', 'They are the same', 'It depends on the weather'], a: 1, e: 'A hair is about 70 µm wide — at least 7 times wider than a PM10 particle.' },
  { q: 'What is special about CanSat Bahrain 2026?', o: ['It is held on the Moon', 'It is the very first CanSat competition in the GCC', 'It has no rules', 'It is only for robots'], a: 1, e: 'CanSat Bahrain 2026 is the very first CanSat competition in the GCC region.' }
];
function initQuiz() {
  const el = $('#quiz'); let i = 0, score = 0;
  function render() {
    if (i >= QUIZ.length) {
      const pct = score / QUIZ.length;
      const rank = pct === 1 ? 'Mission Commander 🏅' : pct >= .7 ? 'Flight Engineer 🚀' : pct >= .4 ? 'Cadet Engineer 🛰️' : 'Trainee — keep exploring! 📚';
      el.innerHTML = `<div class="quiz-end fade-in"><p class="mono small">Quiz complete</p><div class="big">${score}/${QUIZ.length}</div><h3>Your rank: ${rank}</h3><p class="small">Read the Research Hub and try again to beat your score.</p><button class="btn btn-primary qnext" id="qRestart">Try again</button></div>`;
      $('#qRestart').addEventListener('click', () => { i = 0; score = 0; render(); });
      return;
    }
    const q = QUIZ[i];
    el.innerHTML = `<div class="fade-in"><div class="quiz-top"><span>Question ${i + 1} of ${QUIZ.length}</span><span>Score ${score}</span></div>
      <div class="quiz-bar"><span style="width:${i / QUIZ.length * 100}%"></span></div>
      <h3>${q.q}</h3><div class="qopts">${q.o.map((o, k) => `<button class="qopt" data-k="${k}">${o}</button>`).join('')}</div><div id="qAfter"></div></div>`;
    $$('.qopt', el).forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.k;
      $$('.qopt', el).forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
      if (k === q.a) score++; else b.classList.add('wrong');
      $('#qAfter').innerHTML = `<div class="qexplain">${k === q.a ? '✅ Correct! ' : '❌ Not quite. '}${q.e}</div><button class="btn btn-primary qnext" id="qNext">${i === QUIZ.length - 1 ? 'See my result' : 'Next question →'}</button>`;
      $('#qNext').addEventListener('click', () => { i++; render(); });
    }));
  }
  render();
}

/* =========================================================
   MISSION TRACKER
   status: 'done' | 'now' | 'next'
   ========================================================= */
const JOURNEY = [
  { title: 'Team EDITH is formed', status: 'done', text: 'Five engineering students from Bahrain Polytechnic join CanSat Bahrain 2026 — the first CanSat competition in the GCC.' },
  { title: 'Mission Concept Review (MCR) — 1 November 2026', status: 'done', text: 'We presented our team, our logo and our first mission ideas, and explained what we want to measure and why.' },
  { title: 'Preliminary Design Review (PDR)', status: 'done', text: 'We presented our requirements, budgets, CAD design, software plan, radio link and test plan. The <a href="#mission">primary and secondary mission briefs</a> are now public.' },
  { title: 'Building & testing', status: 'now', text: 'Building the CanSat and testing it: electronics bench runs, parachute and strength tests, and full mission rehearsals.' },
  { title: 'Final design & flight readiness', status: 'next', text: 'Final checks to make sure the CanSat is safe and ready to fly.' },
  { title: 'Mission Day — 12 December 2026', status: 'next', goal: true, text: 'Release from about 150 m, parachute descent, live telemetry and recovery.' },
  { title: 'Data analysis & results', status: 'next', text: 'We study all the data from the flight — and share what we learned.' }
];
function initTracker() {
  const labels = { done: 'Completed', now: 'In progress', next: 'Upcoming' };
  $('#timeline').innerHTML = JOURNEY.map(j => `<li class="tl-item reveal ${j.status} ${j.goal ? 'goal' : ''}"><div class="tl-top"><h4>${j.title}</h4><span class="tl-status">${labels[j.status]}</span></div><p>${j.text}</p></li>`).join('');
  const doneN = JOURNEY.filter(j => j.status === 'done').length + JOURNEY.filter(j => j.status === 'now').length * .5;
  const pct = Math.round(doneN / JOURNEY.length * 100);
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { $('#tpBar').style.width = pct + '%'; $('#tpPct').textContent = pct + '%'; io.disconnect(); } });
  io.observe($('#tpBar'));
  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: .1 });
  $$('#timeline .reveal').forEach(x => rio.observe(x));
}

/* =========================================================
   ASK EDITH — offline educational assistant
   ========================================================= */
const PRIMARY_MISSION_ANSWER = '<a href="#primary-mission"><b>Primary mission</b></a> · We use a Sensirion SPS30 to compare PM1.0, PM2.5 and PM10 across three 50 m altitude bands during descent, with a simultaneous ground reference.';
const SECONDARY_MISSION_ANSWER = '<a href="#secondary-mission"><b>Secondary mission</b></a> · We compare RSSI, SNR and packet delivery against CanSat motion to see whether the gimbal improves the LoRa link. To test AI positioning when GPS is denied, we match downward camera frames to a satellite-image database of the launch site and score the estimates against GPS.';
const MISSION_OVERVIEW_ANSWER = `${PRIMARY_MISSION_ANSWER}<br><br>${SECONDARY_MISSION_ANSWER}`;
const KB = [
  { k: ['hello', 'hi', 'hey', 'salam', 'marhaba', 'good morning', 'good evening'], a: 'Hello, Engineer! 👋 I am EDITH\'s learning assistant. Ask me about CanSats, parachutes, sensors or our team.' },
  { k: ['what is a cansat', 'what is cansat', 'cansat mean', 'define cansat', 'cansat?'], a: 'A CanSat is a mini satellite that fits inside the size of a drink can. It has a power supply, sensors, a small computer and a radio. It is released from a height, falls under a parachute and collects data on the way down.' },
  { k: ['edith mean', 'edith stand', 'name edith', 'why edith', 'stands for'], a: 'EDITH stands for <b>E</b>nvironmental · <b>D</b>ata · <b>I</b>maging · <b>T</b>elemetry <b>H</b>ub — because our CanSat studies the environment, collects data, takes images and sends telemetry.' },
  { k: ['team', 'members', 'who are you', 'who built', 'students', 'engineers'], a: 'Team EDITH is five engineering students from Bahrain Polytechnic: Fatima Ahmed (Project Manager), Ali Aljazeeri (Mechanical Lead), Malak Almusawi (Electrical Lead), Mohammed Almahdi (Software &amp; Data Lead) and Mariam Mahmood (Science &amp; Outreach Lead). See the "Meet the Team" section!' },
  { k: ['polytechnic', 'university', 'college', 'school'], a: 'We study engineering at Bahrain Polytechnic in the Kingdom of Bahrain.' },
  { k: ['pm2.5', 'pm 2.5', 'pm10', 'pm1', 'particulate', 'particle', 'dust'], a: 'Particulate matter (PM) is tiny bits of dust, smoke and pollution in the air. PM10 = 10 micrometres or smaller, PM2.5 = 2.5 µm or smaller, PM1.0 = 1 µm or smaller. A human hair is about 70 µm wide, so these are very small!' },
  { k: ['health', 'lungs', 'dangerous', 'harmful', 'breathe'], a: 'The smaller the particle, the deeper it can travel into our body. PM2.5 can reach deep into the lungs, and the tiniest particles can even reach the blood. That is why measuring them is important.' },
  { k: ['rocket', 'launch', 'fly up', 'ascend', 'go up', 'space'], a: 'Good question! EDITH is <b>not</b> launched upward and does not go to space. It is <b>released from about 150 metres</b> and comes <b>down</b> under a parachute.' },
  { k: ['parachute', 'chute', 'slow down', 'drag'], a: 'The parachute catches air and creates drag, which slows the fall. This makes the descent longer (more time to collect data) and the landing safer. The planned descent speed is about 5 m/s.' },
  { k: ['how high', 'height', 'altitude', '150', 'released from', 'release'], a: 'The CanSat will be released from an altitude of about 150 metres. Then it falls under its parachute to the ground.' },
  { k: ['how long', 'descent time', 'how fast', 'speed', 'seconds'], a: 'At a planned speed of about 5 m/s, falling 150 m takes about 30 seconds (150 ÷ 5 = 30). Try changing the parachute in our Simulator to see the difference!' },
  { k: ['sensor', 'sensors', 'instruments', 'what does it carry', 'inside'], a: 'EDITH carries: a particle sensor, a barometer (pressure → height), a motion sensor (tilt and spin), a humidity sensor, GPS, a downward camera, a long-range radio and a memory card. Explore them in the 3D model!' },
  { k: ['barometer', 'pressure', 'measures height', 'measure height', 'know its height', 'know height', 'height sensor', 'measures altitude'], a: 'A barometer measures air pressure. Pressure gets lower as you go higher, so the CanSat can calculate its height. Near the ground, pressure drops about 1.2 hPa for every 10 metres.' },
  { k: ['humidity', 'moisture', 'wet'], a: 'Humidity means how much water is in the air. EDITH has a small humidity sensor that measures it during the fall.' },
  { k: ['gps', 'location', 'latitude', 'longitude', 'navigation', 'where'], a: 'GPS uses signals from satellites to work out position and time. EDITH carries GPS to record where it is during the mission.' },
  { k: ['camera', 'photo', 'image', 'picture'], a: 'A small camera looks down through the bottom of the CanSat and saves photos during the fall. The photos are stored on board (not sent by radio).' },
  { k: ['radio', 'lora', 'telemetry', 'signal', 'antenna', 'communication'], a: 'EDITH sends a small data message to the ground station about once per second using LoRa, a long-range, low-power radio. The ground station records how strong and clear each message is.' },
  { k: ['spin', 'rotation', 'tilt', 'rotate'], a: 'Under the parachute, the CanSat can spin and swing. This changes where its antenna points, which may change the radio signal. A motion sensor records the tilt and spin during the fall.' },
  { k: ['memory', 'sd card', 'backup', 'save', 'store'], a: 'Everything is also saved on a memory card inside the CanSat. Our rule: a lost radio message must never mean lost data!' },
  { k: ['battery', 'power', 'energy'], a: 'The CanSat runs on a battery with power regulators that feed the computer, sensors and radio. It must stay powered for the whole launch window, so we test the battery before flight.' },
  { k: ['material', 'shell', 'body', 'made of', 'print', 'petg'], a: 'The shell is 3D-printed in PETG plastic — strong, light and more heat-resistant than PLA, which is useful in Bahrain\'s sunshine.' },
  { k: ['size', 'how big', 'dimension'], a: 'A CanSat must fit inside a space about the size of a soft-drink can — small but packed with technology!' },
  { k: ['weight', 'mass', 'heavy'], a: 'The competition sets a maximum mass, and teams must stay under it with a safety margin. Our design is within the limit. Exact internal figures stay within the team.' },
  { k: ['ground station', 'laptop', 'receiver'], a: 'On the ground, a receiver catches the radio messages and shows them on a laptop, so the team can watch the data live.' },
  { k: ['land', 'landing', 'after', 'recovery', 'find'], a: 'When the height stops changing, the CanSat knows it has landed. It saves its files and sends a "find me" signal. The team then recovers it and reads its memory cards.' },
  { k: ['competition', 'cansat bahrain', 'gcc', 'contest'], a: 'CanSat Bahrain 2026 is the very first CanSat competition in the GCC. Teams design, build and fly their own CanSats.' },
  { k: ['when', 'date', 'mission day', 'countdown', 'competition day'], a: 'Mission Day is <b>12 December 2026</b>. Check the live countdown on the Mission Control homepage!' },
  { k: ['support', 'sponsor', 'help', 'collaborate', 'donate', 'contact', 'message'], a: 'Thank you! 💙 Support is not only money — following and sharing helps too. To collaborate or sponsor, <a href="' + CONFIG.instagram + '" target="_blank" rel="noopener">send us a message on Instagram</a>. You can also make a Supporter Card!' },
  { k: ['instagram', 'tiktok', 'linkedin', 'social', 'follow'], a: 'Follow us! <a href="' + CONFIG.instagram + '" target="_blank" rel="noopener">Instagram</a> · <a href="' + CONFIG.tiktok + '" target="_blank" rel="noopener">TikTok</a> · <a href="' + CONFIG.linkedin + '" target="_blank" rel="noopener">LinkedIn</a>' },
  { k: ['simulator', 'simulation'], a: 'Try the Interactive Simulator: choose a parachute, mass and wind, then release the CanSat from 150 m. All numbers there are simulated for learning.' },
  { k: ['pdr', 'mcr', 'review', 'cdr'], a: 'Engineering projects pass through reviews. The MCR (Mission Concept Review) checks the idea; the PDR (Preliminary Design Review) shows the design is possible. Then come building, testing and flight readiness.' },
  { k: ['secret', 'confidential', 'code', 'classified', 'password', 'circuit', 'schematic', 'source code', 'exact'], a: 'Some technical details stay within the team until after the competition. 🔒 Keep an eye on the Classified Files section for future announcements!' },
  { k: ['thank', 'thanks', 'shukran'], a: 'You are welcome, Engineer! 🚀 Anything else you want to know?' }
];
const SUGGEST = ['What is the primary mission?', 'What is the secondary mission?', 'What is a CanSat?', 'Why a parachute?', 'What is PM2.5?', 'How high is the release?', 'What does EDITH stand for?', 'How can I support you?'];
function initAsk() {
  const log = $('#chatLog'), form = $('#chatForm'), inp = $('#chatInput');
  function add(html, who) { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function esc(s) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function answer(q) {
    const t = ' ' + q.toLowerCase().replace(/[^a-z0-9.? ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    const asksPrimary = /\b(?:(?:primary|main|first|air quality|particulate matter) (?:missions?|experiments?)|altitude bands?|ground reference|sensirion|sps ?30)\b/.test(t);
    const asksSecondary = /\b(?:(?:secondary|second|other) (?:missions?|experiments?)|gimbal|rssi|snr|packet delivery|ai positioning|gps (?:denied|is denied|is unavailable)|without gps|satellite image database)\b/.test(t);
    if ((asksPrimary && asksSecondary) || /\b(?:both missions?|primary and secondary)\b/.test(t)) return MISSION_OVERVIEW_ANSWER;
    if (asksPrimary) return PRIMARY_MISSION_ANSWER;
    if (asksSecondary) return SECONDARY_MISSION_ANSWER;
    const asksOverview = /\b(?:what (?:is|are|s)|tell me about|learn about) (?:(?:the|our|your|(?:team )?edith(?: s)?) )?(?:missions?|experiments?)\b/.test(t)
      || /\bwhat (?:do you|will (?:it|you|the cansat)|does (?:edith|the cansat)) measure\b/.test(t);
    if (asksOverview && !/\bmission day\b/.test(t)) return MISSION_OVERVIEW_ANSWER;
    let best = null, bs = 0;
    for (const e of KB) {
      let s = 0;
      for (const k of e.k) {
        const hit = k.length <= 4 ? t.includes(' ' + k + ' ') || t.includes(' ' + k + '?') : t.includes(k);
        if (hit) s += k.length > 4 ? 2 + k.split(' ').length : 1;
      }
      if (s > bs) { bs = s; best = e; }
    }
    if (best) return best.a;
    if (/\b(?:missions?|experiments?)\b/.test(t)) return MISSION_OVERVIEW_ANSWER;
    return 'Hmm, I am not sure about that one. I can explain our missions, CanSats, parachutes, particles in the air (PM), sensors, radio telemetry, GPS, our team and how to support us. Try one of the suggestions below!';
  }
  function ask(q) {
    if (!q.trim()) return;
    add(esc(q), 'user'); inp.value = '';
    const typing = add('<span></span><span></span><span></span>', 'bot typing');
    setTimeout(() => { typing.remove(); add(answer(q), 'bot'); }, 550 + Math.random() * 400);
  }
  form.addEventListener('submit', e => { e.preventDefault(); ask(inp.value); });
  $('#chatSuggest').innerHTML = SUGGEST.map(s => `<button type="button">${s}</button>`).join('');
  $('#chatSuggest').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  add('Hello, Engineer! 👋 I am <b>EDITH</b>, your mission learning assistant. Ask me about our missions, CanSats, parachutes, sensors or our team.', 'bot');
}

/* =========================================================
   CLASSIFIED FILES
   ========================================================= */
const FILES = [
  ['FILE-000', 'EDITH mission briefs', '#mission'],
  ['FILE-001', 'Mission Day briefing'], ['FILE-002', 'First data from the sky'], ['FILE-003', 'Flight results'],
  ['FILE-004', 'Team announcement'], ['FILE-005', 'Partners & supporters'], ['FILE-006', 'Post-mission report']
];
function initClassified() {
  $('#files').innerHTML = FILES.map(([id, title, href]) => href
    ? `<a class="file file-public" href="${href}"><span class="stamp">PUBLIC</span><small>${id}</small><h4>${title}</h4><small>Read the mission briefs →</small></a>`
    : `<div class="file" tabindex="0" role="button" aria-label="${title} — locked"><span class="stamp">CLASSIFIED</span><small>${id}</small><h4>${title}</h4><span class="redact m"></span><span class="redact"></span><span class="redact s"></span><small>Status: locked · coming soon</small></div>`).join('');
  $$('#files .file[role="button"]').forEach(f => {
    const fn = () => toast('🔒 This file is locked. It opens with a future team announcement.');
    f.addEventListener('click', fn); f.addEventListener('keydown', e => { if (e.key === 'Enter') fn(); });
  });
  $('#vaultForm').addEventListener('submit', e => {
    e.preventDefault();
    const code = $('#vaultCode').value.trim();
    const ring = $('#lockRing'), st = $('#vaultStatus');
    ring.classList.remove('denied'); void ring.offsetWidth; ring.classList.add('denied');
    st.classList.add('denied');
    st.textContent = !code ? 'PLEASE ENTER A CODE' : code.toUpperCase() === 'EDITH' ? 'NICE TRY, ENGINEER 😉 · STILL LOCKED' : 'ACCESS DENIED · RESTRICTED FILES REMAIN LOCKED';
    setTimeout(() => { ring.classList.remove('denied'); st.classList.remove('denied'); st.textContent = 'ACCESS LEVEL: RESTRICTED'; }, 2600);
    $('#vaultCode').value = '';
  });
}

/* =========================================================
   SUPPORTER CARD (1080 × 1920 PNG)
   ========================================================= */
function initSupporterCard() {
  const cv = $('#cardCanvas'), ctx = cv.getContext('2d');
  const W = 1080, H = 1920;
  const logo = new Image();
  logo.src = 'assets/edith-logo-dark.png';
  let generated = false, cardId = '';
  // seeded random so stars stay the same
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fitText(text, maxW, start, weight, family) {
    let s = start;
    do { ctx.font = `${weight} ${s}px ${family}`; s -= 4; } while (ctx.measureText(text).width > maxW && s > 40);
  }
  function draw(name) {
    const r = rng(20261212);
    // background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#030913'); bg.addColorStop(.5, '#08203f'); bg.addColorStop(1, '#030913');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 520, 50, W / 2, 520, 800);
    glow.addColorStop(0, 'rgba(58,143,214,.35)'); glow.addColorStop(1, 'rgba(58,143,214,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // stars
    for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(220,235,255,${.2 + r() * .8})`; const s = r() * 3; ctx.fillRect(r() * W, r() * H, s, s); }
    // grid
    ctx.strokeStyle = 'rgba(142,197,240,.06)'; ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // frame + corner brackets
    ctx.strokeStyle = 'rgba(142,197,240,.45)'; ctx.lineWidth = 3;
    roundRect(50, 50, W - 100, H - 100, 40); ctx.stroke();
    ctx.strokeStyle = '#8EC5F0'; ctx.lineWidth = 8;
    [[70, 70, 1, 1], [W - 70, 70, -1, 1], [70, H - 70, 1, -1], [W - 70, H - 70, -1, -1]].forEach(([x, y, dx, dy]) => { ctx.beginPath(); ctx.moveTo(x, y + dy * 80); ctx.lineTo(x, y); ctx.lineTo(x + dx * 80, y); ctx.stroke(); });
    // header text
    ctx.textAlign = 'center'; ctx.fillStyle = '#8EC5F0';
    ctx.font = '600 30px "JetBrains Mono", monospace';
    ctx.fillText('CANSAT BAHRAIN 2026 · MISSION CONTROL', W / 2, 150);
    // logo
    if (logo.complete && logo.naturalWidth) {
      const lw = 620, lh = lw * logo.naturalHeight / logo.naturalWidth;
      ctx.drawImage(logo, (W - lw) / 2, 200, lw, lh);
    }
    // orbit rings
    ctx.strokeStyle = 'rgba(142,197,240,.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(W / 2, 1010, 420, 70, -0.08, 0, Math.PI * 2); ctx.stroke();
    // title badge
    const by = 680;
    const bgr = ctx.createLinearGradient(170, by, W - 170, by);
    bgr.addColorStop(0, '#2a6fbf'); bgr.addColorStop(1, '#4aa3ec');
    ctx.fillStyle = bgr; roundRect(140, by, W - 280, 120, 60); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 58px "Space Grotesk", sans-serif';
    ctx.fillText('EDITH MISSION SUPPORTER', W / 2, by + 80);
    // name
    ctx.fillStyle = '#8ea3bf'; ctx.font = '400 40px "Space Grotesk", sans-serif';
    ctx.fillText('Proudly supported by', W / 2, 920);
    const displayName = name || 'Your Name';
    fitText(displayName, W - 200, 140, 700, '"Space Grotesk", sans-serif');
    const ng = ctx.createLinearGradient(0, 960, 0, 1100);
    ng.addColorStop(0, '#ffffff'); ng.addColorStop(1, '#8EC5F0');
    ctx.fillStyle = ng; ctx.shadowColor = 'rgba(142,197,240,.7)'; ctx.shadowBlur = 40;
    ctx.fillText(displayName, W / 2, 1080);
    ctx.shadowBlur = 0;
    // CanSat under parachute (descending)
    const cx = W / 2, cy = 1330;
    const cg = ctx.createLinearGradient(cx - 150, cy - 210, cx + 150, cy - 110);
    cg.addColorStop(0, '#8EC5F0'); cg.addColorStop(1, '#3A8FD6');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(cx - 150, cy - 110); ctx.quadraticCurveTo(cx, cy - 330, cx + 150, cy - 110);
    for (let i = 3; i >= -3; i--) ctx.quadraticCurveTo(cx + i * 43 + 21, cy - 92, cx + i * 43, cy - 110);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(234,243,255,.7)'; ctx.lineWidth = 2.5;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 46, cy - 108); ctx.lineTo(cx, cy - 20); ctx.stroke(); }
    ctx.fillStyle = '#e8eff8'; roundRect(cx - 34, cy - 20, 68, 110, 10); ctx.fill();
    ctx.fillStyle = '#0B2A52'; ctx.fillRect(cx - 34, cy - 20, 68, 16); ctx.fillRect(cx - 34, cy + 74, 68, 16);
    ctx.fillStyle = '#3A8FD6'; ctx.fillRect(cx - 34, cy + 28, 68, 10);
    ctx.strokeStyle = 'rgba(142,197,240,.35)'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 22, cy + 105); ctx.lineTo(cx + i * 22, cy + 170 + Math.abs(i) * -20); ctx.stroke(); }
    // mission line
    ctx.fillStyle = '#dbe7f7'; ctx.font = '500 38px "Space Grotesk", sans-serif';
    ctx.fillText('Supporting Team EDITH from', W / 2, 1580);
    ctx.fillText('Bahrain Polytechnic on its CanSat mission', W / 2, 1630);
    ctx.fillStyle = '#8EC5F0'; ctx.font = '600 32px "JetBrains Mono", monospace';
    ctx.fillText('MISSION DAY · 12 · 12 · 2026', W / 2, 1700);
    // url
    ctx.fillStyle = 'rgba(142,197,240,.12)'; roundRect(160, 1735, W - 320, 70, 35); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '600 32px "JetBrains Mono", monospace';
    fitText(siteLabel(), W - 380, 32, 600, '"JetBrains Mono", monospace');
    ctx.fillText(siteLabel(), W / 2, 1782);
    // footnote
    ctx.fillStyle = '#6f86a6'; ctx.font = '400 24px "JetBrains Mono", monospace';
    ctx.fillText(`Supporter card · not an official team member${cardId ? ' · ' + cardId : ''}`, W / 2, 1848);
    ctx.textAlign = 'start';
  }
  const input = $('#supName');
  function clean(s) { return s.replace(/\s+/g, ' ').trim().slice(0, 28); }
  function generate() {
    const name = clean(input.value);
    if (!name) { toast('Please type your name first.'); input.focus(); return; }
    cardId = 'SUP-' + Math.floor(1000 + Math.random() * 9000);
    draw(name); generated = true;
    $('#cardDownload').disabled = false; $('#cardShare').disabled = false;
    $('#cardHint').textContent = 'Your card is ready! Download or share it.';
  }
  function filename() { return 'EDITH-Mission-Supporter-' + (clean(input.value).replace(/[^a-z0-9]+/gi, '-') || 'card') + '.png'; }
  function getBlob() { return new Promise(res => cv.toBlob(res, 'image/png')); }
  async function download() {
    if (!generated) generate(); if (!generated) return;
    const blob = await getBlob(); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Card downloaded! Share it on your story 💙');
  }
  async function share() {
    if (!generated) generate(); if (!generated) return;
    const blob = await getBlob();
    const file = new File([blob], filename(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'EDITH Mission Supporter', text: 'I support Team EDITH on their CanSat mission! ' + siteUrl() }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    toast('Sharing is not supported on this device — downloading instead.');
    download();
  }
  $('#cardGenerate').addEventListener('click', generate);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') generate(); });
  input.addEventListener('input', () => { if (generated) draw(clean(input.value)); });
  $('#cardDownload').addEventListener('click', download);
  $('#cardShare').addEventListener('click', share);
  $('#cardCopy').addEventListener('click', copySiteLink);
  const redraw = () => draw(clean(input.value));
  logo.onload = redraw;
  document.fonts && document.fonts.ready.then(redraw);
  redraw();
}

/* =========================================================
   SUPPORT MODAL
   ========================================================= */
function initSupportModal() {
  const m = $('#supportModal');
  let lastFocus;
  function open() { lastFocus = document.activeElement; m.hidden = false; document.body.style.overflow = 'hidden'; setTimeout(() => $('.modal-x', m).focus(), 50); }
  function close() { m.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); }
  $$('[data-open-support]').forEach(b => b.addEventListener('click', open));
  $$('[data-close]', m).forEach(b => b.addEventListener('click', close));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) close(); });
  $$('[data-copy-link]').forEach(b => b.addEventListener('click', copySiteLink));
  $$('[data-share-site]').forEach(b => b.addEventListener('click', shareSite));
}

/* =========================================================
   BOOT
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  initSocial();
  initIntro();
  initNav();
  initHero();
  initCountdown();
  initTeam();
  initSimulator();
  initResearch();
  initLab();
  initTracker();
  initAsk();
  initClassified();
  initSupporterCard();
  initSupportModal();
  // re-run reveal observer for dynamically added team cards
  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: .1 });
  $$('.tcard.reveal').forEach(x => rio.observe(x));
  // If the 3D library could not load (e.g. no internet), tell the visitor.
  setTimeout(() => {
    const l = $('#threeLoading');
    if (l && l.style.display !== 'none') l.textContent = 'The 3D model needs an internet connection to load. Please check your connection and refresh.';
  }, 10000);
});
