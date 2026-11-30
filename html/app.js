'use strict';

/* ---------- Pomocné ---------- */
const $ = (id) => document.getElementById(id);
const fmtInt = (n) => n.toLocaleString('cs-CZ');
const fmtPct = (x) => (x * 100).toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %';
const fmtPp = (x) => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' p. b.';
const fmt1 = (x) => x.toLocaleString('cs-CZ', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtSig = (x) => x.toLocaleString('cs-CZ', { maximumSignificantDigits: 3 });
const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const gamesWord = (n) => fmtInt(n) + ' ' + plural(n, 'hra', 'hry', 'her');
function fmtSeconds(s) {
  if (s < 60) return fmt1(s) + ' s';
  const m = Math.floor(s / 60);
  return m + ' min ' + Math.round(s - m * 60) + ' s';
}
function fmtInterval(ms) {
  if (ms >= 1000) return fmtSig(ms / 1000) + ' s';
  if (ms >= 1) return fmtSig(ms) + ' ms';
  return fmtSig(ms * 1000) + ' µs';
}

/* ---------- Úložiště (jen pohodlí, smí selhat) ---------- */
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* nevadí */ }
  },
};

/* ---------- Náhoda ---------- */
// Ruční hra a semínka simulací: kryptografický generátor.
const RND = new Uint32Array(256);
let rndPos = RND.length;
function randInt(n) {
  if (rndPos >= RND.length) { crypto.getRandomValues(RND); rndPos = 0; }
  return RND[rndPos++] % n; // zkreslení n / 2^32, pro n <= 100 zanedbatelné
}
function newSeed() { const s = new Uint32Array(2); crypto.getRandomValues(s); return [s[0], s[1]]; }

// Simulace: náhoda hry č. i je odvozená z (semínko, i) silnou míchací funkcí.
// Každou hru libovolného běhu jde tedy kdykoli znovu přehrát a ukázat v detailu,
// aniž by se musely ukládat miliony her.
function mix32(x) {
  x ^= x >>> 16; x = Math.imul(x, 0x21f0aaad);
  x ^= x >>> 15; x = Math.imul(x, 0x735a2d97);
  x ^= x >>> 15;
  return x >>> 0;
}
// j-té náhodné číslo 0..n-1 v rámci hry s hashem h
function draw(h, s, j, n) {
  return Math.floor((mix32(h ^ (s + Math.imul(j + 1, 0x9e3779b9))) * n) / 4294967296);
}
// Rychlá verze pro počítání. Bit 1 = vyhrál hráč, který zůstává, bit 2 = hráč, který mění.
// Měnící hráč vyhraje právě tehdy, když napoprvé auto netrefil.
function playGame(seed, n, i) {
  const h = mix32(i ^ seed[0]), s = seed[1];
  return (draw(h, s, 0, n) === draw(h, s, 1, n) ? 1 : 0) | (draw(h, s, 2, n) !== draw(h, s, 3, n) ? 2 : 0);
}
// Plný průběh hry č. i pro oba hráče (stejná náhoda jako playGame).
// Moderátor otevře n − 2 dveří s kozou a nechá zavřené jedny další (kept):
// pokud hráč auto netrefil, musí to být dveře s autem, jinak náhodné jiné.
function gameDetail(seed, n, i) {
  const h = mix32(i ^ seed[0]), s = seed[1];
  const player = (jCar, jPick, jOther, switched) => {
    const car = draw(h, s, jCar, n), pick = draw(h, s, jPick, n);
    let kept;
    if (pick !== car) kept = car;
    else { kept = draw(h, s, jOther, n - 1); if (kept >= pick) kept++; }
    const final = switched ? kept : pick;
    return { car, pick, kept, final, win: final === car };
  };
  return { stay: player(0, 1, 4, false), sw: player(2, 3, 5, true) };
}

/* ---------- Obrázky ---------- */
const CAR_SVG = `<svg class="car-svg" viewBox="0 0 120 68" aria-hidden="true">
<ellipse class="c-shadow" cx="60" cy="63" rx="52" ry="4"/>
<path class="c-body" d="M6 47c0-7 4-11 12-12l16-2 14-14c3-3 7-4 11-4h24c6 0 10 2 13 7l9 11c9 1 13 5 13 12v5c0 3-2 5-5 5H11c-3 0-5-2-5-5z"/>
<path class="c-glass" d="M51 21c2-2 4-3 7-3h13v15H39z"/>
<path class="c-glass" d="M75 18h8c4 0 7 2 9 5l7 10H75z"/>
<path class="c-line" d="M73 34v16M38 36h66"/>
<rect class="c-light" x="107" y="40" width="7" height="4" rx="2"/>
<rect class="c-tail" x="6" y="40" width="5" height="4" rx="2"/>
<circle class="c-tire" cx="31" cy="54" r="10"/><circle class="c-rim" cx="31" cy="54" r="4.5"/>
<circle class="c-tire" cx="91" cy="54" r="10"/><circle class="c-rim" cx="91" cy="54" r="4.5"/>
</svg>`;

const GOAT_SVG = `<svg class="goat-svg" viewBox="0 0 120 100" aria-hidden="true">
<ellipse class="c-shadow" cx="58" cy="94" rx="40" ry="4"/>
<rect class="g-leg" x="30" y="62" width="7" height="30" rx="3"/><rect class="g-leg back" x="40" y="62" width="7" height="28" rx="3"/>
<rect class="g-leg" x="68" y="62" width="7" height="30" rx="3"/><rect class="g-leg back" x="78" y="62" width="7" height="28" rx="3"/>
<path class="g-body" d="M24 48c-6-5-6-12-2-15 2 5 5 7 8 8z"/>
<ellipse class="g-body" cx="56" cy="56" rx="33" ry="17"/>
<path class="g-body" d="M76 50c3-10 8-18 12-24l12 9c-3 8-7 15-12 22z"/>
<path class="g-horn" d="M90 20c-3-9-9-14-16-15 6 4 9 10 10 17zM96 19c0-8-3-14-8-17 3 5 4 11 3 18z"/>
<path class="g-body" d="M84 24c4-6 10-8 16-5l11 9c3 3 2 7-2 8l-9 3c-7 2-13-2-16-8z"/>
<ellipse class="g-ear" cx="84" cy="26" rx="9" ry="3.5" transform="rotate(-25 84 26)"/>
<circle class="g-eye" cx="100" cy="25" r="2"/>
<path class="g-beard" d="M103 37l4 11-8-9z"/>
<circle class="g-eye" cx="110" cy="31" r="1.2"/>
</svg>`;

function leafSvg(num) {
  return `<svg viewBox="0 0 100 140" aria-hidden="true">
<rect class="d-leaf" x="0" y="0" width="100" height="140" rx="3"/>
<rect class="d-panel" x="13" y="12" width="74" height="52" rx="3"/>
<rect class="d-panel" x="13" y="74" width="74" height="54" rx="3"/>
<circle class="d-plaque" cx="50" cy="38" r="15"/>
<text class="d-num" x="50" y="45" text-anchor="middle">${num}</text>
<circle class="d-knob" cx="85" cy="80" r="4.5"/>
</svg>`;
}
const prizeSvg = (p) => (p === 'car' ? CAR_SVG : GOAT_SVG);

// Neinteraktivní dveře do ilustrací. prize = 'car' | 'goat' otevře dveře.
function staticDoor(num, { prize = null, sel = false, mark = '', tag = '', cls = '' } = {}) {
  const c = ['door', 'mini'];
  if (prize) c.push('open', prize);
  if (sel) c.push('selected');
  if (cls) c.push(cls);
  return `<div class="slot"><div class="${c.join(' ')}"><span class="behind">${prize ? prizeSvg(prize) : ''}</span>` +
    `<span class="leaf">${leafSvg(num)}</span>${mark ? `<span class="mark">${mark}</span>` : ''}</div>` +
    `<span class="tag">${tag}</span></div>`;
}

// Řada malých dlaždic pro jednu hru s n dveřmi (simulace, detail běhu).
function tilesHtml(n, g) {
  let out = `<span class="tiles${n > 12 ? ' dense' : ''}">`;
  for (let k = 0; k < n; k++) {
    let c = 't ' + (k === g.car ? 'car' : 'goat');
    if (k !== g.pick && k !== g.kept) c += ' opened';
    if (k === g.pick) c += ' pick';
    if (k === g.final) c += ' final';
    out += `<span class="${c}"></span>`;
  }
  return out + '</span>';
}

/* ---------- Ilustrace ve vysvětlení ---------- */
function renderIllustrations() {
  $('hero-art').innerHTML = '<div class="doors">' +
    staticDoor(1) + staticDoor(2, { prize: 'goat' }) + staticDoor(3, { mark: '?' }) + '</div>';

  const scenes = {
    pick: [staticDoor(1, { sel: true, tag: 'tvoje volba' }), staticDoor(2), staticDoor(3)],
    reveal: [staticDoor(1, { sel: true, tag: 'tvoje volba' }), staticDoor(2), staticDoor(3, { prize: 'goat', tag: 'moderátor' })],
    choice: [staticDoor(1, { sel: true, mark: '?', tag: 'zůstat?' }), staticDoor(2, { mark: '?', tag: 'změnit?' }), staticDoor(3, { prize: 'goat' })],
  };
  document.querySelectorAll('.step-art').forEach((el) => {
    el.innerHTML = '<div class="doors">' + scenes[el.dataset.scene].join('') + '</div>';
  });

  // Tři možné polohy auta, hráč má dveře 1.
  const cases = [
    { car: 0, open: 'obě kozy, otevře 2 nebo 3', openDoor: 2, stay: true },
    { car: 1, open: 'musí otevřít 3', openDoor: 2, stay: false },
    { car: 2, open: 'musí otevřít 2', openDoor: 1, stay: false },
  ];
  $('cases').innerHTML = cases.map((c) => {
    const doors = [0, 1, 2].map((k) => staticDoor(k + 1, {
      prize: k === c.car ? 'car' : 'goat',
      sel: k === 0,
      cls: k === c.openDoor ? 'by-host' : 'peek',
    })).join('');
    const res = (ok, label) => `<span class="badge ${ok ? 'win' : 'lose'}">${label}: ${ok ? 'auto' : 'koza'}</span>`;
    return `<div class="case"><div class="case-label"><strong>Auto za ${c.car + 1}</strong><span>moderátor ${c.open}</span></div>` +
      `<div class="doors">${doors}</div><div class="case-res">${res(c.stay, 'Zůstat')}${res(!c.stay, 'Změnit')}</div></div>`;
  }).join('');

  // 100 dveří: vybral 1, moderátor nechal zavřené 58, zbytek otevřel.
  let h = '';
  for (let k = 0; k < 100; k++) {
    const c = k === 0 ? 'h pick' : k === 57 ? 'h kept' : 'h opened';
    h += `<span class="${c}"></span>`;
  }
  $('hundred').innerHTML = h;
}

/* ---------- Ruční hra ---------- */
const game = {
  car: 0, pick: -1, opened: -1, phase: 'pick', // pick → decide → done
  stats: store.get('mh-game', { stay: [0, 0], switch: [0, 0] }), // [výhry, hry]
};
const doorEls = [...document.querySelectorAll('#doors .door')];
const tagEls = [...document.querySelectorAll('#doors .tag')];
doorEls.forEach((d, i) => { d.innerHTML = `<span class="behind"></span><span class="leaf">${leafSvg(i + 1)}</span>`; });

function newGame() {
  game.car = randInt(3);
  game.pick = -1;
  game.opened = -1;
  game.phase = 'pick';
  doorEls.forEach((d, i) => {
    d.className = 'door';
    d.disabled = false;
    d.setAttribute('aria-label', 'Dveře ' + (i + 1));
    tagEls[i].textContent = '';
    tagEls[i].className = 'tag';
  });
  setStatus('Vyber si jedny dveře.');
  $('btn-stay').hidden = $('btn-switch').hidden = $('btn-next').hidden = true;
}

function setStatus(text, cls) {
  const el = $('game-status');
  el.textContent = text;
  el.className = 'status' + (cls ? ' ' + cls : '');
}

function setTag(i, text, cls) {
  tagEls[i].textContent = text;
  tagEls[i].className = 'tag' + (cls ? ' ' + cls : '');
}

function openDoor(i) {
  const d = doorEls[i];
  const isCar = i === game.car;
  d.querySelector('.behind').innerHTML = prizeSvg(isCar ? 'car' : 'goat');
  d.classList.add('open', isCar ? 'car' : 'goat');
  d.setAttribute('aria-label', `Dveře ${i + 1}: ${isCar ? 'auto' : 'koza'}`);
}

function pickDoor(i) {
  if (game.phase !== 'pick') return;
  game.pick = i;
  // Moderátor otevře jiné dveře s kozou. Když hráč trefil auto, vybírá náhodně ze dvou.
  const goats = [0, 1, 2].filter((k) => k !== i && k !== game.car);
  game.opened = goats[randInt(goats.length)];
  doorEls[i].classList.add('selected');
  setTag(i, 'tvoje volba', 'sel');
  doorEls.forEach((d) => { d.disabled = true; });
  game.phase = 'decide';
  setStatus('Moderátor otevírá dveře…');
  setTimeout(() => {
    openDoor(game.opened);
    setTag(game.opened, 'moderátor');
    const other = [0, 1, 2].find((k) => k !== i && k !== game.opened);
    setStatus(`Za dveřmi ${game.opened + 1} je koza. Zůstaneš u dveří ${i + 1}, nebo změníš na ${other + 1}? Klikni na dveře, nebo na tlačítko.`);
    // Rozhodnout jde i kliknutím na dveře: vlastní = zůstat, druhé zavřené = změnit.
    doorEls[i].disabled = doorEls[other].disabled = false;
    doorEls[i].setAttribute('aria-label', `Zůstat u dveří ${i + 1}`);
    doorEls[other].setAttribute('aria-label', `Změnit na dveře ${other + 1}`);
    $('btn-stay').textContent = `Zůstat u ${i + 1}`;
    $('btn-switch').textContent = `Změnit na ${other + 1}`;
    $('btn-stay').hidden = $('btn-switch').hidden = false;
    $('btn-stay').focus({ preventScroll: true });
  }, 450);
}

function decide(switched) {
  if (game.phase !== 'decide' || game.opened < 0 || $('btn-stay').hidden) return;
  const final = switched ? [0, 1, 2].find((k) => k !== game.pick && k !== game.opened) : game.pick;
  const won = final === game.car;
  const s = game.stats[switched ? 'switch' : 'stay'];
  s[0] += won ? 1 : 0;
  s[1] += 1;
  store.set('mh-game', game.stats);

  doorEls.forEach((d) => d.classList.remove('selected'));
  doorEls[final].classList.add('selected');
  setTag(final, 'konečná volba', 'sel');
  if (switched) setTag(game.pick, 'původní volba');
  game.phase = 'done';
  doorEls.forEach((d) => { d.disabled = true; });
  $('btn-stay').hidden = $('btn-switch').hidden = true;
  setStatus('Otevírám…');
  setTimeout(() => {
    [0, 1, 2].forEach((k) => { if (k !== game.opened) openDoor(k); });
    doorEls[final].classList.add(won ? 'won' : 'lost');
    setStatus(
      (switched ? `Změnil jsi na dveře ${final + 1}. ` : `Zůstal jsi u dveří ${final + 1}. `) +
        (won ? 'Vyhráváš auto!' : `Koza. Auto bylo za dveřmi ${game.car + 1}.`),
      won ? 'win' : 'lose',
    );
    $('btn-next').hidden = false;
    $('btn-next').focus({ preventScroll: true });
    renderGameStats();
  }, 350);
}

function renderGameStats() {
  for (const k of ['stay', 'switch']) {
    const [w, n] = game.stats[k];
    $('st-' + k).textContent = `${fmtInt(w)} / ${fmtInt(n)} výher`;
    $('st-' + k + '-p').textContent = n ? fmtPct(w / n) : '–';
    $('st-' + k + '-bar').style.width = (n ? (w / n) * 100 : 0) + '%';
  }
}

doorEls.forEach((d) => d.addEventListener('click', () => {
  const i = +d.dataset.i;
  if (game.phase === 'pick') pickDoor(i);
  else if (game.phase === 'decide' && i !== game.opened) decide(i !== game.pick);
}));
$('btn-stay').addEventListener('click', () => decide(false));
$('btn-switch').addEventListener('click', () => decide(true));
$('btn-next').addEventListener('click', newGame);
$('btn-reset-game').addEventListener('click', () => {
  game.stats = { stay: [0, 0], switch: [0, 0] };
  store.set('mh-game', game.stats);
  renderGameStats();
});

/* ---------- Graf ---------- */
const CHART_POINTS = 400;
function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

// range = [od, do) her, podbarví se (stránka v detailu běhu)
function drawChart(canvas, series, n, total, range) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 44, r: 14, t: 26, b: 28 };
  const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
  const x = (games) => pad.l + (games / total) * pw;
  const y = (p) => pad.t + (1 - p) * ph;
  const muted = cssVar('--muted'), border = cssVar('--border');

  if (range && series.length) {
    ctx.fillStyle = cssVar('--highlight');
    const x0 = x(range[0]), x1 = Math.max(x0 + 2, x(range[1]));
    ctx.fillRect(x0, pad.t, x1 - x0, ph);
  }

  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = muted;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let p = 0; p <= 1.0001; p += 0.25) {
    ctx.beginPath(); ctx.moveTo(pad.l, y(p)); ctx.lineTo(w - pad.r, y(p)); ctx.stroke();
    ctx.fillText(Math.round(p * 100) + ' %', pad.l - 6, y(p));
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (series && series.length) {
    ctx.textAlign = 'left';
    ctx.fillText('0', x(0), h - pad.b + 8);
    ctx.textAlign = 'right';
    ctx.fillText(gamesWord(total), x(total), h - pad.b + 8);
  } else {
    ctx.fillText('Spusť simulaci', pad.l + pw / 2, pad.t + ph / 2 + 10);
  }

  const lines = [
    { idx: 1, color: cssVar('--stay'), theory: 1 / n },
    { idx: 2, color: cssVar('--switch'), theory: (n - 1) / n },
  ];
  for (const L of lines) {
    ctx.strokeStyle = L.color;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, y(L.theory)); ctx.lineTo(w - pad.r, y(L.theory)); ctx.stroke();
    ctx.setLineDash([]);
    if (!series || !series.length) continue;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    series.forEach((pt, i) => { i ? ctx.lineTo(x(pt[0]), y(pt[L.idx])) : ctx.moveTo(x(pt[0]), y(pt[L.idx])); });
    ctx.stroke();
    const last = series[series.length - 1];
    ctx.fillStyle = L.color;
    ctx.beginPath(); ctx.arc(x(last[0]), y(last[L.idx]), 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // Legenda
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let lx = pad.l;
  for (const [label, color] of [['zůstat', cssVar('--stay')], ['změnit', cssVar('--switch')], ['teorie', muted]]) {
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    if (label === 'teorie') ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(lx, 10); ctx.lineTo(lx + 16, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = muted; ctx.fillText(label, lx + 21, 10);
    lx += 78;
  }
}

/* ---------- Simulace ---------- */
const TICKER = 48;
let sim = null;        // běžící simulace
let lastChart = null;  // { series, n, total } posledního běhu
let runs = store.get('mh-runs', []);

function readSimInputs() {
  let total = $('sim-n').value === 'custom' ? parseInt($('sim-custom').value, 10) : parseInt($('sim-n').value, 10);
  if (!Number.isFinite(total) || total < 1) total = 1000;
  total = Math.min(total, 10000000);
  let doors = parseInt($('sim-doors').value, 10);
  if (!Number.isFinite(doors)) doors = 3;
  doors = Math.min(100, Math.max(3, doors));
  let dur = $('sim-dur').value === 'custom' ? parseFloat($('sim-dur-custom').value) : parseFloat($('sim-dur').value);
  if (!Number.isFinite(dur) || dur < 0) dur = 0;
  dur = Math.min(dur, 3600);
  return { total, doors, dur };
}

function updateRateHint() {
  const { total, dur } = readSimInputs();
  const el = $('rate-hint');
  if (!dur) {
    el.textContent = 'Bez brzdy: prohlížeč hraje, co nejrychleji umí (řádově miliony her za sekundu).';
    return;
  }
  const perSec = total / dur;
  const interval = (dur * 1000) / total;
  let t = `≈ ${fmtSig(perSec)} ${plural(Math.round(perSec), 'hra', 'hry', 'her')} za sekundu, tedy jedna hra každých ${fmtInterval(interval)}.`;
  if (interval < 16.7) t += ` Obrazovka se překresluje asi 60× za sekundu, takže na jeden snímek připadne kolem ${fmtSig(perSec / 60)} her.`;
  el.textContent = t;
}

function showBars(pStay, pSwitch, n, empty) {
  $('bar-stay').style.width = pStay * 100 + '%';
  $('bar-switch').style.width = pSwitch * 100 + '%';
  $('bar-stay-v').textContent = empty ? '–' : fmtPct(pStay);
  $('bar-switch-v').textContent = empty ? '–' : fmtPct(pSwitch);
  $('th-stay').style.left = `calc(${(1 / n) * 100}% - 1px)`;
  $('th-switch').style.left = `calc(${((n - 1) / n) * 100}% - 1px)`;
}

function renderLive(s) {
  $('live-games').textContent = `${fmtInt(s.done)} / ${gamesWord(s.total)}`;
  $('live-time').textContent = fmtSeconds(s.elapsed / 1000) + (s.dur ? ' / ' + fmtSeconds(s.dur) : '');
  $('sim-progress').value = s.done / s.total;
  if (s.done > 0) {
    const g = gameDetail(s.seed, s.n, s.done - 1);
    $('live-stay-tiles').innerHTML = tilesHtml(s.n, g.stay);
    $('live-switch-tiles').innerHTML = tilesHtml(s.n, g.sw);
    const res = (ok) => `<span class="badge ${ok ? 'win' : 'lose'}">${ok ? 'auto' : 'koza'}</span>`;
    $('live-stay-res').innerHTML = res(g.stay.win);
    $('live-switch-res').innerHTML = res(g.sw.win);
    // posledních TICKER výsledků
    let ts = '', tw = '';
    for (let i = Math.max(0, s.done - TICKER); i < s.done; i++) {
      const r = playGame(s.seed, s.n, i);
      ts += `<i class="${r & 1 ? 'w' : 'l'}"></i>`;
      tw += `<i class="${r & 2 ? 'w' : 'l'}"></i>`;
    }
    $('tick-stay').innerHTML = ts;
    $('tick-switch').innerHTML = tw;
    showBars(s.winStay / s.done, s.winSwitch / s.done, s.n);
  }
  drawChart($('chart'), s.series, s.n, s.total);
}

function simulate(total, n, dur) {
  return new Promise((resolve) => {
    const s = {
      total, n, dur, seed: newSeed(), done: 0, winStay: 0, winSwitch: 0, series: [],
      step: Math.max(1, Math.floor(total / CHART_POINTS)), elapsed: 0, abort: false,
    };
    sim = s;
    const t0 = performance.now();
    function frame() {
      s.elapsed = performance.now() - t0;
      const target = s.abort ? s.done
        : dur > 0 ? Math.min(total, Math.floor((total * s.elapsed) / (dur * 1000))) : total;
      const deadline = performance.now() + 12; // práce na snímek, ať stránka nezamrzne
      const { seed, step } = s;
      let { done, winStay, winSwitch } = s;
      while (done < target) {
        const end = Math.min(target, done + 4096);
        for (; done < end; ) {
          const r = playGame(seed, n, done);
          winStay += r & 1;
          winSwitch += r >> 1;
          done++;
          if (done % step === 0 || done === total) s.series.push([done, winStay / done, winSwitch / done]);
        }
        if (performance.now() > deadline) break;
      }
      Object.assign(s, { done, winStay, winSwitch });
      renderLive(s);
      if (done < total && !s.abort) requestAnimationFrame(frame);
      else {
        if (s.series.at(-1)?.[0] !== done && done) s.series.push([done, winStay / done, winSwitch / done]);
        sim = null;
        resolve(s);
      }
    }
    requestAnimationFrame(frame);
  });
}

function setRunning(on) {
  const btn = $('btn-run');
  btn.textContent = on ? 'Zastavit' : 'Spustit znovu';
  btn.classList.toggle('stop', on);
  for (const id of ['sim-n', 'sim-custom', 'sim-doors', 'sim-dur', 'sim-dur-custom']) $(id).disabled = on;
  $('live').classList.toggle('running', on);
}

$('sim-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sim) { sim.abort = true; return; }
  const { total, doors, dur } = readSimInputs();
  $('sim-doors').value = doors;
  setRunning(true);
  const s = await simulate(total, doors, dur);
  setRunning(false);
  if (!s.done) return;
  lastChart = { series: s.series, n: doors, total };
  runs.push({
    id: (runs.at(-1)?.id || 0) + 1,
    time: Date.now(), doors, games: s.done, planned: total, aborted: s.done < total,
    dur, elapsed: Math.round(s.elapsed), seed: s.seed, winStay: s.winStay, winSwitch: s.winSwitch,
  });
  store.set('mh-runs', runs);
  renderRuns(true);
});

/* ---------- Historie ---------- */
let openRunId = null;
const replayCache = new Map(); // id běhu → přepočítaný průběh

function renderRuns(highlightNewest) {
  const body = $('runs-body');
  const foot = $('runs-foot');
  if (!runs.length) {
    body.innerHTML = '<tr class="empty"><td colspan="12">Zatím žádný běh. Spusť simulaci.</td></tr>';
    foot.innerHTML = '';
    return;
  }
  const rows = [];
  runs.slice().reverse().forEach((r, i) => {
    const tr = document.createElement('tr');
    tr.className = 'run' + (highlightNewest && i === 0 ? ' new' : '') + (r.id === openRunId ? ' is-open' : '');
    const th = (r.doors - 1) / r.doors;
    const ps = r.winSwitch / r.games;
    const toggle = document.createElement('td');
    const b = document.createElement('button');
    b.className = 'chev';
    b.setAttribute('aria-expanded', r.id === openRunId ? 'true' : 'false');
    b.setAttribute('aria-label', `Detail běhu ${r.id}`);
    toggle.append(b);
    tr.append(toggle);
    [
      r.id,
      new Date(r.time).toLocaleTimeString('cs-CZ'),
      r.doors,
      fmtInt(r.games) + (r.aborted ? ' ✕' : ''),
      r.elapsed != null ? fmtSeconds(r.elapsed / 1000) : '–',
      fmtInt(r.winStay),
      fmtPct(r.winStay / r.games),
      fmtInt(r.winSwitch),
      fmtPct(ps),
      fmtPct(th),
      fmtPp(ps - th),
    ].forEach((v) => { const td = document.createElement('td'); td.textContent = v; tr.append(td); });
    if (r.aborted) tr.title = `Zastaveno po ${fmtInt(r.games)} z ${fmtInt(r.planned)} her`;
    tr.addEventListener('click', () => toggleDetail(r.id));
    rows.push(tr);
    if (r.id === openRunId) rows.push(buildDetail(r));
  });
  body.replaceChildren(...rows);

  // Souhrn za každý počet dveří zvlášť
  const groups = new Map();
  for (const r of runs) {
    const g = groups.get(r.doors) || { runs: 0, games: 0, winStay: 0, winSwitch: 0 };
    g.runs++; g.games += r.games; g.winStay += r.winStay; g.winSwitch += r.winSwitch;
    groups.set(r.doors, g);
  }
  foot.replaceChildren(...[...groups].sort((a, b) => a[0] - b[0]).map(([doors, g]) => {
    const tr = document.createElement('tr');
    const th = (doors - 1) / doors;
    const ps = g.winSwitch / g.games;
    [
      '', 'Σ',
      `${g.runs} ${plural(g.runs, 'běh', 'běhy', 'běhů')}`,
      doors,
      fmtInt(g.games),
      '',
      fmtInt(g.winStay),
      fmtPct(g.winStay / g.games),
      fmtInt(g.winSwitch),
      fmtPct(ps),
      fmtPct(th),
      fmtPp(ps - th),
    ].forEach((v) => { const td = document.createElement('td'); td.textContent = v; tr.append(td); });
    return tr;
  }));
}

function toggleDetail(id) {
  openRunId = openRunId === id ? null : id;
  renderRuns(false);
}

/* ---------- Detail běhu: všechny hry ---------- */
const PAGE = 50;
const CP = 1024; // kontrolní body průběžných součtů po CP hrách

function replayRun(r, onProgress) {
  if (replayCache.has(r.id)) return Promise.resolve(replayCache.get(r.id));
  return new Promise((resolve) => {
    const total = r.games, n = r.doors, seed = r.seed;
    const step = Math.max(1, Math.floor(total / CHART_POINTS));
    const cpStay = new Int32Array(Math.floor(total / CP) + 1);
    const cpSwitch = new Int32Array(cpStay.length);
    const series = [];
    let i = 0, ws = 0, ww = 0;
    function chunk() {
      const deadline = performance.now() + 14;
      while (i < total && performance.now() < deadline) {
        const end = Math.min(total, i + 8192);
        for (; i < end; i++) {
          if (i % CP === 0) { cpStay[i / CP] = ws; cpSwitch[i / CP] = ww; }
          const res = playGame(seed, n, i);
          ws += res & 1;
          ww += res >> 1;
          const p = i + 1;
          if (p % step === 0 || p === total) series.push([p, ws / p, ww / p]);
        }
      }
      onProgress(i / total);
      if (i < total) setTimeout(chunk, 0);
      else {
        const rep = { series, cpStay, cpSwitch, ok: ws === r.winStay && ww === r.winSwitch };
        replayCache.set(r.id, rep);
        resolve(rep);
      }
    }
    chunk();
  });
}

// Průběžné výhry v hrách [0, a)
function cumulativeAt(r, rep, a) {
  const k = Math.floor(a / CP);
  let ws = rep.cpStay[k], ww = rep.cpSwitch[k];
  for (let i = k * CP; i < a; i++) { const res = playGame(r.seed, r.doors, i); ws += res & 1; ww += res >> 1; }
  return [ws, ww];
}

function buildDetail(r) {
  const tr = document.createElement('tr');
  tr.className = 'detail';
  const td = document.createElement('td');
  td.colSpan = 12;
  tr.append(td);
  tr.addEventListener('click', (e) => e.stopPropagation());

  if (!r.seed) {
    td.innerHTML = '<div class="detail-box"><p class="muted">Tenhle běh je ze starší verze stránky a jednotlivé hry se u něj neuložily. U nových běhů detail funguje.</p></div>';
    return tr;
  }
  const n = r.doors;
  const speed = r.elapsed ? r.games / (r.elapsed / 1000) : 0;
  td.innerHTML = `<div class="detail-box">
    <div class="detail-facts">
      <div><span>Her</span><strong>${fmtInt(r.games)}${r.aborted ? ` z ${fmtInt(r.planned)} (zastaveno)` : ''}</strong></div>
      <div><span>Dveří</span><strong>${n}</strong></div>
      <div><span>Trvání</span><strong>${fmtSeconds(r.elapsed / 1000)}${r.dur ? ` (nastaveno ${fmtSeconds(r.dur)})` : ' (co nejrychleji)'}</strong></div>
      <div><span>Rychlost</span><strong>${speed ? '≈ ' + fmtSig(speed) + ' her/s' : '–'}</strong></div>
      <div><span>Zůstat</span><strong class="c-stay">${fmtPct(r.winStay / r.games)}</strong></div>
      <div><span>Změnit</span><strong class="c-switch">${fmtPct(r.winSwitch / r.games)}</strong></div>
    </div>
    <div class="detail-chart"><canvas role="img" aria-label="Vývoj úspěšnosti v běhu ${r.id}"></canvas>
      <p class="hint">Kliknutím do grafu skočíš na hry v tom místě. Podbarvená je zobrazená stránka.</p></div>
    <div class="detail-loading">Přepočítávám hry… <span>0 %</span></div>
    <div class="games" hidden>
      <div class="pager">
        <button class="btn sm" data-go="first" aria-label="První stránka">«</button>
        <button class="btn sm" data-go="prev" aria-label="Předchozí stránka">‹</button>
        <span class="pager-info"></span>
        <button class="btn sm" data-go="next" aria-label="Další stránka">›</button>
        <button class="btn sm" data-go="last" aria-label="Poslední stránka">»</button>
        <label class="jump">Hra č. <input type="number" min="1" max="${r.games}" inputmode="numeric"></label>
      </div>
      <div class="table-wrap"><table class="games-table">
        <thead><tr><th>Hra</th><th>Zůstává</th><th></th><th>Mění</th><th></th><th>Průběžně zůstat</th><th>Průběžně změnit</th></tr></thead>
        <tbody></tbody>
      </table></div>
    </div>
  </div>`;

  const box = td.firstElementChild;
  const canvas = box.querySelector('canvas');
  const gamesEl = box.querySelector('.games');
  const tbody = box.querySelector('tbody');
  const info = box.querySelector('.pager-info');
  const jump = box.querySelector('.jump input');
  const pages = Math.ceil(r.games / PAGE);
  let page = 0, rep = null;

  const tilesOrText = (g, switched) => {
    const t = n <= 12 ? tilesHtml(n, g) : '';
    const txt = `auto ${g.car + 1}, volba ${g.pick + 1}` + (switched ? ` → ${g.final + 1}` : '');
    return `<td class="g-cell ${switched ? 'p-switch' : 'p-stay'}">${t}<span class="g-txt">${txt}</span></td>`;
  };
  const badge = (ok) => `<td><span class="badge ${ok ? 'win' : 'lose'}">${ok ? 'auto' : 'koza'}</span></td>`;

  function showPage(p) {
    page = Math.min(pages - 1, Math.max(0, p));
    const a = page * PAGE, b = Math.min(r.games, a + PAGE);
    let [ws, ww] = cumulativeAt(r, rep, a);
    let html = '';
    for (let i = a; i < b; i++) {
      const g = gameDetail(r.seed, n, i);
      ws += g.stay.win ? 1 : 0;
      ww += g.sw.win ? 1 : 0;
      html += `<tr><td>${fmtInt(i + 1)}</td>${tilesOrText(g.stay, false)}${badge(g.stay.win)}` +
        `${tilesOrText(g.sw, true)}${badge(g.sw.win)}<td>${fmtPct(ws / (i + 1))}</td><td>${fmtPct(ww / (i + 1))}</td></tr>`;
    }
    tbody.innerHTML = html;
    info.textContent = `hry ${fmtInt(a + 1)}–${fmtInt(b)} z ${fmtInt(r.games)}`;
    box.querySelector('[data-go="first"]').disabled = box.querySelector('[data-go="prev"]').disabled = page === 0;
    box.querySelector('[data-go="next"]').disabled = box.querySelector('[data-go="last"]').disabled = page === pages - 1;
    drawChart(canvas, rep.series, n, r.games, [a, b]);
  }

  box.querySelector('.pager').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]')?.dataset.go;
    if (!go) return;
    showPage({ first: 0, prev: page - 1, next: page + 1, last: pages - 1 }[go]);
  });
  jump.addEventListener('change', () => {
    const v = parseInt(jump.value, 10);
    if (Number.isFinite(v)) showPage(Math.floor((Math.min(r.games, Math.max(1, v)) - 1) / PAGE));
  });
  canvas.addEventListener('click', (e) => {
    if (!rep) return;
    const rect = canvas.getBoundingClientRect();
    const frac = (e.clientX - rect.left - 44) / (rect.width - 44 - 14);
    showPage(Math.floor((Math.min(1, Math.max(0, frac)) * (r.games - 1)) / PAGE));
  });

  // Po vložení do stránky (kvůli rozměrům plátna) přepočítat průběh.
  requestAnimationFrame(() => {
    drawChart(canvas, [], n, r.games);
    replayRun(r, (f) => { box.querySelector('.detail-loading span').textContent = Math.round(f * 100) + ' %'; })
      .then((res) => {
        rep = res;
        box.querySelector('.detail-loading').hidden = true;
        if (!rep.ok) {
          box.querySelector('.detail-loading').hidden = false;
          box.querySelector('.detail-loading').textContent = 'Přehrání nesedí s uloženým výsledkem (běh z jiné verze?).';
        }
        gamesEl.hidden = false;
        showPage(0);
      });
  });
  box.redraw = () => { if (rep) drawChart(canvas, rep.series, n, r.games, [page * PAGE, Math.min(r.games, page * PAGE + PAGE)]); };
  return tr;
}

function exportCsv() {
  const head = ['beh', 'cas', 'dveri', 'her', 'zastaveno', 'trvani_s', 'vyhry_zustat', 'podil_zustat', 'vyhry_zmenit', 'podil_zmenit', 'teorie_zmenit', 'seminko'];
  const rows = runs.map((r) => [
    r.id, new Date(r.time).toISOString(), r.doors, r.games, r.aborted ? 1 : 0,
    r.elapsed != null ? (r.elapsed / 1000).toFixed(2) : '', r.winStay,
    (r.winStay / r.games).toFixed(6), r.winSwitch, (r.winSwitch / r.games).toFixed(6), ((r.doors - 1) / r.doors).toFixed(6),
    r.seed ? r.seed.map((x) => x.toString(16).padStart(8, '0')).join('') : '',
  ]);
  const csv = [head, ...rows].map((r) => r.join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'monty-hall-behy.csv' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Ovládání ---------- */
$('sim-n').addEventListener('change', () => { $('sim-custom-wrap').hidden = $('sim-n').value !== 'custom'; updateRateHint(); });
$('sim-dur').addEventListener('change', () => { $('sim-dur-custom-wrap').hidden = $('sim-dur').value !== 'custom'; updateRateHint(); });
for (const id of ['sim-custom', 'sim-dur-custom']) $(id).addEventListener('input', updateRateHint);

$('btn-csv').addEventListener('click', () => { if (runs.length) exportCsv(); });
$('btn-clear').addEventListener('click', () => {
  if (!runs.length || !confirm('Smazat celou historii běhů?')) return;
  runs = [];
  openRunId = null;
  replayCache.clear();
  store.set('mh-runs', runs);
  renderRuns(false);
});

function redrawCharts() {
  if (sim) return; // běžící simulace kreslí sama
  if (lastChart) drawChart($('chart'), lastChart.series, lastChart.n, lastChart.total);
  else drawChart($('chart'), [], parseInt($('sim-doors').value, 10) || 3, 1);
  document.querySelectorAll('.detail-box').forEach((b) => b.redraw?.());
}
window.addEventListener('resize', redrawCharts);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', redrawCharts);

/* ---------- Start ---------- */
renderIllustrations();
newGame();
renderGameStats();
renderRuns(false);
showBars(0, 0, 3, true);
updateRateHint();
redrawCharts();
