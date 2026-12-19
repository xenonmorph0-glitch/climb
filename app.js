// ---------- Dades ----------
// Graus del rocòdrom per colors, de fàcil a difícil; cada color té nivell fàcil i difícil
const COLORS = { Verd: '#3fa34d', Blau: '#2f6fd6', Lila: '#8e55c9', 'Marró': '#8a5a35', Vermell: '#d63a3a', Blanc: '#f2f2f2' };
const LEVELS = ['fàcil', 'difícil'];
const GRADES = Object.keys(COLORS).flatMap(c => LEVELS.map(l => `${c} ${l}`));
const TYPES = { escalada: 'Escalada', gym: 'Gym', casa: 'A casa' };
const dot = g => `<span class="dot" style="background:${COLORS[g.split(' ')[0]] || '#888'}"></span>`;
const RESULTS = { flash: 'Flash', semiflash: 'Semiflash', noflash: 'No flash' };
const STYLES = { bloc: 'Bloc', autos: 'Autos' };
const KEY = 'escalada-data-v1';
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;   // data local, no UTC

const blank = () => ({
  profile: { maxGrade: 'Lila fàcil', goal: 'mix', days: 3, start: today() },
  sessions: [], active: null
});
let S = load();
let tab = 'home';
let restEnd = 0, ticker = null;

function load() {
  try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY))); }
  catch { return blank(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
function today() { return ymd(new Date()); }
function gi(g) { return Math.max(0, GRADES.indexOf(g)); }
function gradeAt(i) { return GRADES[Math.min(GRADES.length - 1, Math.max(0, i))]; }
function daysAgo(d) { return (Date.now() - new Date(d + 'T00:00:00').getTime()) / 86400000; }
function fmt(sec) { sec = Math.max(0, Math.floor(sec)); return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const opts = (list, sel) => list.map(v => `<option ${v === sel ? 'selected' : ''}>${v}</option>`).join('');
const optsObj = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join('');

// L'ull: estrella de tinta de 8 puntes amb ull i iris. Agafa el color del text i el fons de --eye-bg.
const EYE_BODY = '<path d="M100 2Q107.3 82.4 139.6 60.4Q117.6 92.7 192 100Q117.6 107.3 139.6 139.6Q107.3 117.6 100 198Q92.7 117.6 60.4 139.6Q82.4 107.3 8 100Q82.4 92.7 60.4 60.4Q92.7 82.4 100 2Z"/><circle cx="100" cy="100" r="66" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 3" opacity=".55"/><path d="M128.3 31.6Q133.6 30.6 136.6 35.1M168.4 71.7Q172.9 74.7 171.8 80M168.4 128.3Q169.4 133.6 164.9 136.6M128.3 168.4Q125.3 172.9 120 171.8M71.7 168.4Q66.4 169.4 63.4 164.9M31.6 128.3Q27.1 125.3 28.2 120M31.6 71.7Q30.6 66.4 35.1 63.4M71.7 31.6Q74.7 27.1 80 28.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><g class="eyeball"><path d="M46 100Q100 56 154 100Q100 144 46 100Z" style="fill:var(--eye-bg,#ece4d3)" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="100" r="23" style="fill:var(--eye-bg,#ece4d3)" stroke="currentColor" stroke-width="3"/><circle cx="100" cy="100" r="15" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="100" cy="100" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="100" cy="100" r="5" fill="currentColor"/></g>';
const eyeSvg = (cls = '') => `<svg class="eye ${cls}" viewBox="0 0 200 200" aria-hidden="true" fill="currentColor">${EYE_BODY}</svg>`;

// Il·lustracions de tinta, una per pestanya, amb el mateix llenguatge que l'ull (traç negre, anell de punts, ratlles de pinzell, detall vermell)
const RING = '<circle cx="100" cy="100" r="78" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 3" opacity=".55"/>';
const INK = (d, w = 1.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
const ART = {
  // Sessió: muntanya de tinta amb el cim nevat i el sol vermell
  session: RING + '<circle cx="146" cy="52" r="15" style="fill:var(--accent)"/>'
    + '<path d="M8 172L78 52L108 108L130 78L194 172Z"/>'
    + '<path d="M78 52L61 82L72 76L79 88L90 74L97 86Z" style="fill:var(--eye-bg,#ece4d3)"/>',
  // Historial: pergamí penjat amb columnes d'escriptura i un segell vermell
  history: RING + '<circle cx="56" cy="29" r="5"/><circle cx="144" cy="29" r="5"/><rect x="56" y="25.5" width="88" height="7" rx="3.5"/>'
    + '<rect x="68" y="33" width="64" height="122"/><rect x="60" y="152" width="80" height="7" rx="3.5"/><circle cx="58" cy="155.5" r="5"/><circle cx="142" cy="155.5" r="5"/>'
    + '<rect x="76" y="42" width="48" height="104" style="fill:var(--eye-bg,#ece4d3)"/>'
    + '<path d="M88 52V92M88 100V124M100 52V76M100 84V112M112 52V70M112 78V100" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="9 5"/>'
    + '<rect x="106" y="114" width="12" height="12" style="fill:var(--accent)"/>',
  // Pla: torii de tinta amb la biga baixa vermella
  plan: RING + '<path d="M22 54Q100 36 178 54L172 68H28Z"/><rect x="36" y="68" width="128" height="7"/>'
    + '<rect x="56" y="75" width="14" height="97"/><rect x="130" y="75" width="14" height="97"/>'
    + '<rect x="46" y="166" width="34" height="8" rx="2"/><rect x="120" y="166" width="34" height="8" rx="2"/>'
    + '<rect x="42" y="92" width="116" height="10" style="fill:var(--accent)"/>',
  // Perfil: escalador de tinta que s'estira cap a una presa vermella
  profile: RING + '<g transform="translate(18 2) scale(.82)"><g fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M96 86L92 132"/><path d="M98 86L124 62L142 44"/><path d="M96 86L72 78L60 58"/><path d="M92 132L120 148L112 176"/><path d="M92 132L70 152L78 178"/></g>'
    + '<circle cx="88" cy="62" r="13"/><circle cx="148" cy="38" r="9" style="fill:var(--accent)"/>'
    + '<circle cx="56" cy="50" r="5"/><circle cx="108" cy="182" r="5"/><circle cx="82" cy="184" r="5"/></g>',};
const artSvg = k => `<svg class="eye art" viewBox="0 0 200 200" aria-hidden="true" fill="currentColor">${ART[k]}</svg>`;
const BANNER_SEAL = { session: '山', history: '印', plan: '日', profile: '手' };

// ---------- Mètriques ----------
// Càrrega de sessió = minuts × esforç percebut (sRPE)
const loadOf = s => (s.duration || 0) * (s.rpe || 0);

// ---------- Enfoc: esforç, músculs treballats i tipus d'activitat (la millora personal, més que les vies) ----------
// 7 grups musculars de l'escalada (clau, nom, kanji, color)
const MUSC = [['dits', 'Dits', '指', '#ef5a3c'], ['esquena', 'Esquena', '背', '#f2c14e'], ['bracos', 'Braços', '腕', '#e8913c'], ['core', 'Core', '芯', '#3fd1a4'],
  ['cames', 'Cames', '脚', '#5aa9ff'], ['espatlles', 'Espatlles', '肩', '#a46ad6'], ['antag', 'Antagonistes', '反', '#ff7eb6']];
const MUSC_CLIMB = { dits: 1, esquena: .8, bracos: .5, core: .5, espatlles: .4, cames: .3 };
const MUSC_CAT = { 'Dits i antebraços': { dits: 1 }, 'Esquena': { esquena: 1, bracos: .4 }, 'Braços': { bracos: 1 }, 'Core': { core: 1 },
  'Cames i malucs': { cames: 1 }, 'Espatlles i estabilitzadors': { espatlles: 1 }, 'Antagonistes': { antag: 1, espatlles: .3 } };
const MUSC_HOME = { 'Estiraments 10 min': { cames: .3, espatlles: .3, core: .2, dits: .2 }, 'Foam roller 10 min': { cames: .5, esquena: .5 }, "Estiraments d'avantbraços": { dits: 1 }, 'Mobilitat de canells': { dits: 1 }, 'Passejar 30 min': { cames: 1 }, 'Multipack': { core: 1, cames: 1, bracos: 1, antag: 1, espatlles: .6 }, 'Hangboard a casa': { dits: 1 }, 'Dominades a la barra de casa': { esquena: 1, bracos: .5 }, 'Flexions a casa': { antag: 1, bracos: .3 },
  'Fons a la cadira': { bracos: 1, antag: .4 }, 'Esquats a casa': { cames: 1 }, 'Circuit de core a casa': { core: 1 },
  'Mobilitat a casa': { espatlles: .5, cames: .3 }, 'Estiraments a casa': { espatlles: .3, dits: .2, cames: .2 } };
function muscOf(name) {
  if (MUSC_HOME[name]) return MUSC_HOME[name];
  if (PLAN_CATALOG['Escalada'].includes(name)) return MUSC_CLIMB;
  for (const [c, m] of Object.entries(MUSC_CAT)) if (Array.isArray(PLAN_CATALOG[c]) && PLAN_CATALOG[c].includes(name)) return m;
  return null;
}
// Reparteix una càrrega entre els músculs de cada part (cada part pesa igual)
function spread(parts, L) {
  const r = {};
  parts.forEach(p => { const t = Object.values(p).reduce((a, b) => a + b, 0) || 1; Object.entries(p).forEach(([k, v]) => { r[k] = (r[k] || 0) + L * v / t / parts.length; }); });
  return r;
}
const HOME_MIN = 10, HOME_RPE = 6, HOME_RPE_BY = { 'Hangboard a casa': 7, 'Dominades a la barra de casa': 7, 'Multipack': 6 };   // un entreno a casa compta com ~10 min a esforç 6
// Totes les activitats entre fa `to` i fa `from` dies: sessions i entrenos a casa, amb tipus, minuts, esforç, càrrega i músculs
// Dies sencers enrere (0 = avui), sense dependre de l'hora ni dels canvis d'hora
const ago = d => { const n = new Date(); return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d + 'T00:00:00')) / 864e5); };
function acts(from, to) {
  const inR = d => { const x = ago(d); return x >= from && x < to; }, out = [];
  S.sessions.filter(s => inR(s.date)).forEach(s => {
    const L = loadOf(s), parts = (s.exercises || []).map(e => muscOf(e.name)).filter(Boolean);
    if (s.type === 'escalada' || (s.climbs || []).length) parts.unshift(MUSC_CLIMB);
    out.push({ type: TYPES[s.type] ? s.type : 'escalada', date: s.date, min: s.duration || 0, rpe: s.rpe || 0, load: L, m: parts.length ? spread(parts, L) : {} });
  });
  (S.homeLog || []).filter(h => inR(h.date)).forEach(h => {
    const mn = h.min || HOME_MIN, rp = h.rpe || HOME_RPE_BY[h.name] || HOME_RPE, L = mn * rp, p = h.g ? MUSC_MP[h.g] : muscOf(h.name);
    out.push({ type: 'casa', date: h.date, min: mn, rpe: rp, load: L, m: p ? spread([p], L) : {} });
  });
  return out;
}
const muscSum = list => { const r = {}; list.forEach(a => Object.entries(a.m).forEach(([k, v]) => { r[k] = (r[k] || 0) + v; })); return r; };
const actSum = list => {
  const min = list.reduce((a, x) => a + x.min, 0), load = list.reduce((a, x) => a + x.load, 0);
  return { n: list.length, min, load, rpe: min ? load / min : 0 };
};
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}<small> h </small>${m % 60 ? pad2(Math.round(m % 60)) : ''}` : `${Math.round(m)}<small> min</small>`;
const trend = (a, b) => !b || Math.round(a) === Math.round(b) ? '' : `<em class="tr ${a > b ? 'up' : 'dn'}">${a > b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))} %</em>`;
const ACT_COL = { escalada: 'var(--accent-soft)', gym: '#f2c14e', casa: '#3fd1a4' };
// Barres de músculs: cada grup amb la seva part de la càrrega (els que no has tocat queden apagats)
function muscBars(ms) {
  const mx = Math.max(1, ...Object.values(ms)), tot = Object.values(ms).reduce((a, b) => a + b, 0) || 1;
  return `<div class="mbars">${MUSC.map(([k, n, kj, c]) => { const v = ms[k] || 0;
    return `<div class="mb ${v ? '' : 'off'}" style="--mc:${c}"><i lang="ja">${kj}</i><span>${n}</span><b><u style="width:${(v / mx * 100).toFixed(1)}%"></u></b><em>${v ? Math.round(v / tot * 100) + '%' : '—'}</em></div>`; }).join('')}</div>`;
}
const actChips = list => {
  const by = {}; list.forEach(a => { (by[a.type] = by[a.type] || { n: 0, min: 0 }); by[a.type].n++; by[a.type].min += a.min; });
  return Object.keys(TYPES).filter(t => by[t]).map(t => `<span class="achip" style="--ac:${ACT_COL[t]}"><i></i>${TYPES[t]}<b>${by[t].n}×</b><small>${Math.round(by[t].min)} min</small></span>`).join('');
};
// Inici: el que has treballat els últims 7 dies (esforç, temps, intensitat, activitats i músculs) comparat amb els 7 anteriors
function viewFocus() {
  const a = acts(0, 7), p = acts(7, 14), c = actSum(a), q = actSum(p);
  if (!a.length && !p.length) return `<div class="card focus"><h2>Aquesta setmana</h2><div class="empty">${eyeSvg()}Encara no hi ha entrenaments</div></div>`;
  return `<div class="card focus"><div class="cardhead"><h2>Últims 7 dies</h2><span class="gkan" lang="ja" aria-hidden="true">鍛</span></div>
    <div class="stats tot">
      <div class="stat"><b>${Math.round(c.load)}</b><span>esforç</span>${trend(c.load, q.load)}</div>
      <div class="stat"><b>${fmtMin(c.min)}</b><span>temps</span>${trend(c.min, q.min)}</div>
      <div class="stat"><b>${c.rpe ? c.rpe.toFixed(1) : '—'}<small>/10</small></b><span>intensitat</span>${trend(c.rpe, q.rpe)}</div></div>
    ${a.length ? `<div class="achips">${actChips(a)}</div>` : ''}
    ${muscBars(muscSum(a))}</div>`;
}
function metrics() {
  const sum = days => S.sessions.filter(s => daysAgo(s.date) < days).reduce((a, s) => a + loadOf(s), 0);
  const l7 = sum(7), l28 = sum(28);
  // La ràtio aguda:crònica només té sentit amb ~3 setmanes d'historial
  const enough = S.sessions.some(s => daysAgo(s.date) >= 21);
  const acwr = enough && l28 ? l7 / (l28 / 4) : 0;
  const recent = S.sessions.filter(s => daysAgo(s.date) < 7);
  const pain = Math.max(0, ...recent.map(s => Math.max(s.pain?.dits || 0, s.pain?.espatlles || 0, s.pain?.colzes || 0)));
  const sends = S.sessions.flatMap(s => s.climbs || []).filter(c => c.result !== 'projecte'); // les vies antigues "intent" no compten
  const best = sends.length ? gradeAt(Math.max(...sends.map(c => gi(c.grade)))) : '—';
  return { l7, l28, acwr, pain, best, count7: recent.length };
}

// ---------- Navegació ----------
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
const TAB_ORDER = ['home', 'session', 'timer', 'history', 'plan', 'profile'];
// Animació d'entrada: només en canviar de pestanya (render() també es crida en desar o editar dades)
function animateIn(dir) {
  const v = $('view'), t = document.querySelector('.ttl');
  [...v.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 9)));
  [v, t].forEach(el => { if (el) { el.style.setProperty('--dir', dir); el.classList.remove(el === v ? 'enter' : 'swap'); void el.offsetWidth; el.classList.add(el === v ? 'enter' : 'swap'); } });
  const nav = $('tabs'), bs = [...nav.querySelectorAll('button')], a = bs.findIndex(b => b.classList.contains('on'));
  bs.forEach((b, i) => b.style.setProperty('--d', Math.abs(i - a)));
  nav.classList.remove('wave'); void nav.offsetWidth; nav.classList.add('wave');
  window.scrollTo(0, 0);
  // L'animació d'entrada s'acaba: si la classe es quedés, cada nou element (en tocar un botó) tornaria a animar-se
  clearTimeout(animateIn.t); animateIn.t = setTimeout(() => { v.classList.remove('enter'); [...v.children].forEach(c => c.style.removeProperty('--i')); }, 1200);
}
// Sortida: clona la vista actual, la deixa fixa on era i l'esvaeix mentre la nova ja és renderitzada
function leaveGhost(dir) {
  document.querySelectorAll('.ghost').forEach(g => g.remove());
  const v = $('view'), r = v.getBoundingClientRect();
  if (!v.children.length) return;
  const g = v.cloneNode(true);
  g.removeAttribute('id'); g.className = 'ghost'; g.setAttribute('aria-hidden', 'true');
  g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  Object.assign(g.style, { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px', margin: '0' });
  g.style.setProperty('--dir', dir);
  document.body.appendChild(g);
  setTimeout(() => g.remove(), 320);
}
function go(t) {
  const dir = TAB_ORDER.indexOf(t) >= TAB_ORDER.indexOf(tab) ? 1 : -1, same = t === tab;
  if (!same && !matchMedia('(prefers-reduced-motion: reduce)').matches) leaveGhost(dir);
  tab = t; planOff = {}; pd = null; profEdit = false; if (t !== 'history') calOpen = null;
  if (t !== 'timer' && !itvRun) hgView = false;
  if (t !== 'timer' && mp) mpStop();
  if (t !== 'session') startAsk = false;
  // El temporitzador no té botó propi (s'hi arriba des de la sessió): la barra manté "Sessió" il·luminada
  const navT = t === 'timer' ? 'session' : t;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === navT));
  { const bs = [...document.querySelectorAll('#tabs button')]; $('tabs').style.setProperty('--x', ((bs.findIndex(b => b.dataset.tab === navT) + .5) / bs.length * 100) + '%'); }
  $('title').textContent = { home: 'Inici', session: 'Sessió', timer: 'Temporitzador', history: 'Historial', plan: 'Pla d\'entrenament', profile: 'Perfil' }[t];
  $('jp').textContent = { home: '今日', session: '登る', timer: '時', history: '記録', plan: '計画', profile: '身体' }[t];
  render();
  if (!same) animateIn(dir);
}
// Banner de paper a la part de dalt de cada pestanya (mateix estil que l'inici): kanji vertical, ull, segell
function banner() {
  let k, label, big, sub = '', subHtml = '';
  if (tab === 'session') {
    const a = S.active;
    k = '登る'; label = a ? (TYPES[a.type] || 'Escalada') : 'Avui';
    if (!a) big = picking ? 'Escalfament' : 'Sessió';
    else if (a.type !== 'escalada') { const n = (a.exercises || []).length; big = `${n} ${n === 1 ? 'exercici' : 'exercicis'}`; }
    else { const n = a.climbs.length; big = `${n} ${n === 1 ? 'via' : 'vies'}`; }
  } else if (tab === 'history') {
    const n = S.sessions.length; k = '記録'; label = 'Total'; big = `${n} ${n === 1 ? 'sessió' : 'sessions'}`; sub = metrics().best === '—' ? '' : metrics().best;
    if (calOpen) { const d = new Date(calOpen + 'T00:00:00'); label = 'Dia'; big = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toLowerCase()}`; sub = `${d.getFullYear()}`; }
  } else if (tab === 'plan') {
    const st = streakStats(), n = DAY_NAMES.reduce((a, _, i) => a + planDay(i).length, 0);
    k = '計画'; label = 'Setmana'; big = `${st.planned}/7 dies`; sub = n ? `${n} exercicis` : '';
  } else if (tab === 'profile') {
    const pr = S.profile, n = pr.since ? new Date().getFullYear() - +pr.since : 0;
    k = '身体'; label = gName() ? `${orbHtml(gs().eq, 20, 'live')}<span class="oname">${esc(gName())}</span>` : pr.maxGrade; big = pr.name || 'El teu nom';
    // Més dibuix que text: icona de l'objectiu, barretes dels dies i el color del nivell
    subHtml = `<div class="pbadges" aria-label="${esc({ bloc: 'Bloc', via: 'Via', mix: 'Mixt' }[pr.goal] || '')}, ${pr.days} dies per setmana">
      <div class="pb"><i class="pf-dot" style="--c:${COLORS[(pr.maxGrade || '').split(' ')[0]] || '#888'}"></i><small lang="ja">級</small></div>
      <div class="pb">${ic(pr.goal)}<small lang="ja">的</small></div>
      <div class="pb"><span class="pf-days">${[...Array(7)].map((_, i) => `<i class="${i < pr.days ? 'on' : ''}"></i>`).join('')}</span><small lang="ja">週</small></div>
      ${n > 0 ? `<div class="pb"><b>${n}</b><small lang="ja">年</small></div>` : ''}</div>`;
  } else return '';
  return `<div class="hero banner b-${tab}"><span class="vert" lang="ja">${k}</span>${tab === 'profile' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="handimg" src="ma.png" alt=""></div>`
      : tab === 'session' && !S.active && picking ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="fist" src="art/puny.png" alt=""></div>`
      : tab === 'session' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="sun" src="sol.png" alt=""><img class="mtn" src="muntanya.png" alt=""></div>`
      : tab === 'history' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="cloud" src="nuvol.png" alt=""><img class="column" src="columna.png" alt=""></div>`
      : tab === 'plan' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="torii" src="torii.png" alt=""></div>`
      : artSvg(tab)}
    <div class="date">${label}</div><div class="big">${esc(big)}</div>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${subHtml}<span class="hanko" lang="ja">${BANNER_SEAL[tab]}</span></div>`;
}
// Il·lustracions de tinta com a fons suau d'algunes targetes (segons el títol)
const CARD_ART = { 'Estat': 'mussol', 'El meu perfil': 'eclipsi','Escalada d\'avui': 'mans-pinca', 'Força de dits': 'mans-pinca', 'Afegir via': 'mans-roca', 'Progressió': 'catedral', 'Recordatoris': 'lluna', 'Lesions': 'espina', 'Son i recuperació': 'mussol' };
function cardArt(root = document.getElementById('view')) {
  root.querySelectorAll('.card h2').forEach(h => {
    const k = CARD_ART[h.textContent.trim()], c = h.closest('.card');
    if (k && c) { c.classList.add('bgart'); c.classList.toggle('wide', k === 'forat'); c.style.setProperty('--bgart', `url(art/${k}.png)`); }
  });
}
// Actualitza el DOM només on ha canviat (així en tocar un botó no es reinicia la pantalla ni les animacions, i es conserva el scroll)
function syncAttrs(a, b) {
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name) && !(a.nodeName === 'DETAILS' && at.name === 'open')) a.removeAttribute(at.name);   // un desplegable obert pel dit es manté obert
  for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
}
function morph(a, b) {
  const bn = b.childNodes;
  for (let i = 0; i < bn.length; i++) {
    const x = a.childNodes[i], y = bn[i];
    if (!x) { a.appendChild(y.cloneNode(true)); continue; }
    if (x.nodeName !== y.nodeName) { a.replaceChild(y.cloneNode(true), x); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    if (x.isEqualNode(y)) continue;
    syncAttrs(x, y); morph(x, y);
  }
  while (a.childNodes.length > bn.length) a.removeChild(a.lastChild);
}
// Els camps tornen al valor pintat (igual que abans, quan es refeia tot)
function resetControls(root) {
  root.querySelectorAll('input,textarea,select').forEach(el => {
    if (el.tagName === 'SELECT') { if (!el.multiple && el.options.length) { const d = [...el.options].find(o => o.defaultSelected) || el.options[0]; if (el.value !== d.value) d.selected = true; } }
    else if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked !== el.defaultChecked) el.checked = el.defaultChecked; }
    else if (el.type !== 'file' && el.value !== el.defaultValue) el.value = el.defaultValue;
  });
}
let lastTab = null;
function render() {
  clearInterval(ticker);
  const v = $('view'), html = banner() + { home: viewHome, session: viewSession, timer: viewItv, history: viewHistory, plan: viewPlan, profile: viewProfile }[tab]();
  if (lastTab === tab && v.children.length) {
    const tpl = document.createElement('div'); tpl.innerHTML = html; cardArt(tpl);
    morph(v, tpl); resetControls(v);
  } else { v.innerHTML = html; cardArt(v); }
  lastTab = tab;
  const gt = document.querySelector('.gtabs'); if (gt) gt.scrollLeft = planTabX;
  profileFx();
  if (tab === 'timer') itvSync(itvRun ? (itvRun.end - Date.now()) / 1000 : 0);
  // El rellotge i el descans es posen al valor real al moment (si no, quedarien a 00:00 fins al següent tic de 250 ms)
  if (tab === 'session' && S.active) { tick(); ticker = setInterval(tick, 250); }
  wakeSync();
}

// ---------- Inici ----------
function viewHome() {
  const m = metrics();
  const [state, cls] = m.acwr === 0 ? ['Sense dades', ''] : m.acwr > 1.5 ? ['Sobrecàrrega', 'bad'] : m.acwr > 1.3 ? ['Alerta', 'warn'] : m.acwr < 0.8 ? ['Poca càrrega', 'warn'] : ['Òptim', 'ok'];
  // Càrrega de les últimes 8 setmanes
  const weeks = [...Array(8)].map((_, i) => S.sessions.filter(s => { const d = daysAgo(s.date); return d >= (7 - i) * 7 && d < (8 - i) * 7; }).reduce((a, s) => a + loadOf(s), 0));
  const max = Math.max(1, ...weeks);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const items = planDay(todayIdx);
  const dt = new Date().toLocaleDateString('ca-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  // Anells d'estat: setmana (dies entrenats / dies del pla), càrrega (ràtio aguda:crònica) i recuperació (son i sensació, 7 dies)
  const st = streakStats(), target = st.planned || S.profile.days || 3;
  const rv = recs().filter(r => daysAgo(r.date) < 7).flatMap(r => [r.sleep, r.feel]).filter(Boolean), rAvg = rv.length ? rv.reduce((a, b) => a + b, 0) / rv.length : null;
  const KJ = { Setmana: '週', 'Càrrega': '荷', 'Recuperació': '休' };
  const ring = (f, txt, label, color, kj = KJ[label]) => `<div class="ring"><svg viewBox="0 0 100 100" role="img" aria-label="${label}: ${txt}"><circle class="bg" cx="50" cy="50" r="40"/>${f > 0 ? `<circle class="fg" cx="50" cy="50" r="40" stroke="${color}" stroke-dasharray="${(251.3 * Math.min(1, f)).toFixed(1)} 251.3"/>` : ''}<text x="50" y="58">${txt}</text></svg><small><i lang="ja">${kj}</i>${label}</small></div>`;
  const dset = new Set(S.sessions.map(s => s.date));
  const d7 = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return dset.has(ymd(d)); });
  const bi = GRADES.indexOf(m.best);
  const loadColor ={ ok: 'var(--ok)', warn: 'var(--warn)', bad: 'var(--bad)' }[cls] || 'var(--muted)';
  return `
  <div class="hero">
    <span class="vert" lang="ja">登る</span>${eyeSvg()}
    <div class="date">${S.profile.name ? `${esc(S.profile.name)} · ` : ''}${dt}</div>
    <div class="big">${S.active ? 'Sessió en curs' : items.length ? 'Avui toca' : 'Dia de descans'}</div>
    <p class="sub">${items.length ? `${items.length} ${items.length === 1 ? 'exercici' : 'exercicis'}` : ''}</p>
    <span class="hanko" lang="ja">目</span>
    ${S.active ? `<button class="start" onclick="go('session')">Continuar sessió ${arrow}</button>` : `<button class="start" onclick="startSession()">Començar sessió ${arrow}</button>`}
  </div>
  <div class="card day hday ${items.length ? '' : 'rest'}"><img class="lily" src="lliri.png" alt="" aria-hidden="true">
    <h2><span class="wd" lang="ja" style="margin-top:-2px">${'月火水木金土日'[todayIdx]}</span>${DAY_NAMES[todayIdx]}</h2>
    ${items.length ? (() => {
      const li = arr => `<ul>${arr.map(i => `<li>${injRisk(i) ? warnI() : ''}${esc(i)}</li>`).join('')}</ul>`;
      const main = items.filter(i => !isHomeEx(i)), home = items.filter(isHomeEx);
      return (main.length ? (home.length ? '<p class="sect">Entreno diari</p>' : '') + li(main) : '') + (home.length ? `<p class="sect home${main.length ? '' : ' solo'}">${ic('home')}Entreno a casa</p>${li(home)}` : '');
    })() : `<button class="small" onclick="go('plan')">+ Afegir al pla</button>`}
  </div>
  ${viewFocus()}
  ${injList().map(j => `<div class="card day"><h2>Rehab · ${injName(j)}</h2>
    ${phaseBar(j.phase)}
    <p class="muted" style="margin:8px 0">Fase ${j.phase}/${REHAB.length} · ${injChecks(j).length}/${REHAB[j.phase - 1].ex.length} fets</p>
    <button class="small" onclick="go('plan')">Obrir</button></div>`).join('')}
  <div class="card">
    <h2>Estat</h2>
    <div class="rings">${ring(st.thisWeek / target, `${st.thisWeek}/${target}`, 'Setmana', 'var(--accent-soft)')}${ring(m.acwr / 2, m.acwr ? m.acwr.toFixed(1) : '—', 'Càrrega', loadColor)}${rAvg ? ring(rAvg / 5, rAvg.toFixed(1), 'Recuperació', 'var(--ok)') : (() => {
      // Sense dades de recuperació: intensitat mitjana (esforç per minut) dels últims 7 dies
      const s7 = actSum(acts(0, 7));
      return ring(s7.rpe / 10, s7.rpe ? s7.rpe.toFixed(1) : '—', 'Intensitat', 'var(--ok)', '力');
    })()}</div>
    <div class="stats" style="grid-template-columns:repeat(2,1fr)">
      <div class="stat"><div class="g7" aria-hidden="true">${d7.map(on => `<i class="${on ? 'on' : ''}"></i>`).join('')}</div><b>${m.count7}</b><span>7 dies</span></div>
      <div class="stat"><svg class="flame${st.streak ? '' : ' off'}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="flg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d03a23"/><stop offset=".6" stop-color="#ee6a2c"/><stop offset="1" stop-color="#f2b84b"/></linearGradient></defs><path d="M12 1.5c.6 4.2 6.2 6.6 6.2 12.7a6.2 6.2 0 0 1-12.4 0c0-3 1.8-4.6 2.4-7.4 1.9 1.1 3 2.3 3.2 4.3 1.2-2.6 1.1-6.2.6-9.6z" fill="url(#flg)"/><path d="M12 22.2a3.3 3.3 0 0 1-3.3-3.3c0-2.1 1.9-3.2 3.3-5.3 1.4 2.1 3.3 3.2 3.3 5.3a3.3 3.3 0 0 1-3.3 3.3z" fill="#f7dc8a"/></svg><b>${st.streak}</b><span>ratxa</span></div>
    </div>
    <p class="muted"><span class="tag ${cls}">${state}</span>${m.pain >= 5 ? ` <span class="tag bad">Dolor ${m.pain}/10</span>` : ''}</p>
    ${(() => {
      const any = weeks.some(w => w > 0), ghost = [34, 48, 40, 58, 46, 64, 52, 72];
      return `<div class="wkp${any ? '' : ' empty'}">
      <div class="wkh"><span>Càrrega setmanal</span><span>8 setmanes</span></div>
      <div class="wk">${weeks.map((w, i) => `<i class="${i === 7 ? 'now' : ''}${w > 0 ? ' has' : ''}" style="--k:${i};height:${any ? Math.max((w / max) * 100, 12) : ghost[i]}%"></i>`).join('')}${any ? '' : '<em>Encara no hi ha sessions</em>'}</div>
      <div class="wkl"><span>fa 8 setmanes</span><span>ara</span></div></div>`;
    })()}
  </div>
  ${viewGacha()}`;
}

// ---------- Sessió en directe ----------
// Miniesquemes dels exercicis d'escalfament (SVG de traç simple)
const P = (d, extra = '') => `<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra}</svg>`;
const ICONS = {
  jack: P('<circle cx="24" cy="8" r="4"/><path d="M24 13V30M24 17L12 6M24 17L36 6M24 30L14 44M24 30L34 44"/>'),
  arms: P('<circle cx="24" cy="9" r="4"/><path d="M24 14V32M24 32L17 44M24 32L31 44M24 19H10M24 19H38"/>', '<circle cx="8" cy="19" r="4" stroke-dasharray="3 3"/><circle cx="40" cy="19" r="4" stroke-dasharray="3 3"/>'),
  hang: P('<path d="M4 5H44M18 5L24 22M30 5L24 22"/><circle cx="24" cy="15" r="0"/><path d="M24 22V38M24 38L19 46M24 38L29 46"/>'),
  scap: P('<path d="M4 5H44M18 5L24 22M30 5L24 22M24 22V38M24 38L19 46M24 38L29 46"/>', '<path d="M40 30V18M36 22L40 18L44 22"/>'),
  band: P('<circle cx="18" cy="8" r="4"/><path d="M18 13V32M18 32L13 44M18 32L23 44M18 19V29H30"/>', '<path d="M30 29L40 22" stroke-dasharray="3 3"/><path d="M44 22H38M44 22V28" />'),
  wrist: P('<path d="M4 30H26L36 20"/>', '<path d="M42 38L32 30" /><path d="M42 38V32M42 38H36"/>'),
  hand: P('<circle cx="24" cy="34" r="7"/><path d="M13 18L19 29M20 10L22 28M28 10L26 28M35 14L29 29M42 24L31 33"/>'),
  wall: P('<rect x="12" y="4" width="24" height="40" rx="2"/><circle cx="20" cy="14" r="2"/><circle cx="29" cy="22" r="2"/><circle cx="19" cy="31" r="2"/><circle cx="28" cy="38" r="2"/>', '<path d="M42 38V10M38 14L42 10L46 14"/>'),
  table: P('<path d="M4 38H44"/><path d="M14 38V26M22 38V20M30 38V22M38 38V28"/>', '<path d="M24 8V14M20 11L24 15L28 11"/>'),
  circ: P('<path d="M4 34H24L30 28"/>', '<circle cx="36" cy="18" r="9" stroke-dasharray="4 4"/><path d="M42 12L44 18L38 18"/>'),
  ext: P('<path d="M4 28H26"/><path d="M26 28L38 18"/>', '<path d="M40 40L30 34" stroke-dasharray="3 3"/><path d="M44 24V32M44 32H36"/>'),
};
// Escalfament únic: dits, espatlles i colze/canell (inclou prevenció de les lesions més comunes).
const WARMUP = [
  { i: 'hand', img: 'dits.png', name: 'Mobilitat de dits', sets: 2, reps: 10, t: '<strong class="wt">Mobilitat de dits</strong><small>2×10</small>' },
  { i: 'band', img: 'banda.png', name: 'Banda al pit', sets: 2, reps: 15, t: '<strong class="wt">Banda al pit</strong><small>2×15</small>' },
  { i: 'hang', img: 'penjada.png', name: 'Dominada', sets: 3, reps: 5, t: '<strong class="wt">Dominada</strong><small>3×5</small>' },
  { i: 'scap', img: 'regleta.png', name: 'Penjada a regleta', sets: 3, secs: 10, t: '<strong class="wt">Penjada a regleta</strong><small>3×10 s</small>' },
  { i: 'wrist', img: 'avantbracos.png', name: 'Estirament d\'avantbraços', sets: 2, secs: 30, t: '<strong class="wt">Estirament d\'avantbraços</strong><small>2×30 s</small>' },
];
const warmSteps = steps => `<ul class="wsteps">${steps.map(s => `<li${s.img ? ' onclick="this.classList.toggle(\'zoom\')"' : ''}><span class="wico${s.img ? ' pic' : ''}">${s.img ? `<img src="escalfament/${s.img}" alt="" loading="lazy">` : ICONS[s.i]}</span><span>${s.t}</span></li>`).join('')}</ul>`;
let picking = false;
// Iniciar sessió: primer es mostra l'escalfament
// Començar és un sol toc: la sessió arrenca de seguida; l'escalfament guiat és opcional des de dins
// Si avui el pla té entreno a casa, primer pregunta què vols fer: sessió d'escalada o entreno a casa
let startAsk = false;
function startSession() {
  if (S.active) return go('session');
  if (planDay((new Date().getDay() + 6) % 7).some(isHomeEx)) { startAsk = true; go('session'); scrollTo(0, 0); return; }
  beginSession();
}
function chooseStart(k) {
  startAsk = false;
  if (k === 'climb') return beginSession();
  // A casa: si només en queda un per fer i té timer (l'hangboard), comença directament; si no, es mostra la llista de casa
  const left = homeItems().filter(n => homeOn(n).length < homeMax(n));
  if (left.length === 1 && EX_PRESETS[left[0]]) return startHomeTimer(left[0]);
  render();
  const h = document.getElementById('homecard'); if (h) { h.scrollIntoView({ behavior: 'smooth', block: 'start' }); h.classList.remove('flash'); void h.offsetWidth; h.classList.add('flash'); }
}
function viewStartAsk() {
  return `<div class="card startask"><h2>Què fas avui?</h2>
    <div class="tiles two big"><button onclick="chooseStart('climb')">${ic('via')}<span>Escalada</span></button><button onclick="chooseStart('home')">${ic('home')}<span>A casa</span></button></div>
    <button class="small" style="width:100%;margin-top:10px" onclick="startAsk=false;render()">Cancel·lar</button></div>`;
}
function openWarmup() { picking = true; wzStart(); render(); scrollTo(0, 0); }
function warmupBack() { wzStop(); picking = false; render(); }
// Escalfament guiat: cada exercici comença sol (3 s de preparació), va fent les sèries i passa al següent.
// Els exercicis amb temps (s) compten enrere i avancen sols; els de repeticions esperen el "Sèrie feta".
const WZ_READY = 3, WZ_C = 2 * Math.PI * 88, WZ_RESTS_KEY = 'escalada-wzrests';
let wz = null, wzTimer = null, wzRests = {};
try { wzRests = JSON.parse(localStorage.getItem(WZ_RESTS_KEY)) || {}; } catch {}
// Cada exercici té el seu propi descans entre sèries (per defecte 10 s)
const wzRestOf = s => Math.max(5, Math.min(120, wzRests[s.name] || 10));
// So suau: sinus amb entrada i sortida progressives (sense clics) i volum baix; sense vibració
function wzTone(freq, ms, delay = 0, vol = .09) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime + delay, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + ms / 1000);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + ms / 1000 + .05);
  } catch {}
}
const wzChime = notes => notes.forEach((f, k) => wzTone(f, 420, k * .13));
function wzPhase(p, sec) { wz.phase = p; wz.dur = sec; wz.end = sec ? Date.now() + sec * 1000 : 0; wz.last = null; }
function wzLoop() { clearInterval(wzTimer); wzTimer = setInterval(wzTick, 100); }
// Primer una pantalla d'inici (llista d'exercicis) on s'accepta començar; després tot va sol
function wzStart() { clearInterval(wzTimer); wzAsk = false; wz ={ i: 0, set: 1, enter: true, phase: 'intro', end: 0 }; }
function wzBegin() { wz.enter = true; wzPhase('ready', WZ_READY); wzLoop(); wzDraw(); wakeSync(); }
function wzStop() { clearInterval(wzTimer); wz = null; wakeSync(); }
function wzAdvance() {
  wz.i++; wz.set = 1; wz.enter = true;
  if (wz.i >= WARMUP.length) { wz.phase = 'done'; wz.end = 0; clearInterval(wzTimer); wzChime([523, 659, 784, 1047]); if (S.active) { S.active.warmup = WARMUP.slice(); save(); } }
  else wzPhase('ready', WZ_READY);
}
function wzSetDone() {
  if (wz.set < WARMUP[wz.i].sets) { wz.set++; wzPhase('rest', wzRestOf(WARMUP[wz.i])); wzChime([659, 523]); } else wzAdvance();
  wzDraw();
}
function wzDone() { wzSetDone(); }
function wzSkip() { wzAdvance(); wzDraw(); }
// Enrere: torna a la sèrie anterior; si és la primera sèrie, a l'exercici anterior (des del final, a l'últim)
function wzGo(i, set) { wz.i = i; wz.set = set; wz.enter = true; wzPhase('ready', WZ_READY); wzLoop(); wzDraw(); }
// Una fletxa = sèrie, dues fletxes = exercici
function wzPrevSet() {
  const n = WARMUP.length;
  if (wz.phase === 'done') return wzGo(n - 1, WARMUP[n - 1].sets);
  if (wz.set > 1) return wzGo(wz.i, wz.set - 1);
  if (wz.i > 0) return wzGo(wz.i - 1, WARMUP[wz.i - 1].sets);
  wzGo(0, 1);
}
function wzPrevEx() { wzGo(wz.phase === 'done' ? WARMUP.length - 1 : Math.max(0, wz.i - 1), 1); }
function wzNextSet() {
  if (wz.phase === 'rest') return wzNext();
  if (wz.set < WARMUP[wz.i].sets) return wzGo(wz.i, wz.set + 1);
  wzSkip();
}
// Durada del descans (es recorda); si ja estàs descansant, s'aplica al moment
function wzRestAdj(d) {
  const s = WARMUP[wz.i], r = Math.max(5, Math.min(120, wzRestOf(s) + d));
  wzRests[s.name] = r;
  try { localStorage.setItem(WZ_RESTS_KEY, JSON.stringify(wzRests)); } catch {}
  if (wz.phase === 'rest') { wz.end += (r - wz.dur) * 1000; wz.dur = r; wz.last = null; }
  wzDraw();
}
function wzNext() {
  if (wz.phase === 'work') return wzSetDone();
  if (wz.phase === 'ready') wzChime([587, 784]);
  wzPhase('work', WARMUP[wz.i].secs || 0); wzDraw();
}
function wzTick() {
  if (!wz || !wz.end) return;
  if (!$('wz')) { wz.end += 100; return; }
  const left = (wz.end - Date.now()) / 1000;
  if (left <= 0) return wzNext();
  const r = $('wzr'); if (r) r.style.strokeDashoffset = WZ_C * (1 - left / wz.dur);
  const n = Math.ceil(left);
  if (n !== wz.last) {
    wz.last = n;
    const b = $('wzn');
    if (b) { b.textContent = n; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    if (n <= 3 && wz.phase !== 'rest') wzTone(n === 1 ? 660 : 440, n === 1 ? 300 : 170);
  }
}
function wzDraw() {
  const el = $('wz'); if (!el) return;
  const enter = wz.enter; el.innerHTML = wzHtml();
  if (enter) wzCenter();
}
// Centra tota la targeta de l'exercici a la part visible (sense la barra de baix); si no hi cap, la posa a dalt
function wzCenter() {
  const el = $('wz'); if (!el) return;
  const avail = innerHeight - ($('tabs') ? $('tabs').offsetHeight : 60), r = el.getBoundingClientRect();
  scrollTo({ top: scrollY + r.top - Math.max(8, (avail - r.height) / 2), behavior: 'smooth' });
}
function wzHtml() {
  const w = wz, enter = w.enter; w.enter = false;
  if (w.phase === 'intro') return `<button class="primary" style="width:100%;margin-bottom:14px" onclick="wzBegin()">${ic('play')}Començar</button>${warmSteps(WARMUP)}`;
  const bar = `<div class="wz-bar">${WARMUP.map((_, k) => `<i class="${w.phase === 'done' || k < w.i ? 'done' : k === w.i ? 'cur' : ''}"></i>`).join('')}</div>`;
  if (w.phase === 'done') return `${bar}<div class="wz-done"><div class="wz-enso"><svg viewBox="0 0 200 200" aria-hidden="true"><path class="e1" d="M146 36A74 74 0 1 0 172 106"/><path class="e2" d="M150 32A78 78 0 1 0 176 112"/></svg>
      <img class="inkw zen" src="art/meditacio.png" alt=""><span class="wz-seal" lang="ja" aria-hidden="true">整</span><span class="wz-vert" lang="ja" aria-hidden="true">準備完了</span></div>
    <h3>Escalfament fet</h3></div>
    <button class="primary" style="width:100%" onclick="warmupBack()">${S.active ? 'Tornar a la sessió' : 'Començar sessió'}</button>`;
  const s = WARMUP[w.i], timed = w.end > 0, left = timed ? Math.max(0, (w.end - Date.now()) / 1000) : 0;
  const tag = { ready: 'Prepara\'t', work: 'Ara', rest: 'Descans' }[w.phase];
  const big = timed ? Math.ceil(left) : s.reps, unit = timed ? 's' : '×';
  const off = timed ? WZ_C * (1 - left / w.dur) : 0;
  const pips = Array.from({ length: s.sets }, (_, k) => `<i class="${k < w.set - 1 ? 'done' : k === w.set - 1 && w.phase !== 'rest' ? 'cur' : ''}"></i>`).join('');
  const btn = w.phase === 'ready' ? `<button class="primary" style="width:100%" onclick="wzNext()">Començar ara</button>`
    : w.phase === 'rest' ? `<button class="primary" style="width:100%" onclick="wzNext()">Saltar descans</button>`
    : !timed ? `<button class="primary" style="width:100%" onclick="wzDone()">Sèrie feta${ic('check')}</button>` : '';
  return `${bar}
    <div class="wz-stage${enter ? ' in' : ''}"><div class="wz-disc"></div>
      <svg class="wz-ring ${w.phase}${timed ? '' : ' full'}" viewBox="0 0 200 200" aria-hidden="true"><circle class="t" cx="100" cy="100" r="88"/><circle class="p" id="wzr" cx="100" cy="100" r="88" style="stroke-dasharray:${WZ_C};stroke-dashoffset:${off}"/></svg>
      <span class="wz-fig"><img class="wz-img" src="escalfament/${s.img}" alt=""></span></div>
    <div class="wz-info${enter ? ' in' : ''}"><span class="wz-tag ${w.phase}">${tag}</span>
      <h3 class="wz-name">${esc(s.name)}</h3>
      <div class="wz-big"><b id="wzn">${big}</b><small>${unit}</small></div>
      <div class="wz-sets" aria-label="Sèrie ${Math.min(w.set, s.sets)} de ${s.sets}">${pips}</div></div>
    <div class="wz-rest"><span>Descans</span><button aria-label="Menys descans" onclick="wzRestAdj(-5)">−</button><b>${wzRestOf(s)} s</b><button aria-label="Més descans" onclick="wzRestAdj(5)">+</button></div>
    ${btn}<div class="wz-nav"><div><button aria-label="Exercici anterior" onclick="wzPrevEx()"><svg viewBox="0 0 24 24"><path d="M12 5L5 12L12 19M19 5L12 12L19 19"/></svg></button><button aria-label="Sèrie anterior" onclick="wzPrevSet()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button></div>
      <div><button aria-label="Exercici següent" onclick="wzSkip()"><svg viewBox="0 0 24 24"><path d="M5 5L12 12L5 19M12 5L19 12L12 19"/></svg></button></div></div>`;
}
function beginSession() {
  if (S.active) { wzStop(); picking = false; return go('session'); }
  wzStop();
  const color = gradeAt(gi(S.profile.maxGrade) - 1).split(' ')[0], level = 'fàcil';
  S.active = { id: Date.now(), date: today(), start: Date.now(), type: 'escalada', climbs: [], exercises: [], warmup: null, pick: { color, level, style: 'bloc', result: 'flash' } };
  picking = false; save(); go('session');
}
// Temporitzador d'intervals: temps de treball, descans, repeticions, sèries i descans entre sèries.
// En iniciar hi ha sempre 3 s de preparació. Sons: pit curt als 3-2-1 s, un so diferent just quan acaba cada fase,
// un avís de dues notes quan queden 10 s de descans, i una melodia en acabar-ho tot. Sense vibració.
// Els ajustos es poden guardar amb un nom.
const ITV_KEY = 'escalada-itv';
let itv = { work: 10, rest: 20, reps: 3, sets: 1, setRest: 60 }, itvRun = null, itvDone = false, itvTimer = null, audioCtx = null;
try { Object.assign(itv, JSON.parse(localStorage.getItem(ITV_KEY))); } catch {}
function audioOn() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {}
  return audioCtx;
}
// To amb entrada i sortida suaus (sense "clic"); `at` = segons de retard dins el rellotge d'àudio
function beep(freq, ms, at = 0, vol = 0.25) {
  const c = audioOn(); if (!c) return;
  try {
    const t = c.currentTime + at, d = ms / 1000, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol, t + Math.max(0.01, d - 0.04)); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
  } catch {}
}
const sndCount = () => beep(880, 110);                                  // 3, 2, 1
const sndEnd = () => { beep(1568, 160); beep(2093, 320, 0.15); };        // s'acaba la fase
const sndWarn = () => { beep(660, 170); beep(990, 170, 0.22); };         // queden 10 s de descans
const sndDone = () => [1047, 1319, 1568, 2093].forEach((f, k) => beep(f, k === 3 ? 500 : 160, k * 0.15));
const ITV_MIN = { work: 1, rest: 0, reps: 1, sets: 1, setRest: 0 };
const PRE_KEY = 'escalada-itv-presets';
let itvPresets = [];
try { itvPresets = JSON.parse(localStorage.getItem(PRE_KEY)) || []; } catch {}
if (!Array.isArray(itvPresets)) itvPresets = [];
function saveItv() {
  try { localStorage.setItem(ITV_KEY, JSON.stringify(itv)); localStorage.setItem(PRE_KEY, JSON.stringify(itvPresets)); } catch {}
}
// Durada total de l'entrenament d'intervals (sense els 3 s de preparació)
function itvTotal() {
  const t = itv.sets * (itv.reps * itv.work + (itv.reps - 1) * itv.rest) + (itv.sets - 1) * itv.setRest;
  return `Total ${fmt(t)} · ${itv.sets * itv.reps} ${itv.sets * itv.reps === 1 ? 'repetició' : 'repeticions'}`;
}
// Resum curt d'un preset per mostrar sota el nom de l'exercici (ex. "4×10 s / 10 s · 3 sèries")
const itvPresetLabel = p => p.reps === 1 ? `${p.sets} sèries × ${p.work} s${p.setRest ? ` · ${p.setRest % 60 ? p.setRest + ' s' : p.setRest / 60 + ' min'} descans` : ''}` : `${p.reps}×${p.work} s${p.rest ? ` / ${p.rest} s` : ''}${p.sets > 1 ? ` · ${p.sets} sèries` : ''}`;
function setItv(k, el) {
  const v = Math.max(ITV_MIN[k], Math.min(k === 'reps' || k === 'sets' ? 99 : 3600, parseInt(el.value) || 0));
  itv[k] = v; el.value = v; saveItv();
  const t = $('itvTot'); if (t) t.textContent = itvTotal();
  if (!itvRun) itvSync();
}
// Pantalla encesa mentre hi ha una sessió, l'escalfament o el temporitzador en marxa (si el navegador ho permet)
let wakeL = null;
async function wakeSync() {
  const want = !!(S.active || itvRun || mp || (wz && wz.phase !== 'intro' && wz.phase !== 'done'));
  try {
    if (want && !wakeL && 'wakeLock' in navigator && document.visibilityState === 'visible') { wakeL = await navigator.wakeLock.request('screen'); wakeL.addEventListener('release', () => { wakeL = null; }); }
    else if (!want && wakeL) { const w = wakeL; wakeL = null; await w.release(); }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wakeSync(); });
// Ajustos amb nom: es guarden, es carreguen i s'esborren; el mateix nom els substitueix
function savePreset() {
  const name = $('itvName').value.trim();
  if (!name) return $('itvName').focus();
  const p = { name, ...itv }, i = itvPresets.findIndex(x => x.name === name);
  if (i >= 0) itvPresets[i] = p; else itvPresets.push(p);
  saveItv(); render();
}
function loadPreset(i) {
  if (itvRun) return;
  const { name, ...v } = itvPresets[i];
  Object.assign(itv, v); itvDone = false; saveItv(); render();
}
// Esborrar demana confirmació dins la pàgina (confirm() no es veu en tots els navegadors)
let delAsk = -1;
function delPreset(i) { if (!itvRun) { delAsk = i; render(); } }
function delCancel() { delAsk = -1; render(); }
function delConfirm(i) { itvPresets.splice(i, 1); delAsk = -1; saveItv(); render(); }
function itvStart() {
  if (itvRun) return itvStop();
  itvDone = false;
  audioOn();   // desbloqueja l'àudio amb el toc de l'usuari (al mòbil, si no, el primer pit pot no sonar o arribar tard)
  itvRun = { phase: 'ready', rep: 1, set: 1, end: Date.now() + 3000, last: null, warned: false };
  clearTimeout(itvTimer); itvTick(); wakeSync();
}
function itvStop() {
  clearTimeout(itvTimer); itvRun = null; itvSync(); wakeSync();
  // Entreno a casa (fora de la sessió): queda apuntat i torna a la pestanya Sessió
  if (itvDone && itvFrom && itvFrom.tab === 'casa') {
    const nm = itvFrom.name; homeAdd(nm, { min: Math.max(1, Math.round((itv.sets * (itv.reps * itv.work + (itv.reps - 1) * itv.rest) + (itv.sets - 1) * itv.setRest) / 60)) }); itvFrom = null; itvSync();
    toast(`+${G_HOME} tirades · ${homeOn(nm).length}/${homeMax(nm)}`);
    setTimeout(() => { if (!itvRun && tab === 'timer') go('session'); }, 2600);
    return;
  }
  // Si el temporitzador s'ha acabat sol i venia d'un exercici de la sessió (ex. l'hangboard), el marca fet i torna sol
  if (itvDone && itvFrom && itvFrom.tab === 'session' && S.active) {
    const a = S.active; a.gymDone = a.gymDone || {}; a.gymDone[itvFrom.i] = true;
    // Premi: 10 tirades del gacha, una vegada per sessió
    const paid = !a.hangPaid; if (paid) { a.hangPaid = true; gs().wbonus += G_HANG_BONUS; }
    syncGym(); itvFrom = null; itvSync();
    toast(paid ? `+${G_HANG_BONUS} tirades` : 'Fet');
    setTimeout(() => { if (!itvRun && tab === 'timer') go('session'); }, 2600);
  }
}
// Timers predefinits per a exercicis concrets (treball, descans, repeticions, sèries, descans entre sèries)
const HANGBOARD_EX = 'Hangboard a casa';
const EX_PRESETS = {
  [HANGBOARD_EX]: { work: 10, rest: 50, reps: 10, sets: 1, setRest: 0 },
  // Dominades: 10 sèries de 30 s d'activitat amb 1 min de descans
  'Dominades a la barra de casa': { work: 30, rest: 60, reps: 10, sets: 1, setRest: 0 }
};
let itvFrom = null;   // d'on s'ha obert el temporitzador (per tornar-hi sol en acabar)
const G_HANG_BONUS = 30;
let hgView = false;    // pantalla visual de l'entrenament guiat (es manté fins que surts, per veure el final)
// Obre el temporitzador ja preparat per a un exercici del gym/casa de la sessió, i el comença de seguida
function startExTimer(i, name) {
  const p = EX_PRESETS[name]; if (!p || itvRun) return;
  Object.assign(itv, p); itvDone = false; saveItv();
  itvFrom = { tab: 'session', i, name }; hgView = true;
  go('timer'); itvStart();
}
function itvBackToSession() { go('session'); }
// Pantalla visual (sense text): anell de color segons la fase, número gran, punts de repeticions i barres de sèries
const HG_C = 2 * Math.PI * 88;
const HG_PH = { ready: 'ready', work: 'work', rest: 'rest', setrest: 'setrest' };
function viewHang() {
  const nm = (itvFrom && itvFrom.name) || HANGBOARD_EX, img = EXIMG[nm] ? `<img src="exercicis/${EXIMG[nm]}" alt="">` : '';
  return `<div class="card hg" id="hgw">
    ${S.active || itvFrom ? `<button class="dayback" aria-label="Tornar a la sessió" onclick="itvBackToSession()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>` : ''}
    <div class="hg-stage"><div class="hg-glow"></div>
      <svg class="hg-ring" viewBox="0 0 200 200" aria-hidden="true"><circle class="t" cx="100" cy="100" r="88"/><circle class="p" id="hgr" cx="100" cy="100" r="88" style="stroke-dasharray:${HG_C.toFixed(1)};stroke-dashoffset:0"/></svg>
      <div class="hg-mid"><span class="hg-img">${img}</span><span class="hg-pause" aria-hidden="true"><i></i><i></i></span><b id="hgn">${itv.work}</b>
        <span class="hg-win" aria-hidden="true">${ic('check')}<em>+${G_HANG_BONUS}<small lang="ja">運</small></em></span></div></div>
    <div class="hg-sets" id="hgsets">${[...Array(itv.sets)].map(() => '<i><b></b></i>').join('')}</div>
    <div class="hg-reps" id="hgreps">${[...Array(itv.reps)].map(() => '<i></i>').join('')}</div>
    <button class="hg-btn" id="hgbtn" aria-label="Aturar o començar" onclick="itvStart()">${ic('stop')}</button>
  </div>`;
}
function hgSync(left) {
  const w = $('hgw'); if (!w) return false;
  const r = itvRun, ph = r ? r.phase : itvDone ? 'done' : 'idle';
  w.className = 'card hg ' + ph;
  const dur = r ? { ready: 3, work: itv.work, rest: itv.rest, setrest: itv.setRest }[r.phase] || 1 : 1, f = r ? Math.max(0, Math.min(1, left / dur)) : itvDone ? 0 : 1;
  $('hgr').style.strokeDashoffset = (HG_C * (1 - f)).toFixed(1);
  const n = $('hgn'), v = r ? Math.max(0, Math.ceil(left)) : itv.work;
  const txt = r && r.phase === 'setrest' && v >= 60 ? fmt(v) : String(v);
  if (n.textContent !== txt) n.textContent = txt;
  const set = r ? r.set : itvDone ? itv.sets + 1 : 1, rep = r ? r.rep : 0;
  // la barra de la sèrie actual s'omple amb les repeticions fetes
  const comp = !r ? 0 : r.phase === 'work' ? rep - 1 + (1 - f) : r.phase === 'rest' ? rep : r.phase === 'setrest' ? itv.reps : 0;
  w.querySelectorAll('#hgsets i').forEach((e, k) => { e.className = k + 1 < set ? 'done' : k + 1 === set ? 'cur' : ''; e.style.setProperty('--f', k + 1 === set ? (comp / itv.reps).toFixed(3) : k + 1 < set ? '1' : '0'); });
  w.querySelectorAll('#hgreps i').forEach((e, k) => { e.className = itvDone || k + 1 < rep || (k + 1 === rep && r && r.phase !== 'work') ? 'done' : k + 1 === rep && r && r.phase === 'work' ? 'cur' : ''; });
  $('hgbtn').innerHTML = r ? ic('stop') : ic('play');
  return true;
}
// Cada fase comença exactament on acaba l'anterior (r.end += durada), així no s'acumula retard.
// El següent tic es programa just després del canvi de segon (i com a mínim 4 cops per segon per a l'anell),
// perquè el número canviï a l'hora i cada segon duri un segon sencer.
function itvTick() {
  if (!itvRun) return;
  const r = itvRun;
  let left = (r.end - Date.now()) / 1000;
  if (left <= 0) {
    const t0 = r.end, next = (phase, s) => { r.phase = phase; r.end = t0 + s * 1000; };
    if (r.phase === 'ready') next('work', itv.work);
    else if (r.phase === 'rest') { r.rep++; next('work', itv.work); }
    else if (r.phase === 'setrest') { r.set++; r.rep = 1; next('work', itv.work); }
    else if (r.rep < itv.reps) { if (itv.rest > 0) next('rest', itv.rest); else { r.rep++; next('work', itv.work); } }
    else if (r.set < itv.sets) { if (itv.setRest > 0) next('setrest', itv.setRest); else { r.set++; r.rep = 1; next('work', itv.work); } }
    else { itvDone = true; sndDone(); return itvStop(); }
    sndEnd();
    r.warned = false; left = (r.end - Date.now()) / 1000; r.last = Math.ceil(left);   // no es solapa el pit amb el so de canvi
  }
  const sec = Math.ceil(left);
  const dur = { ready: 3, work: itv.work, rest: itv.rest, setrest: itv.setRest }[r.phase];
  if (sec >= 1 && sec <= 3 && r.last !== sec) { r.last = sec; sndCount(); }
  if ((r.phase === 'rest' || r.phase === 'setrest') && dur > 10 && !r.warned && left <= 10) { r.warned = true; if (sec >= 9) sndWarn(); }
  itvSync(left);
  const toNext = (left - Math.floor(left)) * 1000;   // ms fins al pròxim canvi de segon
  itvTimer = setTimeout(itvTick, left <= 0 ? 5 : Math.max(5, Math.min(250, (toNext || 1000) + 4)));
}
function itvSync(left) {
  if (hgSync(left)) return;
  const d = $('itvDisp'); if (!d) return;
  const r = itvRun;
  d.className = 'timer' + (r && r.phase !== 'work' ? ' rest' : '');
  const name = r && { ready: 'Preparat', work: 'Treball', rest: 'Descans', setrest: 'Descans entre sèries' }[r.phase];
  d.innerHTML = r ? `${fmt(Math.ceil(left))}<div class="muted" style="font-size:14px;font-weight:400">${name}${r.phase === 'ready' ? '' : ` · sèrie ${r.set} de ${itv.sets} · repetició ${r.rep} de ${itv.reps}`}</div>`
    : itvDone ? 'Fet!' : fmt(itv.work);
  $('itvBtn').innerHTML = r ? ic('stop') + 'Aturar' : ic('play') + 'Iniciar';
  document.querySelectorAll('.itvin').forEach(i => i.disabled = !!r);
}
function viewItv() {
  if (mp) return viewMp();
  if (hgView) return viewHang();
  const f =(k, lbl) => `<div><label>${lbl}</label><input class="itvin" type="number" inputmode="numeric" min="${ITV_MIN[k]}" value="${itv[k]}" onchange="setItv('${k}',this)"></div>`;
  const back = itvFrom && S.active ? `<button class="dayback" aria-label="Tornar a la sessió" onclick="itvBackToSession()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>` : '';
  return `<div class="card">${back}<h2${back ? ' class="dayh"' : ''}>Temporitzador</h2>
    <div class="row">${f('work', 'Treball (s)')}${f('rest', 'Descans (s)')}${f('reps', 'Repeticions')}</div>
    <div class="row">${f('sets', 'Sèries')}${f('setRest', 'Descans sèries (s)')}</div>
    <div class="timer" id="itvDisp">${fmt(itv.work)}</div>
    <p class="muted itvtot" id="itvTot">${itvTotal()}</p>
    <button class="primary" id="itvBtn" style="width:100%" onclick="itvStart()">${ic('play')}Iniciar</button></div>
  <div class="card"><h2>Ajustos desats</h2>
    <div class="row"><input id="itvName" placeholder="Nom (ex. Penjades 7/3)" maxlength="30"><button class="small" style="flex:none" onclick="savePreset()">Desar</button></div>
    ${itvPresets.length ? `<ul class="list presets" style="margin-top:8px">${itvPresets.map((p, i) => `<li><span><b>${esc(p.name)}</b><br><span class="muted">${p.work} s treball · ${p.rest} s descans · ${p.reps} rep. · ${p.sets} sèr. · ${p.setRest} s entre sèr.</span></span>
      ${delAsk === i
        ? `<span class="pre"><button class="small" onclick="delCancel()">Cancel·lar</button><button class="small sure" onclick="delConfirm(${i})">Esborrar</button></span>`
        : `<span class="pre"><button class="small itvin" onclick="loadPreset(${i})">Carregar</button><button class="small danger itvin" aria-label="Esborrar" onclick="delPreset(${i})">${ic('x')}</button></span>`}</li>`).join('')}</ul>`
    : ''}</div>`;
}
function viewWarmups() {
  if (!wz) wzStart();
  // Un toc sense voler no pot tancar l'escalfament: un cop començat, cal confirmar
  const ask = wzAsk && wz && !['intro', 'done'].includes(wz.phase);
  return `<div class="card wz" id="wz">${wzHtml()}</div>
  ${ask ? `<p class="muted" style="text-align:center;margin:10px 0 6px">Sortir de l'escalfament?</p>
    <p class="row"><button onclick="wzAskCancel(false)">Continuar</button><button class="primary" style="background:var(--bad)" onclick="wzQuit()">Sortir</button></p>`
    : `<p class="row"><button class="danger" onclick="wzCancel()">Cancel·lar</button></p>`}`;
}
let wzAsk = false;
function wzAskCancel(v) { wzAsk = v; render(); }
function wzCancel() { if (wz && !['intro', 'done'].includes(wz.phase)) wzAskCancel(true); else wzQuit(); }
function wzQuit() { wzAsk = false; wzStop(); picking = false; S.active ? render() : go('home'); }
function tick() {
  if (!S.active) return;
  const el = $('clock'); if (el) el.textContent = fmt((Date.now() - S.active.start) / 1000);
  const r = $('rest');
  if (r) {
    const left = (restEnd - Date.now()) / 1000;
    r.textContent = restEnd ? (left > 0 ? 'Descans ' + fmt(left) : 'Som-hi!') : '';
  }
}
function startRest(sec) { restEnd = Date.now() + sec * 1000; tick(); }

// Pestanya Sessió sense sessió en curs: què toca avui i com va la darrera
function viewSessionIdle() {
  const items = planDay((new Date().getDay() + 6) % 7), last = S.sessions[0];
  const sd = d => d.split('-').reverse().join('/');
  const today_ = `<div class="card"><h2>Avui al pla</h2>${items.length
    ? `<ul class="list todaylist">${items.map(n => `<li>${exLabel(n)}</li>`).join('')}</ul>`
    : `<p class="muted" style="margin:0 0 12px">Dia de descans</p><button class="small" onclick="go('plan')">+ Afegir al pla</button>`}</div>`;
  const lastC = last ? `<div class="card"><h2>Última sessió</h2>
    <div class="stats"><div class="stat"><b>${esc(sd(last.date))}</b><span>data</span></div><div class="stat"><b>${last.duration || '—'}<small>${last.duration ? ' min' : ''}</small></b><span>durada</span></div><div class="stat"><b>${(last.climbs || []).length}</b><span>vies</span></div></div></div>` : '';
  return today_ + lastC;
}
// Músculs que treballa la sessió en curs (segons el tipus i els exercicis fets)
function sessMusc(a) {
  const parts = (a.exercises || []).map(e => muscOf(e.name)).filter(Boolean);
  if (a.type === 'escalada' || a.climbs.length) parts.unshift(MUSC_CLIMB);
  const m = parts.length ? spread(parts, 1) : {}, l = MUSC.filter(([k]) => m[k]).sort((x, y) => m[y[0]] - m[x[0]]);
  return l.length ? `<div class="mchips">${l.map(([k, n, kj, c]) => `<span style="--mc:${c};--o:${(.45 + m[k] * 1.6).toFixed(2)}"><i lang="ja">${kj}</i>${n}</span>`).join('')}</div>` : '';
}
function viewSession() {
  const a = S.active;
  if (picking) return viewWarmups();
  if (!a && startAsk) return viewStartAsk() + viewHomeCard() + viewSessionIdle();
  if (!a) return `<div class="card"><button class="primary" style="width:100%" onclick="startSession()">${ic('play')}Començar sessió</button>${pastAsk ? '' : viewPastAsk()}</div>${pastAsk ? viewPastAsk() : ''}${viewHomeCard()}${viewSessionIdle()}`;
  const pick = a.pick || (a.pick = { color: 'Verd', level: 'fàcil' });
  return `
  <div class="card">
    <div class="seg">${Object.entries(TYPES).map(([t, n]) => `<button class="${a.type === t ? 'on' : ''}" onclick="setType('${t}')">${n}</button>`).join('')}</div>
    ${sessMusc(a)}
    ${a.past ? `<p class="pasth">${ic('back')}<b>${dayLong(a.date)}</b></p><label>Durada (min)</label><input type="number" min="1" inputmode="numeric" value="${a.dur}" onchange="S.active.dur=Math.max(1,+this.value||1);save()">` : `${Array.isArray(a.warmup) ? `<p class="wudone">${ic('check')}Escalfament fet</p>` : `<button class="small wubtn" onclick="openWarmup()">${ic('play')}Escalfament guiat <small>opcional · 5 min</small></button>`}
    <div class="timer" id="clock">00:00</div>
    <div class="timer rest" id="rest" style="font-size:28px"></div>
    <div class="seg">
      <button onclick="startRest(90)">1:30</button><button onclick="startRest(180)">3:00</button>
      <button onclick="startRest(300)">5:00</button><button aria-label="Tancar" onclick="restEnd=0;tick()">${ic('x')}</button>
    </div>`}
  </div>
  ${a.type === 'escalada' ? `${climbToday().length ? `<div class="card"><h2>Escalada d'avui</h2>
    <ul class="list">${climbToday().map(n => `<li>${exLabel(n)}</li>`).join('')}</ul></div>` : ''}<details class="card vdet"><summary><h2>Vies <small class="muted">${a.climbs.length || ''}</small></h2>${ic('right')}</summary>
    <div class="cardhead"><h2 style="opacity:0;height:0;margin:0"></h2>
      <button class="starbtn ${pick.first ? 'on' : ''}" aria-label="Primer cop" aria-pressed="${!!pick.first}" title="Primer cop" onclick="toggleFirst(this)">${ic('star')}</button></div>
    ${tilePick('style', STYLES, pick.style || 'bloc', 'two')}
    ${tilePick('result', RESULTS, pick.result || 'flash', 'three')}
    <p class="muted qhint">Toca el grau per afegir la via</p>
    <div class="qgrid">${Object.entries(COLORS).map(([c, hex]) => LEVELS.map(l => { const g = `${c} ${l}`, n = a.climbs.filter(x => x.grade === g).length;
      return `<button class="qg${l === LEVELS[1] ? ' hard' : ''}" style="--c:${hex}" onclick="quickClimb('${g}')" aria-label="Afegir ${g}"><i></i><span>${c}<small>${l}</small></span>${n ? `<em>${n}</em>` : ''}</button>`; }).join('')).join('')}</div>
    <ul class="list qlist">${a.climbs.map((c, i) => [c, i]).reverse().map(([c, i]) => `<li><span>${dot(c.grade)}<b>${c.grade}</b> <span class="ics">${ic(c.style)}${ic(c.result)}${c.first ? ic('star') : ''}</span></span>
      <button class="small danger" aria-label="Esborrar" onclick="S.active.climbs.splice(${i},1);save();render()">${ic('x')}</button></li>`).join('')}</ul>
  </details>` : viewGym(a)}
  <div class="card">
    <h2>Acabar sessió</h2>
    <label>Esforç</label>${scale('rpe', a.rpe)}
    <label>Fatiga</label>${scale('fatigue', a.fatigue)}
    ${discardAsk
      ? `<p>Descartar sessió?</p><p class="row"><button onclick="askDiscard(false)">Cancel·lar</button>
      <button class="primary" style="background:var(--bad)" onclick="cancelSession()">Descartar</button></p>`
      : `<p class="row"><button class="danger" onclick="askDiscard(true)">Descartar</button>
      <button class="primary" onclick="finishSession()">Desar sessió</button></p>`}
  </div>`;
}
// Escala de 10 punts seleccionables (esforç / fatiga)
// Barra lliscant de nombres enters (1-10) amb el valor a la dreta i les marques a sota
function slider(id, val, on, change = '', min = 1, max = 10) {
  const v = Math.min(max, Math.max(min, Math.round(val || (min + max) / 2)));
  return `<div class="sld"><input type="range" id="${id}" min="${min}" max="${max}" step="1" value="${v}" style="--p:${(v - min) / (max - min) * 100}%" aria-label="${id}"
      oninput="sldMove(this);${on}" ${change ? `onchange="${change}"` : ''}><output>${v}</output></div>
    <div class="sldt" aria-hidden="true">${[...Array(max - min + 1)].map((_, i) => `<span>${min + i}</span>`).join('')}</div>`;
}
function sldMove(el) {
  el.style.setProperty('--p', (el.value - el.min) / (el.max - el.min) * 100 + '%');
  el.nextElementSibling.textContent = el.value;
}
const scale = (key, val) => slider('sc-' + key, val || 5, `setScale('${key}',+this.value)`);
function setScale(key, n) { S.active[key] = n; save(); }
function setType(t) { S.active.type = t; save(); render(); }
// Botons de selecció (sense tornar a pintar, per no perdre el text escrit)
function segPick(key, opts, val) {
  return `<div class="seg" id="sg-${key}">${Object.entries(opts).map(([k, n]) =>
    `<button class="${val === k ? 'on' : ''}" data-v="${k}" onclick="setSeg('${key}','${k}')">${n}</button>`).join('')}</div>`;
}
// Icones de línia per a estil i resultat de la via
const BOLT = 'M13 2L5 14H11L10 22L19 9H13Z';
const IC = {
  bloc: '<path d="M3 19L5.5 9L11 5L17 7L21 14L19 19Z"/><path d="M11 5L12 12L17 7M12 12L19 19"/>',
  autos: '<path d="M12 3V6"/><rect x="7" y="6" width="10" height="15" rx="5"/><path d="M7 13H11"/>',
  flash: `<path d="${BOLT}"/>`,
  semiflash: `<path d="${BOLT}" fill="none"/><clipPath id="hb"><rect x="0" y="0" width="12" height="24"/></clipPath><path d="${BOLT}" fill="currentColor" clip-path="url(#hb)"/>`,
  noflash: `<path d="${BOLT}" opacity=".55"/><path d="M4 4L20 20"/>`,
  star: '<path d="M12 3L14.8 8.8L21 9.7L16.5 14.1L17.6 20.3L12 17.3L6.4 20.3L7.5 14.1L3 9.7L9.2 8.8Z"/>',
  // Icones d'interfície (en lloc de símbols de text)
  left: '<path d="M15 5L8 12L15 19"/>',
  right: '<path d="M9 5L16 12L9 19"/>',
  via: '<path d="M9 3c7 3-7 6 0 9s7 5 0 9"/><circle cx="17" cy="5" r="1.4" fill="currentColor"/>',
  mix: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  home: '<path d="M5 11v9h14v-9"/><path d="M3 12L12 4l9 8"/><path d="M10 20v-5h4v5"/>',
  play: '<path d="M8 5.5V18.5L18.5 12Z" fill="currentColor"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>',
  x: '<path d="M6 6L18 18M18 6L6 18"/>',
  check: '<path d="M5 12.5L10 17.5L19 7"/>',
  back: '<path d="M19 12H5M11 6L5 12L11 18"/>',
  next: '<path d="M5 12H19M13 6L19 12L13 18"/>',
  warn: '<path d="M12 3.5L21.5 20H2.5Z"/><path d="M12 10V14.5M12 17.4V17.5"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4"/><path d="M4.5 4v4.8h4.8"/>',
  skip: '<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>'
};
const ic = k => IC[k] ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>` : '';
const warnI = () => `<span class="wi">${ic('warn')}</span>`;
// Avís dins la pàgina (en lloc de alert(), que trenca l'aspecte de l'app)
let toastT;
function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = ic('check') + '<span></span>'; t.lastChild.textContent = msg;
  t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
}
function toggleFirst(b) { const p = S.active.pick; p.first = !p.first; save(); b.classList.toggle('on', p.first); b.setAttribute('aria-pressed', !!p.first); }
// Selecció amb icona i nom petit (mateix comportament que segPick)
function tilePick(key, opts, val, cls) {
  return `<div class="tiles ${cls}" id="sg-${key}">${Object.entries(opts).map(([k, n]) =>
    `<button class="${val === k ? 'on' : ''}" data-v="${k}" onclick="setSeg('${key}','${k}')">${ic(k)}<span>${n}</span></button>`).join('')}</div>`;
}
function setSeg(key, v) {
  S.active.pick[key] = v; save();
  document.querySelectorAll(`#sg-${key} button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
function setPick(k, v) { S.active.pick[k] = v; save(); render(); }
// Un sol toc: afegeix la via amb l'estil i el resultat marcats (i l'estrella si està encesa)
function quickClimb(g) {
  const p = S.active.pick;
  S.active.climbs.push({ grade: g, style: p.style || 'bloc', result: p.result || 'flash', first: !!p.first });
  p.first = false; save(); render();

  toast(`${g} afegida · ${S.active.climbs.length} ${S.active.climbs.length === 1 ? 'via' : 'vies'}`);
}
function addClimb() {
  const p = S.active.pick;
  S.active.climbs.push({ grade: `${p.color} ${p.level}`, style: p.style || 'bloc', result: p.result || 'flash', first: !!p.first });
  p.first = false;   // la casella torna a quedar desmarcada per a la via següent
  save(); render();
}
// ---------- Gym: segueix la rutina del pla ----------
// Mostra els exercicis que has posat al pla per avui, o els del proper dia que en tingui.
// Els exercicis d'escalada del pla surten a la sessió d'escalada; la resta, al gym.
const isClimbEx = name => PLAN_CATALOG['Escalada'].includes(name);
// Exercicis de gym del dia de la sessió (només d'aquell dia: si no en té, no se n'agafen d'un altre dia)
function gymRoutine(a = S.active) {
  const d = ((a && a.date ? new Date(a.date + 'T00:00:00') : new Date()).getDay() + 6) % 7;
  const items = planDay(d).filter(n => !isClimbEx(n) && !isHomeEx(n));
  return items.length ? { day: d, isToday: true, items: items.map(name => ({ name })) } : null;
}
function climbToday() { const a = S.active; return planDay(((a && a.date ? new Date(a.date + "T00:00:00") : new Date()).getDay() + 6) % 7).filter(isClimbEx); }
function viewGym(a) {
  // A casa: els exercicis de casa d'avui (2 cops al dia), els mateixos que la targeta «A casa»
  if (a.type === 'casa' && !a.past) return viewHomeCard();
  const r = gymRoutine(a);
  if (!r) return `<div class="card"><h2>${TYPES[a.type] || 'Gym'}</h2><p class="muted" style="margin:0 0 12px">Aquest dia no tens gym al pla</p><button class="small" onclick="go('plan')">+ Afegir al pla</button></div>`;
  const done = a.gymDone || {}, load = a.gymLoad || {};
  return `<div class="card">
    <h2>${DAY_NAMES[r.day]}</h2>
    ${r.isToday ? '' : `<p><span class="tag warn">Proper dia</span></p>`}
    <ul class="list">${r.items.map((it, i) => `<li class="gymrow">
      <button class="check ${done[i] ? 'on' : ''}" aria-label="Fet" onclick="toggleGym(${i})">${done[i] ? ic('check') : ''}</button>
      <span style="flex:1"><b>${exLabel(it.name)}</b>${EX_PRESETS[it.name] ? `<small class="muted exttot">${itvPresetLabel(EX_PRESETS[it.name])}</small>` : ''}</span>
      ${EX_PRESETS[it.name] ? `<button class="small" style="flex:none" onclick="startExTimer(${i},'${it.name}')">${ic('play')}Timer</button>`
        : `<input type="number" min="0" inputmode="decimal" placeholder="kg" style="width:72px" value="${load[i] || ''}" onchange="setGymLoad(${i},this.value)">`}
    </li>`).join('')}</ul>
    <p class="muted">${Object.values(done).filter(Boolean).length}/${r.items.length} fets</p>
  </div>`;
}
function syncGym() {
  const a = S.active, r = gymRoutine(); if (!r) return;
  a.exercises = r.items.map((it, i) => ({ name: it.name, load: +(a.gymLoad || {})[i] || 0, i }))
    .filter(e => (a.gymDone || {})[e.i]).map(({ i, ...e }) => e);
  save();
}
function toggleGym(i) {
  const a = S.active; a.gymDone = a.gymDone || {};
  a.gymDone[i] = !a.gymDone[i];
  syncGym(); render();
}
function setGymLoad(i, v) {
  const a = S.active; a.gymLoad = a.gymLoad || {};
  a.gymLoad[i] = +v || 0;
  syncGym();
}
function finishSession(endAt, auto) {
  const a = S.active, end = typeof endAt === 'number' ? endAt : Date.now();
  S.sessions.unshift({
    id: a.id, date: a.date, type: a.type, warmup: a.warmup, climbs: a.climbs, exercises: a.exercises,
    duration: a.past ? Math.max(1, +a.dur || 60) : Math.max(1, Math.round((end - a.start) / 60000)),
    rpe: a.rpe || 5, fatigue: a.fatigue || 5
  });
  const s0 = S.sessions[0];
  if (a.past) S.sessions.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.id - x.id));
  S.active = null; restEnd = 0; itvFrom = null; save(); go('home');
  toast(`${auto ? 'Sessió tancada per inactivitat (−1 h) · ' : 'Sessió desada · '}${s0.duration} min${(s0.climbs || []).length ? ` · ${s0.climbs.length} vies` : ''}`);
}
// Les confirmacions es fan dins la pàgina (confirm() no funciona a tots els navegadors)
let discardAsk = false;
function askDiscard(v) { discardAsk = v; render(); }
function cancelSession() { discardAsk = false; S.active = null; itvFrom = null; save(); go('home'); }
// Inactivitat: si la sessió porta 1 h sense cap activitat (tocs, vies, exercicis, temporitzadors) es tanca sola i es resta aquella hora de la durada
const IDLE_MS = 60 * 60e3;
function touchActive() { const a = S.active; if (!a || a.past) return; const n = Date.now(); a.last = n; if (n - (a.sv || 0) > 20000) { a.sv = n; save(); } }
document.addEventListener('pointerdown', touchActive, true); document.addEventListener('keydown', touchActive, true);
function idleCheck() {
  const a = S.active; if (!a || a.past) return;
  if (!a.last) a.last = a.start;
  if (itvRun || mp || (wz && wz.phase !== 'intro' && wz.phase !== 'done')) { a.last = Date.now(); return; }   // un temporitzador en marxa també és activitat
  if (Date.now() - a.last < IDLE_MS) return;
  const empty = !(a.climbs || []).length && !(a.exercises || []).length;
  if (empty && a.last - a.start < 5 * 60e3) { cancelSession(); toast('Sessió buida tancada per inactivitat'); } else finishSession(a.last, true);
}
setInterval(idleCheck, 30000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') idleCheck(); });

// ---------- Historial ----------
// Detall d'una sessió: es mostra en tocar el dia al calendari
function sessDetail(s) {
  const i = S.sessions.indexOf(s);
  return `<div class="sess">
    <div class="row" style="justify-content:space-between"><b>${TYPES[s.type] || s.type}</b>
      ${delSessAsk === i
        ? `<span class="row" style="flex:none"><button class="small" onclick="askDelSession(-1)">Cancel·lar</button><button class="small sure" style="background:var(--bad);color:#fff" onclick="delSession(${i})">Esborrar</button></span>`
        : `<button class="small danger" style="flex:none" onclick="askDelSession(${i})">Esborrar</button>`}</div>
    <p style="margin:6px 0"><span class="tag">${s.duration} min</span> <span class="tag">esforç ${s.rpe}</span> <span class="tag">fatiga ${s.fatigue}</span>${Array.isArray(s.warmup) ? ` <span class="tag ok">escalfament${ic('check')}</span>` : ''}${Object.entries(s.pain || {}).filter(([, v]) => v > 0).map(([k, v]) => ` <span class="tag ${v >= 5 ? 'bad' : 'warn'}">${k} ${v}</span>`).join('')}</p>
    ${s.garmin ? garminRow(s, i) : ''}
    ${(s.climbs || []).length ? `<p>${s.climbs.map(c => `<span class="tag ${c.result !== 'projecte' ? 'ok' : ''}">${dot(c.grade)}${c.grade}</span>`).join(' ')}</p>` : ''}
    ${(s.exercises || []).length ? `<p class="muted">${s.exercises.map(e => `${esc(e.name)}${e.sets ? ` ${e.sets}×${e.reps}` : ''}${e.load ? ` +${e.load}kg` : ''}`).join(' · ')}</p>` : ''}
    ${s.notes ? `<p class="muted">“${esc(s.notes)}”</p>` : ''}
  </div>`;
}
function viewHistory() { return calOpen ? viewDay(calOpen) : viewCalendar() + viewTotals() + viewEffort() + viewRecent() + viewProgress(); }
// Resum dels últims 30 dies comparat amb els 30 anteriors: entrenaments, temps, esforç i intensitat
function viewTotals() {
  const a = acts(0, 30), p = acts(30, 60);
  if (!a.length && !p.length) return '';
  const c = actSum(a), q = actSum(p);
  return `<div class="card"><h2>Últims 30 dies</h2><div class="stats tot four">
    <div class="stat"><b>${c.n}</b><span>entrenos</span>${trend(c.n, q.n)}</div>
    <div class="stat"><b>${fmtMin(c.min)}</b><span>temps</span>${trend(c.min, q.min)}</div>
    <div class="stat"><b>${Math.round(c.load)}</b><span>esforç</span>${trend(c.load, q.load)}</div>
    <div class="stat"><b>${c.rpe ? c.rpe.toFixed(1) : '—'}</b><span>intensitat</span>${trend(c.rpe, q.rpe)}</div></div>
    ${a.length ? `<div class="achips">${actChips(a)}</div>` : ''}</div>`;
}
// Esforç de cada setmana (8 setmanes), apilat per tipus d'activitat, i músculs treballats els últims 30 dies
function viewEffort() {
  const W = 8, weeks = [...Array(W)].map((_, i) => { const l = acts((W - 1 - i) * 7, (W - i) * 7), r = {}; l.forEach(x => { r[x.type] = (r[x.type] || 0) + x.load; }); return r; });
  const tot = w => Object.values(w).reduce((a, b) => a + b, 0), mx = Math.max(1, ...weeks.map(tot));
  if (!weeks.some(w => tot(w))) return '';
  const bars = weeks.map((w, i) => `<div class="eb${i === W - 1 ? ' now' : ''}">${Object.keys(TYPES).filter(t => w[t]).map(t => `<i style="height:${(w[t] / mx * 100).toFixed(1)}%;background:${ACT_COL[t]}"></i>`).join('')}</div>`).join('');
  const m30 = muscSum(acts(0, 30));
  return `<div class="card"><h2>Esforç per setmana</h2>
    <div class="ebars" role="img" aria-label="Esforç de les últimes 8 setmanes">${bars}</div>
    <div class="wkl"><span>fa 8 setmanes</span><span>ara</span></div>
    <div class="elg">${Object.keys(TYPES).map(t => `<span><i style="background:${ACT_COL[t]}"></i>${TYPES[t]}</span>`).join('')}</div>
    <h2 style="margin-top:18px">Músculs · 30 dies</h2>${muscBars(m30)}</div>`;
}
// Últimes sessions: un toc obre el dia. Es veu el tipus, el temps, l'esforç i els músculs principals
let recentAll = false;
function viewRecent() {
  if (!S.sessions.length) return '';
  const ss = S.sessions.slice().sort((a, b) => (a.date < b.date ? 1 : -1)), show = recentAll ? ss.slice(0, 40) : ss.slice(0, 5);
  const row = s => {
    const d = new Date(s.date + 'T00:00:00'), parts = (s.exercises || []).map(e => muscOf(e.name)).filter(Boolean);
    if (s.type === 'escalada' || (s.climbs || []).length) parts.unshift(MUSC_CLIMB);
    const m = parts.length ? spread(parts, 1) : {}, top = MUSC.filter(([k]) => m[k]).sort((x, y) => m[y[0]] - m[x[0]]).slice(0, 3);
    return `<li><button class="rs" onclick="calPick('${s.date}')"><span class="rsd"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0, 3)}</small></span>
      <span class="rsm"><b>${TYPES[s.type] || 'Sessió'}</b><small>${s.duration ? s.duration + ' min' : ''}${top.length ? ' · ' + top.map(x => x[1]).join(', ') : ''}</small></span>
      ${s.rpe ? `<span class="rse" style="--e:${s.rpe / 10}"><b>${s.rpe}</b><small>esforç</small></span>` : ''}${ic('right')}</button></li>`;
  };
  return `<div class="card"><h2>Últims entrenos</h2><ul class="list recent">${show.map(row).join('')}</ul>
    ${ss.length > 5 ? `<button class="small" style="width:100%;margin-top:10px" onclick="recentAll=!recentAll;render()">${recentAll ? 'Veure\'n menys' : `Veure-les totes (${ss.length})`}</button>` : ''}</div>`;
}
// Pàgina del dia: resum de tot el que vas fer aquell dia; la fletxa torna al calendari
const dayLong = ds => { const d = new Date(ds + 'T00:00:00'); return `${DAY_NAMES[(d.getDay() + 6) % 7]} ${d.getDate()} de ${MONTHS[d.getMonth()].toLowerCase()}`; };
function viewDay(ds) {
  const ss = S.sessions.filter(s => s.date === ds), wd = (new Date(ds + 'T00:00:00').getDay() + 6) % 7;
  const climbs = ss.flatMap(s => s.climbs || []), ex = ss.flatMap(s => s.exercises || []);
  const mins = ss.reduce((a, s) => a + (s.duration || 0), 0);
  const rpe = ss.length ? Math.round(ss.reduce((a, s) => a + (s.rpe || 0), 0) / ss.length * 10) / 10 : 0;
  const best = climbs.length ? GRADES[Math.max(...climbs.map(c => gi(c.grade)))] : null;
  const flash = climbs.length ? Math.round(climbs.filter(c => c.result === 'flash').length / climbs.length * 100) : null;
  const byG = {}; climbs.forEach(c => { byG[c.grade] = (byG[c.grade] || 0) + 1; });
  const grades = Object.entries(byG).sort((a, b) => gi(b[0]) - gi(a[0]));
  const back = `<button class="dayback" aria-label="Tornar al calendari" onclick="calClose()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>`;
  const hm = {}; homeLog().filter(h => h.date === ds).forEach(h => { const k = h.name; hm[k] = (hm[k] || 0) + 1; });
  const hmC = Object.keys(hm).length ? `<div class="card"><h2>A casa</h2><p class="chips">${Object.entries(hm).map(([n, k]) => `<span class="tag">${ic('home')}${esc(n)} ×${k}</span>`).join(' ')}</p></div>` : '';
  const addP = ds <= today() && !S.active ? `<button class="small pastbtn" onclick="beginPast('${ds}')">${ic('back')}Afegir una sessió aquest dia</button>` : '';
  if (!ss.length) return `<div class="card">${back}<h2 class="dayh">${dayLong(ds)}</h2>
    <p class="muted" style="margin:4px 0 0">${planDay(wd).length ? 'Planificat: ' + esc(planDay(wd).join(' · ')) : 'Descans'}</p>${addP}</div>${hmC}`;
  return `<div class="card">${back}<h2 class="dayh">${dayLong(ds)}</h2>
    <div class="stats">
      <div class="stat"><b>${mins}</b><span>min</span></div>
      <div class="stat"><b>${climbs.length ? climbs.length : ex.length}</b><span>${climbs.length ? 'vies' : 'exercicis'}</span></div>
      <div class="stat"><b>${rpe}</b><span>esforç</span></div>
    </div>
    ${(() => { const x = ago(ds), m = muscSum(acts(x, x + 1)); return Object.keys(m).length ? muscBars(m) : ''; })()}
    ${best ? `<p style="margin:12px 0 4px">Millor: ${dot(best)}<b>${best}</b>${flash === null ? '' : ` <span class="muted">· ${flash} % flash</span>`}</p>
    <p class="chips">${grades.map(([g, n]) => `<span class="tag">${dot(g)}${g} ×${n}</span>`).join(' ')}</p>` : ''}
    ${ex.length && climbs.length ? `<p class="muted" style="margin:6px 0 0">+ ${ex.length} exercicis</p>` : ''}
  ${addP}</div>
  ${hmC}<div class="card">${ss.map(sessDetail).join('')}</div>`;
}

// ---------- Progrés: calendari, ratxa, compliment i progressió de graus ----------
const MONTHS = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
let calMonth = null, calSel = null, calOpen = null;
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
function calMove(k) {
  const d = new Date(calMonth.y, calMonth.m + k, 1);
  calMonth = { y: d.getFullYear(), m: d.getMonth() }; calSel = null; render();
}
function calPick(ds) { calOpen = ds; render(); document.scrollingElement.scrollTop = 0; }
function calClose() { calOpen = null; render(); }
// Setmanes naturals (dilluns a diumenge): k = 0 és l'actual, 1 l'anterior…
function weekInfo(k, dates) {
  const m = mondayOf(new Date()); m.setDate(m.getDate() - 7 * k);
  const days = [...Array(7)].map((_, i) => { const d = new Date(m); d.setDate(d.getDate() + i); return ymd(d); });
  return days.filter(d => dates.has(d)).length;
}
function streakStats() {
  const dates = new Set(S.sessions.map(s => s.date));
  const planned = DAY_NAMES.filter((_, i) => planDay(i).length).length;
  const thisWeek = weekInfo(0, dates);
  // Ratxa: setmanes seguides amb alguna sessió; si encara no has entrenat aquesta setmana, no es trenca
  let k = thisWeek ? 0 : 1, streak = 0;
  while (weekInfo(k, dates) > 0 && k < 520) { streak++; k++; }
  // Compliment de les últimes 4 setmanes completes: dies entrenats (màx. els planificats) / dies planificats
  let done = 0; for (let i = 1; i <= 4; i++) done += Math.min(weekInfo(i, dates), planned);
  return { planned, thisWeek, streak, adherence: planned ? Math.round(done / (planned * 4) * 100) : null };
}
function viewCalendar() {
  if (!calMonth) { const n = new Date(); calMonth = { y: n.getFullYear(), m: n.getMonth() }; }
  const { y, m } = calMonth, st = streakStats(), todayS = today();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate();
  const bySes = {}; S.sessions.forEach(s => (bySes[s.date] = bySes[s.date] || []).push(s));
  const cells = [...Array(lead)].map(() => '<span></span>');
  for (let d = 1; d <= nd; d++) {
    const ds = `${y}-${pad2(m + 1)}-${pad2(d)}`, wd = (lead + d - 1) % 7;
    const cls = ['cal-day', bySes[ds] ? 'done' : planDay(wd).length ? 'plan' : '', ds === todayS ? 'today' : '', calSel === ds ? 'sel' : ''].join(' ');
    cells.push(`<button class="${cls}" onclick="calPick('${ds}')">${d}</button>`);
  }
  return `<div class="card">
    <div class="stats">
      <div class="stat"><b>${st.streak}</b><span>ratxa</span></div>
      <div class="stat"><b>${st.planned ? `${st.thisWeek}/${st.planned}` : '—'}</b><span>setmana</span></div>
      <div class="stat"><b>${st.adherence === null ? '—' : st.adherence + ' %'}</b><span>compliment</span></div>
    </div>
    <div class="cal-head"><button class="small" aria-label="Mes anterior" onclick="calMove(-1)">${ic('left')}</button><b>${MONTHS[m]} ${y}</b><button class="small" aria-label="Mes següent" onclick="calMove(1)">${ic('right')}</button></div>
    <div class="cal">${['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'].map(n => `<small>${n}</small>`).join('')}${cells.join('')}</div>
    <p class="muted cal-key"><span class="k done"></span> entrenat <span class="k plan"></span> planificat</p>
    ${S.active ? '' : `<button class="small pastbtn" onclick="pastAsk=true;go('session');scrollTo(0,0)">${ic('back')}Afegir una sessió d'un altre dia</button>`}
  </div>`;
}
// Progressió: millor via encadenada i % de flash, per setmanes (últimes 8)
function viewProgress() {
  const sends = S.sessions.flatMap(s => (s.climbs || []).filter(c => c.result !== 'projecte' && GRADES.includes(c.grade)).map(c => ({ ...c, date: s.date })));
  if (!sends.length) return '';
  // Tota la història: de la setmana de la primera via fins ara (mínim 2 setmanes)
  const W = Math.max(2, Math.max(...sends.map(c => Math.floor(daysAgo(c.date) / 7))) + 1), weeks = [...Array(W)].map((_, i) => {
    const cs = sends.filter(c => { const d = daysAgo(c.date); return d >= (W - 1 - i) * 7 && d < (W - i) * 7; });
    return { best: cs.length ? Math.max(...cs.map(c => gi(c.grade))) : null };
  });
  const pr = W > 40 ? 2.5 : W > 20 ? 3.5 : 5;
  const vals = weeks.map(w => w.best).filter(v => v !== null);
  const lo = Math.max(0, Math.min(...vals) - 1), hi = Math.min(GRADES.length - 1, Math.max(...vals) + 1), span = Math.max(2, hi - lo);
  const X = i => 14 + i * (272 / (W - 1)), Y = v => 22 + (1 - (v - lo) / span) * 74;
  const pts = weeks.map((w, i) => w.best === null ? null : [X(i), Y(w.best), w.best]).filter(Boolean);
  const best = GRADES[Math.max(...sends.map(c => gi(c.grade)))];
  return `<details class="card vdet"><summary><h2>Grau de les vies</h2>${ic('right')}</summary>
    <p class="muted" style="margin:0 0 6px">Millor: ${dot(best)}<b style="color:var(--text)">${best}</b></p>
    <svg viewBox="0 0 300 126" width="100%" role="img" aria-label="Millor via encadenada per setmana">
      <text x="2" y="${Y(hi) - 4}" class="axis">${GRADES[hi]}</text>
      <text x="2" y="${Y(lo) - 4}" class="axis">${GRADES[lo]}</text>
      <line x1="2" x2="298" y1="${Y(hi)}" y2="${Y(hi)}" class="grid"/><line x1="2" x2="298" y1="${Y(lo)}" y2="${Y(lo)}" class="grid"/>
      <defs><linearGradient id="prg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent-soft)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent-soft)" stop-opacity="0"/></linearGradient></defs>
      ${pts.length > 1 ? `<polygon points="${pts[0][0]},104 ${pts.map(p => p[0] + ',' + p[1]).join(' ')} ${pts[pts.length - 1][0]},104" fill="url(#prg)"/>` : ''}
      <polyline points="${pts.map(p => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="var(--accent-soft)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${pr}" fill="${COLORS[GRADES[p[2]].split(' ')[0]]}" stroke="var(--card)" stroke-width="${pr > 4 ? 2 : 1}"/>`).join('')}
      <line x1="${X(0)}" x2="${X(W - 1)}" y1="112" y2="112" stroke="var(--line)" stroke-width="1" stroke-dasharray="1.5 3"/>
      ${W <= 30 ? weeks.slice(0, -1).map((_, i) => `<circle cx="${X(i)}" cy="112" r="2.2" fill="var(--muted)"/>`).join('') : ''}
      <circle cx="${X(W - 1)}" cy="112" r="4" fill="var(--accent)"/>
    </svg>
  </details>`;
}
let delSessAsk = -1;
function askDelSession(i) { delSessAsk = i; render(); }
function delSession(i) { S.sessions.splice(i, 1); delSessAsk = -1; save(); render(); }

// ---------- Pla d'entrenament ----------
// Cicle de 4 setmanes: base → força → potència/resistència → descàrrega.
// Es força descàrrega si la càrrega aguda puja massa o hi ha dolor alt.
const DAY_SLOTS = { 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const DAY_NAMES = ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte', 'Diumenge'];

function buildPlan() {
  const p = S.profile, m = metrics();
  const week = Math.floor(Math.max(0, daysAgo(p.start)) / 7);
  let phase = ['base', 'forca', 'potencia', 'descarrega'][week % 4];
  let reason = '';
  if (m.pain >= 6) { phase = 'descarrega'; reason = `Dolor alt (${m.pain}/10) aquesta setmana: prioritza recuperar. Si persisteix, consulta un fisio.`; }
  else if (m.acwr > 1.5) { phase = 'descarrega'; reason = `Has pujat la càrrega massa ràpid (ràtio ${m.acwr.toFixed(2)}).`; }

  const g = gi(p.maxGrade);
  const proj = gradeAt(g + 1), hard = gradeAt(g), mid = gradeAt(g - 2), easy = gradeAt(g - 4);
  const bloc = p.goal !== 'via', via = p.goal !== 'bloc';
  const warm = `Escalfament 15 min: mobilitat + 4-6 vies/blocs fàcils (${easy})`;

  const T = {
    base: [
      ['Volum tècnic', [warm, bloc ? `4×4: 4 blocs de ${mid} seguits, 4 rondes, 4 min descans` : `ARC: 2×20 min escalant continu a ${easy}`, 'Exercicis de peus silenciosos', 'Antagonistes 15 min']],
      ['Resistència aeròbica', [warm, via ? `3-4 vies de ${mid} amb poc descans` : `Circuit de 8 blocs ${easy}-${mid}`, 'Core 3×10']],
    ],
    forca: [
      ['Força de dits + bloc dur', [warm, 'Suspensions màximes: 6×10 s, 3 min descans (regleta 20 mm, afegeix llast si cal)', `Bloc límit: 5-6 problemes de ${hard}-${proj}, 3-4 intents, 3 min descans`, 'Dominades 4×5 amb llast']],
      ['Projecte', [warm, `Projecte a ${proj}: treballa seccions, descansos llargs`, 'Antagonistes 15 min']],
    ],
    potencia: [
      ['Potència', [warm, bloc ? 'Campus: 5×3 moviments, 3 min descans (només si fa >1 any que entrenes)' : 'Suspensions repetidores 7s/3s ×6, 3 sèries', `Blocs dinàmics de ${hard}`, 'Core 3×12']],
      [via ? 'Resistència de força' : 'Rendiment', [warm, via ? `Intervals: 4×(via de ${mid} 2 cops seguits), 6 min descans` : `Intents a ${proj}`, 'Estiraments 10 min']],
    ],
    descarrega: [
      ['Escalada suau', [warm, `30-40 min escalada lliure a ${easy}-${mid}, sense apretar`, 'Mobilitat 15 min']],
      ['Recuperació activa', ['Caminar / bici suau 30 min', 'Antagonistes lleugers', 'Mobilitat d\'espatlles i dits']],
    ],
  };
  const slots = DAY_SLOTS[p.days] || DAY_SLOTS[3];
  let k = 0;
  const days = DAY_NAMES.map((name, i) => {
    if (!slots.includes(i)) return { name, rest: true, title: 'Descans', items: ['Descans o activitat suau. Dorm bé i hidrata\'t.'] };
    const [title, items] = T[phase][k++ % T[phase].length];
    return { name, rest: false, title, items };
  });
  return { phase, week: week + 1, reason, days };
}

// Pla manual: S.plan[dia] = llista d'exercicis triats per l'usuari (0 = dilluns … 6 = diumenge).
// Un apartat per cada grup muscular (de més a menys prioritat) + Escalada i Recuperació. Els exercicis són xips.
const PLAN_CATALOG = {
  'Escalada': ['Kilter board', 'Autos', 'Bloc límit', 'Resistència', 'Lliure', 'Volum fàcil', 'Tècnica de peus', '4×4'],
  // Entreno a casa: només 3 opcions
  'A casa': ['Hangboard a casa', 'Dominades a la barra de casa', 'Multipack'],
  'Dits i antebraços': ['Suspensions màximes al llistó', 'Dits 5×10', 'Campus', 'Wrist roller', 'Pinça amb disc', 'Curl de canell invers', 'Curl de canell',
    'Repeaters 7/3', 'Penjades a regleta 20 mm', 'Penjades a mà oberta', 'Massilla per als dits'],
  'Esquena': ['Dominades', 'Sèries de dominades', 'Dominades excèntriques', 'Dominades amb llast', 'Remada amb manuelles', 'Remada invertida', 'Lock-off a 90°'],
  'Braços': ['Curl de bíceps amb manuelles', 'Curl martell', 'Curl amb goma', 'Fons de tríceps al banc', 'Extensions de tríceps amb goma'],
  'Core': ['Abdominals', 'Planxa', 'Planxa lateral', 'Hollow body', 'Elevacions de cames penjat', 'Toes to bar'],
  'Cames i malucs': ['Esquats', 'Correr', 'Pistol squats', 'Zancades', 'Pont de glutis', 'Elevacions de bessons', 'Mobilitat de malucs', 'Passos alts a l\'esglaó'],
  'Espatlles i estabilitzadors': ['Rotació externa amb goma', 'Face pull amb goma', 'Flexions escapulars', 'Mobilitat d\'espatlles i dits', 'Rotació interna amb goma', 'Y-T-W amb manuelles', 'Push-up plus'],
  'Antagonistes': ['Flexions o fons', 'Press banca', 'Extensions de canell amb manuelles', 'Pronació i supinació amb martell', 'Obrir els dits contra una goma',
    'Press d\'espatlles amb manuelles', 'Flexions en pica'],
  'Recuperació': ['Estiraments 10 min', 'Foam roller 10 min', 'Estiraments d\'avantbraços', 'Mobilitat de canells', 'Passejar 30 min'],
};
// Imatges dels exercicis (silueta): nom del pla -> fitxer a exercicis/
const EXIMG = {
  'Multipack': 'multipack.png',
  'Kilter board': 'kilter-board.png',
  'Toes to bar': 'toes-to-bar.png',
  'Esquats': 'esquats.png',
  'Correr': 'correr.png',
  'Zancades': 'zancades.png',
  'Pont de glutis': 'pont-glutis.png',
  'Elevacions de bessons': 'elevacions-bessons.png',
  'Mobilitat de malucs': 'mobilitat-malucs.png',
  'Passos alts a l\'esglaó': 'passos-alts.png',
  'Rotació externa amb goma': 'rotacio-externa.png',
  'Rotació interna amb goma': 'rotacio-interna.png',
  'Flexions escapulars': 'flexions-escapulars.png',
  'Mobilitat d\'espatlles i dits': 'mobilitat-espatlles.png',
  'Y-T-W amb manuelles': 'y-t-w.png',
  'Push-up plus': 'push-up-plus.png',
  'Flexions o fons': 'flexions.png',
  'Extensions de canell amb manuelles': 'extensions-canell.png',
  'Pronació i supinació amb martell': 'pronacio-supinacio.png',
  'Obrir els dits contra una goma': 'obrir-dits-goma.png',
  'Press d\'espatlles amb manuelles': 'press-espatlles.png',
  'Flexions en pica': 'flexions-pica.png',
  'Estiraments 10 min': 'estiraments-10.png',
  'Estiraments d\'avantbraços': 'estiraments-avantbracos.png',
  'Mobilitat de canells': 'mobilitat-canells.png',
  'Passejar 30 min': 'passejar.png',
  'Flexions a casa': 'flexions.png',
  'Esquats a casa': 'esquats.png',
  'Mobilitat a casa': 'mobilitat-malucs.png',
  'Estiraments a casa': 'estiraments-10.png',
  'Hangboard a casa': 'penjades-regleta-20.png',
  'Dominades a la barra de casa': 'dominades.png',
  'Fons a la cadira': 'fons-triceps.png',
  'Circuit de core a casa': 'hollow-body.png',
  'Autos': 'autos.png',
  'Bloc límit': 'bloc-limit.png',
  'Resistència': 'resistencia.png',
  'Lliure': 'lliure.png',
  'Volum fàcil': 'volum-facil.png',
  'Tècnica de peus': 'tecnica-peus.png',
  '4×4': '4x4.png',
  'Suspensions màximes al llistó': 'suspensions-maximes.png',
  'Dits 5×10': 'dits-5x10.png',
  'Campus': 'campus.png',
  'Wrist roller': 'wrist-roller.png',
  'Pinça amb disc': 'pinca-disc.png',
  'Curl de canell invers': 'curl-canell-invers.png',
  'Curl de canell': 'curl-canell.png',
  'Repeaters 7/3': 'repeaters.png',
  'Penjades a regleta 20 mm': 'penjades-regleta-20.png',
  'Penjades a mà oberta': 'penjades-ma-oberta.png',
  'Massilla per als dits': 'massilla.png',
  'Dominades': 'dominades.png',
  'Sèries de dominades': 'series-dominades.png',
  'Dominades excèntriques': 'dominades-excentriques.png',
  'Dominades amb llast': 'dominades-llast.png',
  'Remada amb manuelles': 'remada-manuelles.png',
  'Remada invertida': 'remada-invertida.png',
  'Lock-off a 90°': 'lock-off.png',
  'Curl de bíceps amb manuelles': 'curl-biceps.png',
  'Curl martell': 'curl-martell.png',
  'Curl amb goma': 'curl-goma.png',
  'Fons de tríceps al banc': 'fons-triceps.png',
  'Extensions de tríceps amb goma': 'extensions-triceps-goma.png',
  'Abdominals': 'abdominals.png',
  'Planxa': 'planxa.png',
  'Planxa lateral': 'planxa-lateral.png',
  'Hollow body': 'hollow-body.png',
  'Elevacions de cames penjat': 'elevacions-cames.png',
  'Pistol squats': 'pistol-squats.png',
  'Face pull amb goma': 'face-pull-goma.png',
  'Press banca': 'press-banca.png',
  'Foam roller 10 min': 'foam-roller.png'
};
let planAdd = -1, planClearAsk = false;
const planDay = i => ((S.plan = S.plan || {})[i] = S.plan[i] || []);
// Selector d'exercicis: un sol grup a la vegada (pestanyes amb comptador) i els triats surten marcats
let planGroup = 'Escalada', planTabX = 0;
function openPlanAdd(i, g = 'Escalada') { planAdd = i; planGroup = g; planTabX = 0; render(); }
function closePlanAdd() { planAdd = -1; render(); }
function setPlanGroup(g) { planGroup = g; render(); }
const HOME_EX = () => PLAN_CATALOG['A casa'];
const HOME_OLD = ['Flexions a casa', 'Fons a la cadira', 'Esquats a casa', 'Circuit de core a casa', 'Mobilitat a casa', 'Estiraments a casa'];
const isHomeEx = name => HOME_EX().includes(name) || HOME_OLD.includes(name);
const homeOnly = list => list.length > 0 && list.every(isHomeEx);

// ---------- Entrenos a casa: van a part de les sessions. L'hangboard es fa 2 cops al dia (normalment amb ~6 h entre mig); la resta, 1 ----------
const HOME_GAP = 6 * 3600e3, HOME_MAX = 2, G_HOME = 20;
// Només l'hangboard es fa 2 cops al dia; la resta, 1
const homeMax = name => name === HANGBOARD_EX ? 2 : 1;
const homeLog = () => (S.homeLog = S.homeLog || []);
const homeOn = (name, d = today()) => homeLog().filter(h => h.date === d && h.name === name);
// Els d'avui al pla; si el pla d'avui no en té cap, l'hangboard
function homeItems() { const p = planDay((new Date().getDay() + 6) % 7).filter(isHomeEx); return p.length ? p : [HANGBOARD_EX]; }
function homeAdd(name, extra) {
  if (homeOn(name).length >= homeMax(name)) return false;
  homeLog().push({ date: today(), name, t: Date.now(), ...extra }); save(); return true;
}
function homeTap(name) {
  if (homeOn(name).length >= homeMax(name)) return;
  if (EX_PRESETS[name]) return startHomeTimer(name);
  homeAdd(name); render(); toast(`${name}${homeMax(name) > 1 ? ` · ${homeOn(name).length}/${homeMax(name)}` : ''}`);
}
// ---------- Multipack: entreno guiat que va rotant entre core, cames, braços i estiraments (un grup cada cop) ----------
// k: 't' = temps (segons), 'r' = repeticions, 'c' = cicles (on/off), 'n' = sense temps (toques «següent»); v = temps o repeticions
// inicials; s = sèries; sd = es fa per cada costat. Les sèries s'INTERCALEN amb els altres exercicis del grup (1a sèrie de tots,
// després la 2a de tots) perquè cada múscul descansi més. Descans de 60 s entre sèries. En acabar un exercici de repeticions,
// indiques quantes en vas fer (lliscant el número) i la propera vegada l'objectiu és aquest número (S.mpReps).
const MP_REST = 60;
const MP_PARTS = {
  core: { n: 'Core', ex: [
    { n: 'L-sit', k: 't', v: 30, s: 2, img: 'l-sit.png' },
    { n: 'Planxa', k: 't', v: 60, s: 2, img: 'planxa.png' },
    { n: 'Elevacions de cames estirat', k: 'r', v: 15, s: 2, img: 'elevacions-cames.png' },
    { n: 'Planxa lateral', k: 't', v: 30, s: 2, sd: 1, img: 'planxa-lateral.png' }] },
  cames: { n: 'Cames', ex: [
    { n: 'Deep squats', k: 'r', v: 30, s: 2, img: 'esquats.png' },
    { n: 'Bessons pujant', k: 'r', v: 20, s: 2, sd: 1, img: 'elevacions-bessons.png' },
    { n: 'Pistol squats', k: 'r', v: 5, s: 2, sd: 1, img: 'pistol-squats.png' },
    { n: 'Davant i darrere', k: 'r', v: 20, s: 2, sd: 1, img: 'davant-darrere.png' }] },
  bracos: { n: 'Braços', ex: [
    { n: 'Flexions', k: 'r', v: 15, s: 2, img: 'flexions.png' },
    { n: 'Fons (dips)', k: 'r', v: 20, s: 2, img: 'fons-triceps.png' }] },
  // Estiraments, en ordre lògic: a quatre grapes (canells, gat, esquena), boca avall (abdominals, quàdriceps), asseguda (papallona, isquios) i, al final, obrir cames
  estir: { n: 'Estiraments', ex: [
    { n: 'Avantbraços', k: 'n', s: 1, img: 'estiraments-avantbracos.png' },
    { n: 'Gat', k: 'n', s: 1, img: 'gat.png' },
    { n: 'Esquena', k: 'n', s: 1, img: 'esquena.png' },
    { n: 'Abdominals', k: 'n', s: 1, img: 'estirament-abdominals.png' },
    { n: 'Quàdriceps', k: 'n', s: 1, img: 'quadriceps.png' },
    { n: 'Papallona', k: 'n', s: 1, img: 'papallona.png' },
    { n: 'Isquios', k: 'n', s: 1, img: 'isquios.png' },
    { n: 'Obrir cames', k: 'c', on: 8, off: 8, reps: 4, s: 2, img: 'obrir-cames.png' }] }
};
const MUSC_MP = { pack: { core: 1, cames: 1, bracos: 1, espatlles: .3, dits: .2 } };
// El Multipack és sempre un sol pack: core, cames i braços intercalats exercici a exercici (1a sèrie de tots, després la 2a de tots)
// i, al final, els estiraments. Mateix ordre cada cop.
const mpMain = (() => { const o = [], p = [MP_PARTS.core.ex, MP_PARTS.cames.ex, MP_PARTS.bracos.ex]; for (let j = 0; j < 4; j++) p.forEach(a => { if (a[j]) o.push(a[j]); }); return o; })();
const MP_G = { pack: { n: 'Multipack', ex: [...mpMain, ...MP_PARTS.estir.ex.map(e => ({ ...e, seg: 1 }))] } };
// Músculs del Multipack, calculats dels seus exercicis (cada sèrie pesa igual; per costat compta doble; els estiraments pesen un quart)
const MP_MUSC = { 'L-sit': { core: 1, bracos: .3, espatlles: .3 }, 'Planxa': { core: 1, espatlles: .4 }, 'Elevacions de cames estirat': { core: 1 }, 'Planxa lateral': { core: 1, espatlles: .3 },
  'Deep squats': { cames: 1 }, 'Bessons pujant': { cames: 1 }, 'Pistol squats': { cames: 1, core: .2 }, 'Davant i darrere': { cames: .8, core: .2 }, 'Flexions': { bracos: .7, espatlles: .4, core: .2 }, 'Fons (dips)': { bracos: .8, espatlles: .4 },
  'Avantbraços': { dits: 1 }, 'Gat': { esquena: .7, core: .3 }, 'Esquena': { esquena: 1 }, 'Abdominals': { core: 1 }, 'Quàdriceps': { cames: 1 }, 'Papallona': { cames: 1 }, 'Isquios': { cames: 1 }, 'Obrir cames': { cames: 1 } };
MUSC_MP.pack = (() => { const r = {}; MP_G.pack.ex.forEach(e => { const w = (e.seg ? .25 : 1) * e.s * (e.sd ? 2 : 1), m = MP_MUSC[e.n] || {}, t = Object.values(m).reduce((a, b) => a + b, 0) || 1; Object.entries(m).forEach(([k, v]) => { r[k] = (r[k] || 0) + w * v / t; }); }); return r; })();
let mp = null;
const mpTarget = e => e.k === 'r' ? (S.mpReps && S.mpReps[e.n]) || e.v : e.v;
function mpBuild(g) {
  const ex = MP_G[g].ex, units = [];
  [0, 1].forEach(seg => { const ids = ex.map((e, ei) => ei).filter(ei => (ex[ei].seg || 0) === seg), maxS = Math.max(...ids.map(ei => ex[ei].s));
    for (let r = 1; r <= maxS; r++) ids.forEach(ei => { if (ex[ei].s >= r) units.push({ ei, s: r }); }); });   // sèries intercalades
  const st = [{ t: 'ready', end: 3 }];
  units.forEach((u, ui) => {
    const e = ex[u.ei];
    if (e.k === 'c') for (let r = 1; r <= e.reps; r++) {
      st.push({ t: 'work', ei: u.ei, s: u.s, u: ui, r, nr: e.reps, v: e.on, end: e.on });
      if (r < e.reps) st.push({ t: 'rest', ei: u.ei, s: u.s, u: ui + .4, r, nr: e.reps, end: e.off, short: true });
    } else (e.sd ? ['Esquerra', 'Dreta'] : [null]).forEach(side => st.push(e.k === 'r' ? { t: 'log', ei: u.ei, s: u.s, u: ui, side, v: mpTarget(e), end: 0 } : { t: 'work', ei: u.ei, s: u.s, u: ui, side, v: mpTarget(e), end: e.k === 't' ? e.v : 0 }));
    const nx = units[ui + 1];
    if (nx && e.k !== 'n') st.push({ t: 'rest', ei: nx.ei, s: nx.s, u: ui + .5, end: MP_REST });
  });
  return st;
}
function startMultipack(g) {
  if (mp || itvRun || homeOn('Multipack').length >= homeMax('Multipack')) return;
  g = 'pack'; audioOn();
  mp = { g, t0: Date.now(), steps: mpBuild(g), i: 0, val: 0, lastv: {}, timer: null, last: 0, warned: false };
  itvFrom = null; hgView = false; go('timer'); mpGo(0, Date.now());
}
function mpStop() { if (mp) { clearTimeout(mp.timer); mp = null; } wakeSync(); }
function mpQuit() { mpStop(); go('session'); }
function mpGo(i, t0) {
  const m = mp; if (!m) return;
  m.i = i; const st = m.steps[i]; m.last = 0; m.warned = false; m.paused = 0;
  st.at = st.end ? t0 + st.end * 1000 : 0;
  if (st.t === 'log') m.val = (m.lastv && m.lastv[MP_G[m.g].ex[st.ei].n]) || st.v;
  mpDraw(); wakeSync(); mpTick();
}
function mpAdvance(t0, snd = true) {
  const m = mp; if (!m) return;
  if (m.i + 1 >= m.steps.length) return mpFinish();
  if (snd) sndEnd();
  mpGo(m.i + 1, t0);
}
function mpOk() { const m = mp; if (!m || m.steps[m.i].at) return; mpAdvance(Date.now(), false); beep(1320, 90); }
function mpSkip() { const m = mp; if (m && m.steps[m.i].t === 'rest') mpAdvance(Date.now(), false); }
function mpLog() { const m = mp, st = m && m.steps[m.i]; if (!st || st.t !== 'log') return; const nm = MP_G[m.g].ex[st.ei].n; m.lastv[nm] = m.val; m.best = m.best || {}; m.best[nm] = Math.max(m.best[nm] || 0, m.val); (S.mpReps = S.mpReps || {})[nm] = m.best[nm]; save(); mpAdvance(Date.now(), false); }
function mpFinish() {
  const m = mp; clearTimeout(m.timer); m.done = true; sndDone();
  homeAdd('Multipack', { g: m.g, min: Math.max(1, Math.round((Date.now() - m.t0) / 60000)) }); save();
  mpDraw(); wakeSync(); toast(`+${G_HOME} tirades`);
  setTimeout(() => { if (mp && mp.done) { mpStop(); if (tab === 'timer') go('session'); } }, 2600);
}
// Pausa: guarda el temps que quedava i el recupera en continuar
function mpPause() {
  const m = mp, st = m && m.steps[m.i]; if (!m || m.done || !st.end) return;
  if (m.paused) { st.at = Date.now() + m.paused; m.paused = 0; m.last = 0; mpDraw(); mpTick(); }
  else { m.paused = Math.max(1, st.at - Date.now()); clearTimeout(m.timer); mpDraw(); }
}
const mpDisp = st => st.u === undefined ? -1 : st.t === 'rest' && !st.short ? Math.ceil(st.u) : Math.floor(st.u);   // exercici que es veu (al descans, el següent)
// Reiniciar: torna al principi de l'exercici que es veu (al descans, reinicia el descans)
function mpRestart() {
  const m = mp; if (!m || m.done) return; const st = m.steps[m.i]; let j = m.i;
  if (st.t !== 'ready' && !(st.t === 'rest' && !st.short)) { const k = m.steps.findIndex(x => (x.t === 'work' || x.t === 'log') && Math.floor(x.u) === mpDisp(st)); if (k >= 0) j = k; }
  mpGo(j, Date.now());
}
// Passar: salta l'exercici que es veu i va al següent (sense apuntar-ne les repeticions)
// Enrere: torna a l'exercici anterior (si ja n'has fet repeticions, les tornes a apuntar)
function mpBack() {
  const m = mp; if (!m || m.done) return; const d = mpDisp(m.steps[m.i]);
  const k = m.steps.findIndex(x => (x.t === 'work' || x.t === 'log') && Math.floor(x.u) === d - 1);
  mpGo(k >= 0 ? k : 0, Date.now());
}
function mpSkipEx() {
  const m = mp; if (!m || m.done) return; const d = mpDisp(m.steps[m.i]);
  const j = m.steps.findIndex((x, k) => k > m.i && (x.t === 'work' || x.t === 'log') && Math.floor(x.u) > d);
  if (j < 0) return mpFinish();
  mpGo(j, Date.now());
}
function mpTick() {
  const m = mp; if (!m || m.done || m.paused) return; clearTimeout(m.timer);
  const st = m.steps[m.i]; if (!st.at) return;
  const left = (st.at - Date.now()) / 1000;
  if (left <= 0) return mpAdvance(st.at);
  const sec = Math.ceil(left);
  if (sec >= 1 && sec <= 3 && m.last !== sec) { m.last = sec; sndCount(); }
  if (st.t === 'rest' && !st.short && !m.warned && left <= 10) { m.warned = true; if (sec >= 9) sndWarn(); }
  mpDrawTick(left, st);
  m.timer = setTimeout(mpTick, Math.max(5, Math.min(250, ((left - Math.floor(left)) * 1000 || 1000) + 4)));
}
// Repeticions fetes: el número és al mig; llisca cap a l'esquerra per sumar 1 i cap a la dreta per restar-ne 1 (cada ~40 px = 1 més;
// un gest curt també compta com 1)
let mpDrag = null;
function mpBump(d) {
  const m = mp; if (!m) return; const v = Math.max(1, Math.min(200, m.val + d)); if (v === m.val) return; m.val = v;
  const n = $('mpval'); if (n) { n.textContent = v; n.classList.remove('bl', 'br'); void n.offsetWidth; n.classList.add(d > 0 ? 'bl' : 'br'); }
}
function mpDown(e) { mpDrag = { x: e.clientX, n: 0 }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} }
function mpMove(e) {
  if (!mpDrag) return;
  const t = Math.trunc((mpDrag.x - e.clientX) / 40);   // cap a l'esquerra = positiu
  if (t !== mpDrag.n) { mpBump(t - mpDrag.n); mpDrag.n = t; }
}
function mpUp(e) {
  if (!mpDrag) return;
  const dx = mpDrag.x - e.clientX; if (mpDrag.n === 0 && Math.abs(dx) >= 14) mpBump(dx > 0 ? 1 : -1);
  mpDrag = null;
}
function mpImg(e, g) { return `<img src="exercicis/${e && e.img ? e.img : 'multipack.png'}" alt="">`; }
const mpCls = (m, st) => 'card hg mpw ' + (m.done ? 'done' : st.t === 'work' ? 'work' : st.t === 'log' ? 'setrest lg' : st.t) + (st.t === 'work' && MP_G[m.g].ex[st.ei].k === 'n' ? ' nx' : '') + (m.paused ? ' paused' : '');
function mpInner() {
  const m = mp, g = MP_G[m.g], st = m.steps[m.i], e = g.ex[st.ei || 0], k = e.k;
  const nm = st.t === 'rest' && !st.short ? `Següent: ${esc(e.n)}` : st.t === 'ready' ? esc(g.n) : esc(e.n);
  const sd = st.side ? `<span class="mpside">${st.side}</span>` : '';
  const det = st.t === 'work' || st.t === 'log' || st.t === 'rest' ? (k === 'n' ? '' : `${sd}<small>${st.r ? `rep ${st.r}/${st.nr} · ` : ''}sèrie ${st.s}/${e.s}</small>`) : '';
  const isLog = st.t === 'log', manual = !st.end && !isLog && st.t === 'work';
  const val = isLog ? `<b id="mpval">${m.val}</b>` : k === 'n' && st.t === 'work' ? '' : st.t === 'work' && k === 'r' ? `<b id="mpn">${st.v}</b><span class="mpx">×</span>` : `<b id="mpn">${st.end}</b>`;
  const btn = manual ? `<button class="hg-btn mpok" aria-label="${k === 'n' ? 'Següent' : 'Fet'}" onclick="mpOk()">${ic(k === 'n' ? 'next' : 'check')}</button>`
    : isLog ? `<button class="hg-btn mpok" aria-label="Desar" onclick="mpLog()">${ic('check')}</button>`
    : `<button class="hg-btn" aria-label="${m.paused ? 'Continuar' : 'Pausa'}" onclick="mpPause()">${ic(m.paused ? 'play' : 'pause')}</button>`;
  // Controls: reiniciar l'exercici, saltar el descans (només al descans) i passar a l'exercici següent
  const ctl = `<div class="mpctl"><button aria-label="Exercici anterior" onclick="mpBack()">${ic('back')}<span>Enrere</span></button><button aria-label="Reiniciar" onclick="mpRestart()">${ic('restart')}<span>Reiniciar</span></button>${st.t === 'rest' && !st.short ? `<button aria-label="Saltar el descans" onclick="mpSkip()">${ic('next')}<span>Descans</span></button>` : ''}<button aria-label="Passar a l'exercici següent" onclick="mpSkipEx()">${ic('skip')}<span>Passar</span></button></div>`;
  // sèries fetes de l'exercici actual (les unitats anteriors són les ja acabades)
  const done = ei => new Set(m.steps.filter(x => (x.t === 'work' || x.t === 'log') && x.ei === ei && x.u < st.u).map(x => x.s)).size;
  const sets = k === 'n' || !e.s ? '' : [...Array(e.s)].map((_, i) => `<i class="${m.done || done(st.ei) > i ? 'done' : (st.t === 'work' || st.t === 'log') && st.s === i + 1 ? 'cur' : ''}"></i>`).join('');
  const exs = g.ex.map((x, i) => { const dn = m.done ? x.s : done(i), f = Math.min(1, (dn + (i === st.ei && (st.t === 'work' || st.t === 'log') ? .5 : 0)) / x.s); return `<i class="${f >= 1 ? 'done' : ''}" style="--f:${f}"><b></b></i>`; }).join('');
  const stage = isLog ? ' style="touch-action:none;user-select:none" onpointerdown="mpDown(event)" onpointermove="mpMove(event)" onpointerup="mpUp(event)" onpointercancel="mpUp(event)"' : '';
  return `<button class="dayback" aria-label="Sortir" onclick="mpQuit()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>
    <div class="hg-stage"${stage}><div class="hg-glow"></div>
      <svg class="hg-ring" viewBox="0 0 200 200" aria-hidden="true"><circle class="t" cx="100" cy="100" r="88"/><circle class="p" id="mpr" cx="100" cy="100" r="88" style="stroke-dasharray:${HG_C.toFixed(1)};stroke-dashoffset:0"/></svg>
      <div class="hg-mid"><span class="hg-img">${mpImg(e, m.g)}</span><span class="hg-pause" aria-hidden="true"><i></i><i></i></span>${m.done ? '' : val}${isLog ? '<span class="mphint" aria-hidden="true">‹ +1 &nbsp;·&nbsp; −1 ›</span>' : ''}
        <span class="hg-win" aria-hidden="true">${ic('check')}<em>+${G_HOME}<small lang="ja">運</small></em></span></div></div>
<div class="mprow">${isLog ? '<button aria-label="Una menys" onclick="mpBump(-1)">−</button>' : ''}<p class="mplabel"><b>${nm}</b>${det}</p>${isLog ? '<button aria-label="Una més" onclick="mpBump(1)">+</button>' : ''}</div>
    <div class="hg-sets mpex" aria-hidden="true">${exs}</div>
    <div class="hg-reps" aria-hidden="true">${sets}</div>${m.done ? '' : btn + ctl}`;
}
function mpDraw() {
  const w = $('mpw'); if (!w || !mp) return;
  const st = mp.steps[mp.i]; w.className = mpCls(mp, st); w.innerHTML = mpInner();
  if (mp.paused) mpDrawTick(mp.paused / 1000, st);
}
function mpDrawTick(left, st) {
  const r = $('mpr'); if (r) r.style.strokeDashoffset = (HG_C * (1 - Math.max(0, Math.min(1, left / st.end)))).toFixed(1);
  const n = $('mpn'); if (n) { const v = String(Math.max(0, Math.ceil(left))); if (n.textContent !== v) n.textContent = v; }
}
function viewMp() { return `<div class="${mpCls(mp, mp.steps[mp.i])}" id="mpw">${mpInner()}</div>`; }
function homeUndo(name) {
  const l = homeLog(); for (let k = l.length - 1; k >= 0; k--) if (l[k].date === today() && l[k].name === name) { l.splice(k, 1); break; }
  save(); render();
}
function startHomeTimer(name) {
  const p = EX_PRESETS[name]; if (!p || itvRun) return;
  Object.assign(itv, p); itvDone = false; saveItv();
  itvFrom = { tab: 'casa', name }; hgView = true;
  go('timer'); itvStart();
}
const fmtWait = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}` : `${m} min`; };
function viewHomeCard() {
  const rows = homeItems().map(name => {
    const t = homeOn(name), full = t.length >= homeMax(name), wait = homeMax(name) > 1 && t.length === 1 ? t[0].t + HOME_GAP - Date.now() : 0;
    const dots = [...Array(homeMax(name))].map((_, k) => `<i class="${t[k] ? 'on' : ''}"></i>`).join('');
    const act = full ? `<button class="small hmdone" aria-label="Desfer l'última" onclick="homeUndo('${name}')">${ic('check')}</button>`
      : `<button class="small ${wait > 0 ? '' : 'primary'}" style="flex:none" onclick="homeTap('${name}')">${EX_PRESETS[name] ? ic('play') + 'Timer' : ic('check') + 'Fet'}</button>`;
    if (name === 'Multipack') {
      return `<li class="hmrow"><span class="hmdots" aria-label="${t.length} de ${homeMax(name)}">${dots}</span><span style="flex:1;min-width:0"><b>${exLabel(name)}</b><small class="muted exttot">Core · Cames · Braços · Estiraments</small></span>${full ? `<button class="small hmdone" aria-label="Desfer l'última" onclick="homeUndo('Multipack')">${ic('check')}</button>` : `<button class="small primary" style="flex:none" onclick="startMultipack()">${ic('play')}Començar</button>`}</li>`;
    }
    return `<li class="hmrow"><span class="hmdots" aria-label="${t.length} de ${homeMax(name)}">${dots}</span>
      <span style="flex:1;min-width:0"><b>${exLabel(name)}</b>${wait > 0 ? `<small class="muted exttot">2a d'aquí ${fmtWait(wait)}</small>` : EX_PRESETS[name] ? `<small class="muted exttot">${itvPresetLabel(EX_PRESETS[name])}</small>` : ''}</span>${act}</li>`;
  }).join('');
  return `<div class="card" id="homecard"><div class="cardhead"><h2>A casa</h2><span class="tag">${ic('home')}Hangboard 2 cops</span></div><ul class="list">${rows}</ul></div>`;
}
// Avís quan ja toca la segona vegada (si els recordatoris estan activats i l'app és oberta)
function homeRemind() {
  if (!rem().on) return;
  homeLog().filter(h => h.date === today() && !h.n && h.name === HANGBOARD_EX && homeOn(h.name).length === 1 && Date.now() >= h.t + HOME_GAP).forEach(h => {
    if (notifyNow('Toca la 2a d\'avui', h.name)) { h.n = 1; save(); }
  });
}

// ---------- Alarma del matí: només s'apaga escanejant la teva targeta (la poses al costat de la regleta) ----------
// La targeta porta sempre el mateix codi (ALM_CODE): la imprimeixes un cop i serveix per sempre, a qualsevol mòbil i encara que esborris les dades.
// El navegador no pot fer sonar res amb l'app tancada: s'activa a la nit i la pantalla de nit es queda oberta (fosca i encesa).
const ALM_CODE = 'CLIMB-ASA-7F3K9Q2M';
const QR_GEN = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', QR_READ = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
function loadScript(src) {
  return new Promise((ok, ko) => {
    if (document.querySelector(`script[src="${src}"]`)?.dataset.ok) return ok();
    const s = document.createElement('script'); s.src = src; s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = ko; document.head.appendChild(s);
  });
}
let almS = null;   // estat de la pantalla d'alarma: { mode: 'set' | 'night' | 'ring' | 'scan', at, timer, snd, wake, cam }
function almBox(html, cls) {
  let b = document.getElementById('alarm');
  if (!b) { b = document.createElement('div'); b.id = 'alarm'; document.body.appendChild(b); }
  b.className = 'alm ' + cls; b.innerHTML = html; b.hidden = false; document.body.classList.add('almon');
  return b;
}
function almClose() {
  if (almS) { clearInterval(almS.timer); clearInterval(almS.snd); almCamOff(); try { almS.wake && almS.wake.release(); } catch {} }
  almS = null; const b = document.getElementById('alarm'); if (b) b.hidden = true; document.body.classList.remove('almon');
  if (tab === 'profile') render();
}
// Targeta: el codi en blanc i negre (perquè la càmera el llegeixi bé) dins un marc de l'app
async function almCard() {
  await loadScript(QR_GEN);
  const q = qrcode(0, 'H'); q.addData(ALM_CODE); q.make();
  const n = q.getModuleCount(), W = 900, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#100f0e'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#c8402a'; x.fillRect(40, 40, W - 80, H - 80);
  x.fillStyle = '#f4ecdc'; x.fillRect(60, 60, W - 120, H - 120);
  x.fillStyle = '#100f0e'; x.textAlign = 'center';
  x.font = '900 150px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'; x.fillText('朝', W / 2, 250);
  const s = Math.floor(560 / (n + 8)), S_ = s * (n + 8), ox = Math.round((W - S_) / 2), oy = 330;
  x.fillStyle = '#fff'; x.fillRect(ox, oy, S_, S_); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(ox + (k + 4) * s, oy + (r + 4) * s, s, s);
  x.fillStyle = '#100f0e'; x.font = '800 54px system-ui,sans-serif'; x.fillText('CLIMB', W / 2, 1000);
  x.fillStyle = '#c8402a'; x.font = '600 34px system-ui,sans-serif'; x.fillText('Hangboard · 指', W / 2, 1060);
  return c;
}
async function almShowCard() {
  try { const c = await almCard(), im = document.getElementById('almcard'); if (im) im.src = c.toDataURL('image/png'); }
  catch { toast('Cal connexió per crear la targeta'); }
}
async function almSaveCard() {
  try { const c = await almCard(), a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'climb-targeta-alarma.png'; a.click(); }
  catch { toast('Cal connexió per crear la targeta'); }
}
// Dues alarmes al dia (l'entreno a casa es fa 2 cops). Cada una sona un cop al dia mentre estiguin activades,
// sempre que l'app sigui oberta (millor amb la pantalla de nit, que manté la pantalla encesa).
const alm = () => {
  const a = S.alarm || (S.alarm = {});
  if (!Array.isArray(a.list)) a.list = [{ time: a.time || '07:30', on: true }, { time: '13:30', on: false }];
  delete a.time;
  if (!a.done || a.done.date !== today()) a.done = { date: today(), k: [] };
  return a;
};
const almNext = () => {   // propera alarma activada: { k, at }
  const a = alm(), now = Date.now(); let best = null;
  a.list.forEach((x, k) => {
    if (!x.on) return;
    const [h, m] = x.time.split(':').map(Number), t = new Date(); t.setHours(h, m, 0, 0);
    if (t.getTime() <= now && a.done.k.includes(k)) t.setDate(t.getDate() + 1);
    if (!best || t < best.at) best = { k, at: t.getTime() };
  });
  return best;
};
const almLabel = () => { const a = S.alarm && Array.isArray(S.alarm.list) ? S.alarm.list.filter(x => x.on) : []; return S.alarm && S.alarm.armed && a.length ? a.map(x => x.time).join(' · ') : ''; };
function almSet(k, key, v) { const x = alm().list[k]; x[key] = key === 'on' ? !!v : (v || x.time); save(); }
function openAlarm() {
  const a = alm(); save();
  almS = { mode: 'set' };
  // Activades: les hores queden bloquejades; per canviar-les o desactivar-les cal escanejar la targeta
  const lock = !!a.armed;
  almBox(`<div class="almc"><div class="almh"><h2>${ic('home')}Alarmes</h2><button aria-label="Tancar" onclick="almClose()">${ic('x')}</button></div>
    ${a.list.map((x, k) => `<div class="almrow"><label class="almsw"><input type="checkbox" ${x.on ? 'checked' : ''} ${lock ? 'disabled' : ''} onchange="almSet(${k},'on',this.checked)"><i></i></label>
      <span>${k ? '2a' : '1a'}</span><input type="time" value="${x.time}" ${lock ? 'disabled' : ''} onchange="almSet(${k},'time',this.value)"></div>`).join('')}
    <div class="almcard"><img id="almcard" alt="Targeta per apagar l'alarma"></div>
    <p class="row"><button onclick="almSaveCard()">Descarregar targeta</button><button onclick="almIcs()">Avís al calendari</button></p>
    <p class="muted almtip">Imprimeix-la i posa-la al costat de la regleta. A la nit, deixa el mòbil carregant amb la pantalla de nit. L'avís al calendari et sona encara que el mòbil estigui bloquejat.</p>
    ${lock ? `<button class="primary" style="width:100%" onclick="almNight()">${ic('play')}Pantalla de nit</button>
      <button class="small" style="width:100%;margin-top:8px" onclick="almScan('unlock')">Canviar o desactivar (cal la targeta)</button>`
      : `<button class="primary" style="width:100%" onclick="almArm()">${ic('play')}Activar alarmes</button>
      <button class="small" style="width:100%;margin-top:8px" onclick="almTest()">Provar (sona d'aquí 10 s)</button>`}</div>`, 'set');
  almShowCard();
}
function almUnlocked() { alm().armed = false; save(); almCamOff(); openAlarm(); toast('Alarmes desactivades: ja les pots canviar'); }
// Còpia de seguretat: esdeveniments diaris al calendari del mòbil, amb avís a cada hora (sonen amb el mòbil bloquejat i l'app tancada)
function almIcs() {
  const on = alm().list.filter(x => x.on); if (!on.length) return toast('Cap alarma activada');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), d = today().replace(/-/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Climb//CA', 'CALSCALE:GREGORIAN'];
  on.forEach((x, k) => {
    const [h, m] = x.time.split(':');
    L.push('BEGIN:VEVENT', `UID:climb-alarma-${k}@climb.local`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${h}${m}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY',
      'SUMMARY:Hangboard · escaneja la targeta', 'URL:https://xenonmorph0-glitch.github.io/climb/', 'DESCRIPTION:https://xenonmorph0-glitch.github.io/climb/',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hangboard', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' })); a.download = 'climb-alarmes.ics'; a.click();
}
// El so només pot començar després d'un toc: si l'app s'obre sonant, el primer toc a qualsevol lloc l'engega
document.addEventListener('pointerdown', () => { if (almS && almS.mode === 'ring') audioOn(); }, true);
function almPrep() { audioOn(); loadScript(QR_READ).catch(() => {}); }   // so desbloquejat i lector carregat, per si després no hi ha connexió
function almArm() {
  const a = alm(), now = new Date(), hm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  a.list.forEach((x, k) => { if (x.time <= hm && !a.done.k.includes(k)) a.done.k.push(k); });   // les d'avui que ja han passat no sonen
  a.armed = true; save(); almPrep(); almNight(); }
function almTest() { almPrep(); almS = { mode: 'night', test: Date.now() + 10e3 }; almNight(true); }
// Pantalla de nit: negra, rellotge fosc, pantalla sempre encesa
async function almNight(keep) {
  if (!keep) almS = { mode: 'night' };
  almPrep();
  try { if ('wakeLock' in navigator) almS.wake = await navigator.wakeLock.request('screen'); } catch {}
  const nx = almS.test ? { at: almS.test } : almNext(), d = nx ? new Date(nx.at) : null;
  almBox(`<div class="almn"><b id="almclk"></b><p>${d ? `${ic('play')}${pad2(d.getHours())}:${pad2(d.getMinutes())}` : ''}</p>
    <button class="small" onclick="almClose()">Sortir</button></div>`, 'night');
  almTick();
}
// Cada segon: rellotge de la pantalla de nit i, si toca, fa sonar l'alarma (en qualsevol pantalla de l'app)
function almTick() {
  const n = new Date(), c = document.getElementById('almclk'); if (c) c.textContent = `${pad2(n.getHours())}:${pad2(n.getMinutes())}`;
  if (almS && (almS.mode === 'ring' || almS.mode === 'scan')) return;
  // Estava sonant i es va tancar l'app: en obrir-la torna a sonar fins que escanegis la targeta
  if (S.alarm && S.alarm.ringing != null) { if (almS) almClose(); almS = { mode: 'night', slot: S.alarm.ringing }; return almRingStart(); }
  if (almS && almS.test) { if (Date.now() >= almS.test) { almS.slot = -1; almRingStart(); } return; }
  if (!S.alarm || !S.alarm.armed) return;
  const a = alm(), nx = almNext();
  if (nx && Date.now() >= nx.at && !a.done.k.includes(nx.k)) {
    if (!almS || almS.mode === 'set') { if (almS) almClose(); almS = { mode: 'night' }; }
    almS.slot = nx.k; almRingStart();
  }
}
setInterval(almTick, 1000);
// Sona fort i no para fins que escanegis la targeta (no hi ha "posposar")
function almRingStart() {
  almS.mode = 'ring';
  if (almS.slot >= 0) { alm().ringing = almS.slot; save(); }   // si tanques l'app sonant, en tornar-la a obrir continua sonant
  const pat = () => { [0, .18, .36].forEach(t => beep(1320, 140, t, .9)); beep(880, 300, .62, .9); };
  pat(); almS.snd = setInterval(pat, 1300);
  almRingView();
}
function almRingView() {
  almS.mode = 'ring'; almCamOff();
  almBox(`<div class="almr"><span class="almk" lang="ja">朝</span><b id="almclk"></b>
    <button class="primary almscan" onclick="almScan()">${ic('play')}Escanejar la targeta</button></div>`, 'ring');
  almTick();
}
async function almScan(purpose = 'ring') {
  almS.mode = 'scan'; almS.purpose = purpose;
  const back = purpose === 'unlock' ? 'almCamOff();openAlarm()' : 'almRingView()';
  almBox(`<div class="almv"><video id="almvid" playsinline muted></video><i class="almaim"></i><p id="almmsg">Apunta a la targeta</p><button class="small almback" onclick="${back}">${ic('back')}</button></div>`, 'ring scan');
  try {
    await loadScript(QR_READ).catch(() => {});
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    almS.cam = st; const v = document.getElementById('almvid'); v.srcObject = st; await v.play();
    const det = 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const loop = async () => {
      if (!almS || almS.mode !== 'scan') return;
      let txt = null;
      try {
        if (det) { const r = await det.detect(v); txt = r[0] && r[0].rawValue; }
        else if (window.jsQR && v.videoWidth) {
          const w = 480, h = Math.round(v.videoHeight / v.videoWidth * w); cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h);
          const r = jsQR(cx.getImageData(0, 0, w, h).data, w, h); txt = r && r.data;
        }
      } catch {}
      if (txt === ALM_CODE) return purpose === 'unlock' ? almUnlocked() : almDone();
      if (txt) { const m = document.getElementById('almmsg'); if (m) m.textContent = 'Aquesta no és la teva targeta'; }
      setTimeout(loop, 150);
    };
    loop();
  } catch { const m = document.getElementById('almmsg'); if (m) m.textContent = 'Cal permetre la càmera'; setTimeout(() => { if (almS && almS.mode === 'scan') purpose === 'unlock' ? openAlarm() : almRingView(); }, 2500); }
}
function almCamOff() { if (almS && almS.cam) { almS.cam.getTracks().forEach(t => t.stop()); almS.cam = null; } }
// Apagada: directe al timer de l'hangboard
function almDone() {
  if (almS && almS.slot >= 0) { const a = alm(); if (!a.done.k.includes(almS.slot)) a.done.k.push(almS.slot); delete a.ringing; save(); }
  almClose(); toast('Som-hi!');
  if (!S.active) startHomeTimer(HANGBOARD_EX); else go('session');
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && almS && almS.mode !== 'set' && !almS.wake && 'wakeLock' in navigator) { try { almS.wake = await navigator.wakeLock.request('screen'); } catch {} }
  if (document.visibilityState === 'visible') almTick();
});

// ---------- Sessió d'un altre dia (per quan no la vas apuntar) ----------
let pastAsk = false;
function beginPast(d) {
  if (S.active || !d || d > today()) return;
  const color = gradeAt(gi(S.profile.maxGrade) - 1).split(' ')[0];
  S.active = { id: Date.now(), date: d, past: true, dur: 90, start: Date.now(), type: 'escalada', climbs: [], exercises: [], warmup: null, pick: { color, level: 'fàcil', style: 'bloc', result: 'flash' } };
  pastAsk = false; calOpen = null; save(); go('session');
}
function viewPastAsk() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  return pastAsk ? `<div class="card"><h2>Sessió d'un altre dia</h2><label>Dia</label>
    <input type="date" id="pastd" max="${today()}" value="${ymd(y)}">
    <p class="row" style="margin-top:12px"><button onclick="pastAsk=false;render()">Cancel·lar</button><button class="primary" onclick="beginPast($('pastd').value)">Continuar</button></p></div>`
    : `<button class="small pastbtn" onclick="pastAsk=true;render()">${ic('back')}Afegir una sessió d'un altre dia</button>`;
}
function addPlanItem(i, name) {
  name = (name || '').trim(); if (!name) return;
  const l = planDay(i), k = l.indexOf(name);
  if (k >= 0) l.splice(k, 1); else l.push(name);   // tocar-lo un altre cop el treu
  save(); render();
}
function addCatalog(i, g, k) { addPlanItem(i, PLAN_CATALOG[g][k]); }
function addCustom(i) { addPlanItem(i, $('plancustom').value); }
// Els exercicis del dia són xips: marcat = es manté. En tocar-lo es treu del pla però el xip es queda
// ratllat per poder tornar-lo a marcar (fins que canvies d'apartat).
let planOff = {};
function togglePlanChip(i, k) {
  const on = planDay(i), off = (planOff[i] = planOff[i] || []);
  if (k < on.length) off.push(on.splice(k, 1)[0]); else on.push(off.splice(k - on.length, 1)[0]);
  save(); render();
}
function askClearPlan(v) { planClearAsk = v; render(); }
function clearPlan() { S.plan = {}; planClearAsk = false; planAdd = -1; save(); render(); }

// ---------- Lesions: protocol de rehabilitació de politja ----------
// Mentre hi ha una lesió activa, el protocol surt a Pla i a Inici. Quan es completa l'última fase, la lesió
// s'esborra sola i es mostra un avís amb consells per no recaure. És orientatiu: no substitueix un fisioterapeuta.
const INJ_ZONES = ['A2', 'A3', 'A4'], INJ_FINGERS = ['Índex', 'Mig', 'Anular', 'Menut'], INJ_HANDS = ['dreta', 'esquerra'];
const REHAB = [
  { t: 'Calma', w: '1-2 setmanes',
    ex: ['Obrir i tancar la mà · 3×10, 3 cops al dia', 'Moure el dit: flexió i extensió · 3×10', 'Fred 10 min si hi ha inflor', 'Cardio i cames, sense agafar amb els dits'],
    avoid: ['Escalar', 'Penjar-se', 'Dominades', 'Agafar fort'],
    pass: ['Sense dolor en repòs', 'Sense inflor'] },
  { t: 'Mobilitat', w: '2-3 setmanes',
    ex: ['Massilla tova: flexió del dit · 3×12', 'Pilota tova: prémer 5 s · 10×', 'Canell i rotació externa amb goma · 3×12', 'Massatge suau · 2 min'],
    avoid: ['Escalar', 'Penjar-se', 'Crimp i pinça forta'],
    pass: ['Dolor ≤ 2/10 en prémer', 'Flexió completa sense dolor', 'Força gairebé igual que l\'altra mà'] },
  { t: 'Càrrega', w: '3-4 setmanes',
    ex: ['Massilla dura · 3×12', 'Penjades a mà oberta amb pes reduït · 5×10 s', 'Escalada fàcil, agafades grans, amb cinta · 20-30 min, 2×/setmana', 'Dominades amb agafades grans, sense crimp'],
    avoid: ['Full crimp', 'Blocs al límit', 'Campus', 'Regletes'],
    pass: ['30 min fàcils sense dolor (ni 24 h després)', 'Penjada de 10 s sense dolor'] },
  { t: 'Tornada', w: '3-4 setmanes',
    ex: ['Puja el nivell un 10% per setmana', 'Mitja crimp 20 mm: llast +5% per setmana', 'Escalfament complet cada sessió', 'Cinta en sessions de projecte'],
    avoid: ['Full crimp i límit fins a 2 setmanes sense dolor', 'Pujar la càrrega de cop'],
    pass: ['2 setmanes al teu nivell sense dolor', 'Mitja crimp sense dolor'] },
];
const REHAB_PREVENT = ['Escalfa sempre: dits, espatlles, colze', 'Càrrega: màxim +10% per setmana', '48 h entre sessions fortes de dits', 'Evita el full crimp amb dits freds o cansats', 'Primer dolor: para', 'Antagonistes 2-3×/setmana', 'Dorm bé'];
const phaseBar = n => `<div class="phases">${REHAB.map((_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div>`;
const HARD_FINGER = ['Hangboard a casa', 'Kilter board','Bloc límit', 'Campus', 'Suspensions màximes al llistó', 'Dits 5×10', 'Repeaters 7/3', 'Penjades a regleta 20 mm', '4×4'];
// Avantbraç sense càrrega de politja: no se senyala amb ⚠ encara que sigui del grup de dits
const FOREARM_OK = ['Wrist roller', 'Curl de canell invers', 'Curl de canell', 'Massilla per als dits'];
const injList = () => (S.injuries = S.injuries || []);
const injById = id => injList().find(j => j.id === id);
const injName = j => `${j.zone} · ${j.finger.toLowerCase()} ${j.hand}`;
// Exercicis del pla que poden carregar el dit lesionat (es marquen amb ⚠)
function injRisk(name) {
  return injList().some(j => j.phase <= 2 ? PLAN_CATALOG['Escalada'].concat(PLAN_CATALOG['Dits i antebraços'], PLAN_CATALOG['Esquena'], ['Hangboard a casa', 'Dominades a la barra de casa']).includes(name) && !FOREARM_OK.includes(name)
    : j.phase === 3 ? HARD_FINGER.includes(name) : false);
}
const exIcon = n => EXIMG[n] ? `<img class="exi" src="exercicis/${EXIMG[n]}" alt="" loading="lazy">` : '';
const exLabel = n => exIcon(n) + (injRisk(n) ? warnI() : '') + esc(n);
function injChecks(j) { if (!j.checks || j.checks.date !== today()) j.checks = { date: today(), set: [] }; return j.checks.set; }
const injPain = j => (j.pain && j.pain.date === today() ? j.pain.v : null);
let injAdd = false, injAsk = '';
function toggleInjAdd() { injAdd = !injAdd; render(); }
function addInjury() {
  injList().push({ id: Date.now(), zone: $('injzone').value, finger: $('injfinger').value, hand: $('injhand').value, start: today(), phase: 1, phaseStart: today(), pain: null, checks: null });
  injAdd = false; S.injNotice = null; save(); render();
}
function askInj(v) { injAsk = v; render(); }
function injStep(id, d) {
  const j = injById(id); if (!j) return;
  injAsk = '';
  if (j.phase + d > REHAB.length) return finishInjury(id);
  j.phase = Math.max(1, j.phase + d); j.phaseStart = today(); j.checks = null; save(); render();
}
function finishInjury(id) {
  const j = injById(id); if (!j) return;
  S.injuries = injList().filter(x => x.id !== id);
  S.injNotice = { name: injName(j), date: today() };
  injAsk = ''; save(); render();
}
function delInjury(id) { S.injuries = injList().filter(x => x.id !== id); injAsk = ''; save(); render(); }
function dismissInjNotice() { S.injNotice = null; save(); render(); }
function setInjPain(id, v) { injById(id).pain = { date: today(), v }; save(); render(); }
function toggleInjEx(id, k) {
  const s = injChecks(injById(id)), i = s.indexOf(k);
  if (i >= 0) s.splice(i, 1); else s.push(k);
  save(); render();
}
// Targeta de rehabilitació a la pestanya Pla: exercicis d'avui, dolor i què evitar
function viewRehab() {
  return injList().map(j => {
    const ph = REHAB[j.phase - 1], done = injChecks(j), p = injPain(j);
    return `<div class="card rehab"><h2>Rehab · ${injName(j)}</h2>
    ${phaseBar(j.phase)}
    <p class="muted" style="margin:8px 0">Fase ${j.phase}/${REHAB.length} · ${ph.t}</p>
    <ul class="list">${ph.ex.map((e, k) => `<li class="gymrow"><button class="check ${done.includes(k) ? 'on' : ''}" aria-label="Fet" onclick="toggleInjEx(${j.id},${k})">${done.includes(k) ? ic('check') : ''}</button><span style="flex:1">${e}</span></li>`).join('')}</ul>
    <label>Dolor avui (0-10)</label>
    <div class="scale" style="grid-template-columns:repeat(11,1fr);gap:3px">${[...Array(11)].map((_, v) => `<button style="font-size:13px" class="${p === v ? 'on' : ''}" onclick="setInjPain(${j.id},${v})">${v}</button>`).join('')}</div>
    ${p !== null && p >= 4 ? `<p><span class="tag bad">Dolor alt</span> <span class="muted">Avui sense càrrega al dit</span></p>` : ''}
    <p class="muted" style="margin:10px 0 4px">Evita ara</p><div class="chips">${ph.avoid.map(a => `<span class="tag bad">${a}</span>`).join('')}</div>
    <p class="muted" style="margin:10px 0 0">${warnI()}= carrega el dit</p></div>`;
  }).join('');
}
// Apartat Lesions del Perfil: afegir, veure la fase, passar de fase i acabar
function viewInjuries() {
  const l = injList(), n = S.injNotice;
  const sel = (id, arr, def) => `<select id="${id}">${arr.map(v => `<option ${v === def ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  const form = `<div class="row"><div><label>Politja</label>${sel('injzone', INJ_ZONES, 'A4')}</div>
    <div><label>Dit</label>${sel('injfinger', INJ_FINGERS, 'Anular')}</div><div><label>Mà</label>${sel('injhand', INJ_HANDS, 'dreta')}</div></div>
    <p class="row"><button onclick="toggleInjAdd()">Cancel·lar</button><button class="primary" onclick="addInjury()">Començar</button></p>`;
  return `<div class="card"><h2>Lesions</h2>
    ${n ? `<div class="stat" style="text-align:left;margin-bottom:10px"><b style="font-size:16px">Rehab completada${ic('check')}</b>
      <p class="muted" style="margin:4px 0">${esc(n.name)} · per no recaure:</p>
      <ul style="margin:0 0 8px;padding-left:18px">${REHAB_PREVENT.map(t => `<li>${t}</li>`).join('')}</ul>
      <button class="small" onclick="dismissInjNotice()">Entesos</button></div>` : ''}
    ${l.map(j => {
      const ph = REHAB[j.phase - 1], last = j.phase === REHAB.length, days = Math.max(0, Math.floor(daysAgo(j.phaseStart)));
      return `<div class="stat" style="text-align:left;margin-bottom:10px"><b style="font-size:16px">${injName(j)}</b>
        ${phaseBar(j.phase)}
        <p class="muted" style="margin:6px 0">Fase ${j.phase}/${REHAB.length} · ${ph.t} · ${ph.w} · dia ${days + 1}</p>
        <p class="muted" style="margin:6px 0 2px">Per avançar:</p>
        <ul style="margin:0 0 8px;padding-left:18px">${ph.pass.map(t => `<li>${t}</li>`).join('')}</ul>
        ${injAsk === 'f' + j.id
          ? `<p>Recuperat? S'esborrarà del pla.</p><p class="row"><button onclick="askInj('')">Cancel·lar</button><button class="primary" onclick="injStep(${j.id},1)">Sí, acabar</button></p>`
          : injAsk === 'd' + j.id
            ? `<p>Esborrar lesió?</p><p class="row"><button onclick="askInj('')">Cancel·lar</button><button class="primary" style="background:var(--bad)" onclick="delInjury(${j.id})">Esborrar</button></p>`
            : `<p class="row">${j.phase > 1 ? `<button onclick="injStep(${j.id},-1)">${ic('back')}Anterior</button>` : ''}
              <button class="primary" onclick="${last ? `askInj('f${j.id}')` : `injStep(${j.id},1)`}">${last ? 'Finalitzar' : 'Següent' + ic('next')}</button></p>
              <p style="margin:0"><button class="danger small" onclick="askInj('d${j.id}')">Esborrar lesió</button></p>`}
      </div>`;
    }).join('')}
    ${injAdd || !l.length ? (injAdd ? form : `<button class="primary" style="width:100%" onclick="toggleInjAdd()">+ Afegir lesió de politja</button>`)
      : `<button class="small" onclick="toggleInjAdd()">+ Altra lesió</button>`}
  </div>`;
}

// Punts febles: només una llista per apuntar-los, no afecta cap càlcul ni el pla.
const weaks = () => (S.weak = S.weak || []);
let weakAsk = -1;
function addWeak() {
  const t = $('weaktxt').value.trim(); if (!t) return $('weaktxt').focus();
  weaks().push({ date: today(), text: t.slice(0, 80) }); save(); render();
}
function askDelWeak(i) { weakAsk = i; render(); }
function delWeak(i) { weaks().splice(i, 1); weakAsk = -1; save(); render(); }
function viewWeak() {
  const l = weaks();
  return `<div class="card"><h2>Punts febles</h2>
    <p class="muted" style="margin:0 0 8px">Només un apunt: no afecta el pla</p>
    <div class="row"><input id="weaktxt" placeholder="Ex. peus en desploms" maxlength="80" onkeydown="if(event.key==='Enter')addWeak()"><button class="small" style="flex:none" onclick="addWeak()">Afegir</button></div>
    ${l.length ? `<ul class="list presets" style="margin-top:8px">${l.map((w, i) => `<li><span>${esc(w.text)}<br><span class="muted">${dmy(w.date)}</span></span>
      ${weakAsk === i
        ? `<span class="pre"><button class="small" onclick="askDelWeak(-1)">Cancel·lar</button><button class="small sure" onclick="delWeak(${i})">Esborrar</button></span>`
        : `<span class="pre"><button class="small danger" aria-label="Esborrar" onclick="askDelWeak(${i})">${ic('x')}</button></span>`}</li>`).join('')}</ul>` : ''}
  </div>`;
}

function viewPlan() {
  const todayIdx = (new Date().getDay() + 6) % 7;
  const empty = !DAY_NAMES.some((_, i) => planDay(i).length);
  const picker = i => {
    const sel = planDay(i), all = Object.values(PLAN_CATALOG).flat(), custom = sel.filter(x => !all.includes(x));
    const tabs = [...Object.keys(PLAN_CATALOG), 'Altre'], g = tabs.includes(planGroup) ? planGroup : tabs[0];
    const cnt = t => t === 'Altre' ? custom.length : sel.filter(x => PLAN_CATALOG[t].includes(x)).length;
    const body = g === 'Altre'
      ? `${custom.length ? `<div class="chips">${custom.map(x => `<button class="chip on" data-n="${esc(x)}" onclick="addPlanItem(${i},this.dataset.n)">${esc(x)}</button>`).join('')}</div>` : ''}
        <div class="row" style="margin-top:10px"><input id="plancustom" placeholder="Escriu un exercici…" maxlength="60" onkeydown="if(event.key==='Enter')addCustom(${i})"><button class="small" style="flex:none" onclick="addCustom(${i})">Afegir</button></div>`
      : `<div class="chips">${PLAN_CATALOG[g].map((x, k) => `<button class="chip ${sel.includes(x) ? 'on' : ''}" onclick="addCatalog(${i},'${g}',${k})">${exIcon(x)}${esc(x)}</button>`).join('')}</div>`;
    return `<div class="picker">
      <div class="gtabs" onscroll="planTabX=this.scrollLeft">${tabs.map(t => `<button class="gtab ${t === g ? 'on' : ''}" onclick="setPlanGroup('${t}')">${t === 'A casa' ? ic('home') : ''}${t}${cnt(t) ? `<i>${cnt(t)}</i>` : ''}</button>`).join('')}</div>
      ${body}
      <button class="primary" style="width:100%;margin-top:14px" onclick="closePlanAdd()">${sel.length ? `Fet · ${sel.length} ${sel.length === 1 ? 'exercici' : 'exercicis'}` : 'Fet'}</button></div>`;
  };
  return `
  ${viewRehab()}
  ${DAY_NAMES.map((name, i) => {
    const list = planDay(i);
    return `<div class="card day ${list.length ? '' : 'rest'}" ${i === todayIdx ? 'style="border-color:var(--warn)"' : ''}>
    <span class="wd" lang="ja">${'月火水木金土日'[i]}</span><b>${name}</b>${list.length ? '' : '<span class="muted dsc">Descans</span>'}
    ${planAdd === i ? picker(i) : (() => {
      // L'entreno diari i el de casa surten separats; els índexs es mantenen per poder marcar/desmarcar
      const all = [...list, ...(planOff[i] || [])].map((x, k) => ({ x, k }));
      const chips = arr => `<div class="chips planchips">${arr.map(({ x, k }) => `<button class="chip ${k < list.length ? 'on' : ''}" onclick="togglePlanChip(${i},${k})">${exLabel(x)}</button>`).join('')}</div>`;
      const main = all.filter(o => !isHomeEx(o.x)), home = all.filter(o => isHomeEx(o.x));
      return (main.length ? `<p class="sect">Entreno diari</p>${chips(main)}` : '') + (home.length ? `<p class="sect home${main.length ? '' : ' solo'}">${ic('home')}Entreno a casa</p>${chips(home)}` : '');
    })()}
    ${planAdd === i ? '' : `<div class="row addrow"><button class="small" onclick="openPlanAdd(${i})">+ Afegir</button><button class="small" onclick="openPlanAdd(${i},'A casa')">${ic('home')}A casa</button></div>`}
  </div>`; }).join('')}
  ${empty ? '' : planClearAsk
    ? `<div class="card"><p>Esborrar tot el pla?</p><div class="row"><button onclick="askClearPlan(false)">Cancel·lar</button><button class="primary" style="background:var(--bad)" onclick="clearPlan()">Esborrar tot</button></div></div>`
    : `<p><button class="danger" onclick="askClearPlan(true)">Esborrar tot el pla</button></p>`}
  ${viewWeak()}`;
}// ---------- Perfil ----------
// Apartats amagats de moment (el codi segueix): lesions, Garmin, força de dits, pes, son i recuperació, recordatoris.
// Per tornar-los, posa PROFILE_EXTRA = true.
const PROFILE_EXTRA = false;
// El perfil s'edita sobre un esborrany (pd) i es desa amb "Desar"; en sortir de la pestanya es descarta
let pd = null;
const pdraft = () => pd || (pd = Object.assign({ name: '', gym: '', since: '' }, S.profile));
function pdSet(k, v) { pdraft()[k] = v; render(); }
function pdGrade(color, level) { const [c, l] = pdraft().maxGrade.split(' '); pdSet('maxGrade', `${color || c} ${level || l}`); }
// Roda d'ajustos (estil tinta: engranatge de 8 dents) per entrar a editar el perfil
const COG = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><path fill-rule="evenodd" d="M12 4.6a7.4 7.4 0 1 1 0 14.8 7.4 7.4 0 0 1 0-14.8zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/>'
  + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="10.4" y="1.8" width="3.2" height="5" rx="1.6" transform="rotate(${a} 12 12)"/>`).join('') + '</g></svg>';
let profEdit = false;
function profEditOpen() { pd = null; profEdit = true; render(); window.scrollTo(0, 0); }
function profEditClose() { pd = null; profEdit = false; render(); }
function viewProfile() {
  if (!profEdit) return viewProfileSummary();
  const p = pdraft(), [col, lvl] = p.maxGrade.split(' '), yr = new Date().getFullYear();
  const goals = { bloc: 'Bloc', via: 'Via', mix: 'Mixt' };
  return `
  <div class="card namecard">
    <h2>El teu nom</h2>
    <input class="namein" value="${esc(p.name)}" maxlength="24" placeholder="Com et dius?" autocomplete="off" oninput="pdraft().name=this.value">
  </div>
  <div class="card">
    <h2>Sobre tu</h2>
    <label style="margin-top:0">El meu roco</label><input value="${esc(p.gym)}" maxlength="40" placeholder="On escales normalment" autocomplete="off" oninput="pdraft().gym=this.value">
    <label>Escalo des de</label><input type="number" inputmode="numeric" min="1980" max="${yr}" placeholder="Any" value="${esc(p.since)}" oninput="pdraft().since=this.value">
  </div>
  <div class="card">
    <h2>El meu nivell</h2>
    <div class="colors">${Object.entries(COLORS).map(([c, hex]) => `<button class="swatch ${col === c ? 'on' : ''}" style="--c:${hex}" aria-label="${c}" title="${c}" onclick="pdGrade('${c}')"></button>`).join('')}</div>
    <div class="lvl">${LEVELS.map(l => `<button class="${lvl === l ? 'on' : ''}" onclick="pdGrade('','${l}')">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div>
    <div class="gradebadge" style="--c:${COLORS[col]}"><i></i><b>${p.maxGrade}</b></div>
  </div>
  <div class="card">
    <h2>El meu objectiu</h2>
    <div class="tiles three">${Object.entries(goals).map(([k, n]) => `<button class="${p.goal === k ? 'on' : ''}" onclick="pdSet('goal','${k}')">${ic(k)}<span>${n}</span></button>`).join('')}</div>
    <label>Dies per setmana</label>
    <div class="seg days">${[2, 3, 4, 5, 6].map(n => `<button class="${+p.days === n ? 'on' : ''}" onclick="pdSet('days',${n})">${n}</button>`).join('')}</div>
    <label>Inici del cicle</label><input id="pstart" type="date" value="${p.start}" onchange="pdraft().start=this.value">
  </div>
  <div class="row" style="margin-bottom:12px"><button onclick="profEditClose()">Cancel·lar</button><button class="primary" onclick="saveProfile()">Desar</button></div>`;
}
// Vista del perfil: tot junt, de lectura; la roda d'ajustos del banner porta a l'edició
function viewProfileSummary() {
  const p = S.profile, [col] = (p.maxGrade || 'Lila fàcil').split(' '), yr = new Date().getFullYear(), n = p.since ? yr - +p.since : 0;
  const row = (k, v) => `<div class="pf-row"><span>${k}</span><b>${v}</b></div>`;
  const goal = { bloc: 'Bloc', via: 'Via', mix: 'Mixt' }[p.goal] || '';
  const dots = `<span class="pf-days" aria-label="${p.days} dies">${[...Array(7)].map((_, i) => `<i class="${i < p.days ? 'on' : ''}"></i>`).join('')}</span>`;
  const sd = p.start ? p.start.split('-').reverse().join('/') : '—';
  return `
  <div class="card pf">
    <div class="cardhead"><h2>El meu perfil</h2><button class="cog" aria-label="Ajustos del perfil" title="Ajustos" onclick="profEditOpen()">${COG}</button></div>
    ${p.name ? '' :`<p class="muted pf-hint">Toca la roda d'ajustos ${COG.replace('<svg', '<svg class="inl"')} per posar-hi el teu nom.</p>`}
    ${row('Nom', p.name ? esc(p.name) : '<em>—</em>')}
    <div class="pf-row"><span>Esfera</span><b>${gName() ? `${orbHtml(gs().eq, 28, 'live')}${esc(gName())}` : '<em>—</em>'}<button class="small" aria-label="Triar esfera" onclick="gachaColl()">${ic('right')}</button></b></div>
    <div class="pf-row"><span>Alarma</span><b>${almLabel() ? esc(almLabel()) : '<em>—</em>'}<button class="small" aria-label="Alarma del matí" onclick="openAlarm()">${ic('right')}</button></b></div>
    ${row('Nivell', `<i class="pf-dot" style="--c:${COLORS[col] || '#888'}"></i>${esc(p.maxGrade)}`)}
    ${row('Objectiu', `${ic(p.goal)}${goal}`)}
    ${row('Dies per setmana', `${dots}${p.days}`)}
    ${row('Escalo des de', p.since ? `${esc(p.since)}${n > 0 ? ` <small>(${n} ${n === 1 ? 'any' : 'anys'})</small>` : ''}` : '<em>—</em>')}
    ${row('El meu roco', p.gym ? esc(p.gym) : '<em>—</em>')}
    ${row('Inici del cicle', sd)}
  </div>
  ${PROFILE_EXTRA ? viewInjuries() + viewGarmin() + viewFingers() + viewWeight() + viewRecovery() + viewRemind() : ''}
  ${viewInstall()}
  <div class="card">
    <h2>Dades</h2>
    <p class="muted">Es desa només al mòbil</p>
    <div class="row"><button onclick="exportData()">Exportar</button>
      <button onclick="$('imp').click()">Importar</button></div>
    <input id="imp" type="file" accept=".json" style="display:none" onchange="importData(this.files[0])">
  </div>`;
}
// ---------- Gacha d'esferes ----------
// 100 esferes, cada una diferent. La probabilitat baixa de forma geomètrica i es calcula perquè l'última sigui exactament
// 1 entre 10.000.000. Com més rara, més espectacular: brillantor, aures, anells, raigs, estels, nuclis i ones.
// Tirades: 10 per sessió desada + 1 gratuïta al dia.
const GORBS = ["Fang", "Cendra", "Argila",
  "Menta", "Oliva", "Safrà", "Terrissa", "Marfil", "Cirera", "Lavanda", "Atzur", "Corall", "Mel", "Sorra", "Prada", "Heura", "Boira", "Salvia", "Tardor",
  "Jade", "Ònix", "Ambre", "Turquesa", "Granat", "Topazi", "Peridot", "Obsidiana", "Quars", "Lapislàtzuli", "Citrí", "Maragda", "Safir", "Rubí", "Ametista", "Perla",
  "Aurora", "Eclipsi", "Tempesta", "Brasa", "Gel", "Magma", "Aigua Viva", "Fulgor", "Llamp", "Nebulosa", "Tramuntana", "Mistral", "Aiguamarina", "Crepuscle", "Nit de Lluna", "Foc Follet", "Glaç Etern", "Orquídia", "Ventijol", "Boira de Mar", "Sirena", "Cometa", "Pluja d'Estels", "Reflex d'Or",
  "Fènix", "Drac", "Kraken", "Unicorn", "Hidra", "Grifó", "Leviatan", "Behemot", "Pegàs", "Quimera", "Basilisc", "Salamandra", "Cèrber", "Roc", "Minotaure", "Colós",
  "Ragnarok", "Valhalla", "Olimp", "Avalon", "Atlàntida", "Shangri-La", "Eldorado", "Yggdrasil",
  "Gràcia", "Nirvana", "Arcàngel", "Epifania", "Oracle", "Revelació", "Sagrament", "Albada Divina",
  "Supernova", "Púlsar", "Quàsar", "Via Làctia", "Horitzó d'Esdeveniments",
  "Big Bang", "Caos", "Origen",
  "L'Esfera del Tot"];
const G_LAST = 1e-6;   // probabilitat de l'esfera més rara: 1 entre 1.000.000
// Probabilitat de cada esfera: p_i ∝ r^i, amb r triat (per bisecció) perquè p_última = G_LAST
const GP = (() => {
  const n = GORBS.length, last = r => (r ** (n - 1)) * (1 - r) / (1 - r ** n);
  let lo = .5, hi = .99999;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (last(m) > G_LAST) hi = m; else lo = m; }
  const r = (lo + hi) / 2, w = GORBS.map((_, i) => r ** i), s = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / s);
})();
const gOdds = i => Math.round(1 / GP[i]);
const gFmt = n => n.toLocaleString('ca-ES');
const G_BEST = GORBS.length - 1;   // la millor esfera (1/1.000.000)
// Categories de raresa (nom, "1 entre N" màxim, color). L'última és només per a la millor esfera, 1/1.000.000.
const G_TIERS = [['comú', 10, '#9b9488'], ['poc comú', 100, '#4caf7d'], ['rar', 1000, '#4f8fd6'], ['èpic', 10000, '#a46ad6'], ['llegendari', 50000, '#f2c14e'],
  ['mític', 150000, '#f0684c'], ['diví', 350000, '#ff7eb6'], ['còsmic', 650000, '#4fe0e6'], ['primordial', 950000, '#e8e6ff'], ['únic', Infinity, '#ffffff']];
const gTier = i => G_TIERS.find(t => gOdds(i) <= t[1]);
const gTi = i => G_TIERS.indexOf(gTier(i));

// ---- Setmana del gacha (dilluns a diumenge) ----
// Cada setmana la col·lecció i les tirades comencen de zero; la col·lecció de la setmana passada queda al registre (g.hist).
// Tirades de la setmana: per cada dia que obres l'app, per cada sessió i per cada via d'aquesta setmana, i els premis (hangboard).
// Barra de sort = dies complets de la setmana (has entrat i, si el pla d'aquell dia tenia alguna cosa, has desat una sessió).
// Amb els 7 dies complets, la següent tirada és la millor esfera segur (un cop per setmana).
const gWk = (d = new Date()) => ymd(mondayOf(d));
const gWkDays = wk => { const [y, m, d] = wk.split('-').map(Number); return [...Array(7)].map((_, k) => ymd(new Date(y, m - 1, d + k))); };
const gDayDone = (g, day, k) => !!g.days[day] && ((S.plan && S.plan[k] && S.plan[k].length ? (S.sessions.some(s => s.date === day) || homeLog().some(h => h.date === day)) : true));
const gDoneDays = g => gWkDays(g.wk).filter((d, k) => gDayDone(g, d, k)).length;
let gSaveQ = 0;
function gRollover(g) {
  const wk = gWk();
  if (g.wk === wk) return;
  if (g.wk || Object.keys(g.own).length) {
    // Si la setmana passada es va completar i no es va cobrar la millor, es dona igualment
    if (g.wk && !g.claimed && gDoneDays(g) === 7) { g.own[G_BEST] = (g.own[G_BEST] || 0) + 1; g.claimed = true; }
    if (Object.keys(g.own).length) g.hist.unshift({ wk: g.wk || '', own: g.own, pulls: g.wpulls || 0, full: !!g.claimed });
  }
  g.wk = wk; g.own = {}; g.wspent = 0; g.wbonus = 0; g.wpulls = 0; g.days = {}; g.claimed = false;
  gSaveQ = 1;
}
// Sempre el mateix objecte (si no, els canvis fets sobre una còpia es perdrien)
const gs = () => {
  const g = S.gacha || (S.gacha = {});
  if (typeof g.dday !== 'string') g.dday = '';   // dia del recompte de tirades (per a la sort)
  if (typeof g.dpulls !== 'number') g.dpulls = 0;
  if (!g.own || typeof g.own !== 'object') g.own = {};
  if (typeof g.eq !== 'number') g.eq = -1;
  if (typeof g.pulls !== 'number') g.pulls = 0;
  if (!Array.isArray(g.hist)) g.hist = [];
  if (!g.days || typeof g.days !== 'object') g.days = {};
  if (typeof g.wspent !== 'number') g.wspent = 0;
  if (typeof g.wbonus !== 'number') g.wbonus = 0;   // premis de la setmana (ex. acabar l'hangboard)
  if (typeof g.wk !== 'string') g.wk = '';
  gRollover(g);
  if (!g.days[today()]) { g.days[today()] = 1; gSaveQ = 1; }   // has entrat avui
  if (gSaveQ) { gSaveQ = 0; setTimeout(save, 0); }
  return g;
};
const gDev = () => !!window.DEV_UNLIMITED;   // només el posa dev.js (localhost): tirades il·limitades per provar
// Tirades de la setmana: G_LOGIN per dia que entres, G_SESS per sessió, G_VIA per via i els extres per color de via
const G_LOGIN = 30, G_SESS = 50, G_VIA = 5, G_CLIMB = { 'Marró': 10, Vermell: 30, Blanc: 100 };
function gWeekEarned() {
  const g = gs(), days = gWkDays(g.wk);
  return Object.keys(g.days).filter(d => days.includes(d)).length * G_LOGIN + g.wbonus
    + homeLog().filter(h => h.date >= days[0] && h.date <= days[6]).length * G_HOME
    + S.sessions.filter(s => s.date >= days[0] && s.date <= days[6]).reduce((a, s) =>
      a + G_SESS + (s.climbs || []).reduce((b, c) => b + G_VIA + (G_CLIMB[String(c.grade || '').split(' ')[0]] || 0), 0), 0);
}
const gTokens = () => Math.max(0, gWeekEarned() - gs().wspent);
const gPityF = () => gDoneDays(gs()) / 7;
const gBestReady = () => { const g = gs(); return !g.claimed && gDoneDays(g) === 7; };
// Mentre la barra s'omple, cada tirada té una mica més de probabilitat de sortir de les categories altes (diví o més)
const G_SPECIAL = 6, G_SPEC_MAX = .03;
const G_SPEC_IDS = GORBS.map((_, i) => i).filter(i => gTi(i) >= G_SPECIAL), G_SPEC_TOT = G_SPEC_IDS.reduce((a, i) => a + GP[i], 0);
function gRollSpecial() { let u = gRand() * G_SPEC_TOT, c = 0; for (const i of G_SPEC_IDS) { c += GP[i]; if (u < c) return i; } return G_SPEC_IDS[0]; }
const G_DAILY = 10;   // les primeres tirades del dia tenen sort extra
const G_LUCK = .01;   // 1 % de sort: cada una té un 1 % de repetir la tirada i quedar-se la més rara
const gAvail = () => gTokens();
const gCan = () => gDev() || gAvail() > 0;
const gOwned = () => Object.keys(gs().own).length;
function gRand() { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2097152 + (a[1] >>> 11)) / 9007199254740992; }   // 53 bits
// Probabilitat real de tirada: totes les esferes de rar cap amunt surten el doble del que diu el seu "1 entre N"
// (els números mostrats no canvien). El que guanyen ho perden, en proporció, les comunes i poc comunes.
const G_BOOST = 2;
const GPR = (() => {
  const hi = GP.map((p, i) => gTi(i) >= 2), H = GP.reduce((a, p, i) => a + (hi[i] ? p : 0), 0), k = (1 - H * G_BOOST) / (1 - H);
  return GP.map((p, i) => hi[i] ? p * G_BOOST : p * k);
})();
function gRoll(u = gRand()) { let c = 0; for (let i = 0; i < GPR.length; i++) { c += GPR[i]; if (u < c) return i; } return 0; }
const gName = () => { const e = gs().eq; return e >= 0 ? GORBS[e] : ''; };
// Tirades: ×1 o ×10. El resultat es desa de seguida però no es mostra fins al final de la cinemàtica.
const gCan10 = () => gDev() || gAvail() >= 10;
function gachaPull(forceI) { gachaMulti(1, forceI); }
function gachaPull10() { gachaMulti(10); }
function gachaMulti(n, forceI) {
  const g = gs(), dev = gDev();
  if (!dev && gAvail() < n) { toast(n > 1 ? `Et falten tirades (${gAvail()}/${n})` : 'Sense tirades'); return; }
  const res = [];
  for (let k = 0; k < n; k++) {
    if (!dev) g.wspent++;
    if (g.dday !== today()) { g.dday = today(); g.dpulls = 0; }
    const forced = k === 0 && forceI != null;
    let i;
    if (forced) i = forceI;
    else if (gBestReady()) { i = G_BEST; g.claimed = true; }   // setmana completa: la millor, segur
    else {
      i = gRand() < G_SPEC_MAX * gPityF() ** 2 ? gRollSpecial() : gRoll();
      if (g.dpulls < G_DAILY && gRand() < G_LUCK) { const j = gRoll(); if (j > i) i = j; }
    }
    g.dpulls++;
    res.push({ i, isNew: !g.own[i] }); g.own[i] = (g.own[i] || 0) + 1; g.pulls++; g.wpulls = (g.wpulls || 0) + 1;
  }
  save(); gWishStart(res);
  if (tab === 'home') render();
}
// Fons del perfil: si l'esfera posada és divina o més rara, el fons de la pestanya Perfil agafa vida
function profileFx() {
  let f = document.getElementById('pfx');
  const e = gs().eq, on = tab === 'profile' && e >= 0 && gTi(e) >= 6;
  if (!on) { if (f) f.remove(); document.body.classList.remove('pfx-on'); return; }
  if (f && f.dataset.k === String(e)) return;
  if (f) f.remove();
  const ti = gTi(e), h1 = (e * 47 + ti * 23) % 360, h2 = (h1 + 35 + (e % 5) * 28) % 360;
  f = document.createElement('div'); f.id = 'pfx'; f.dataset.k = e; f.className = 'pfx t' + ti; f.setAttribute('aria-hidden', 'true'); f.style.cssText = `--h1:${h1};--h2:${h2}`;
  f.innerHTML = '<i class="pf-glow"></i><i class="pf-rays"></i>' + (ti >= 7 ? '<i class="pf-neb"></i><i class="pf-stars"></i>' : '') + (ti >= 8 ? '<i class="pf-wave"></i><i class="pf-wave w2"></i>' : '');
  document.body.appendChild(f); document.body.classList.add('pfx-on');
}
const ORB_GLYPHS ='火水木金土風雷氷光闇星月日龍鳳花雪夢心力命';   // símbol gravat dins de les esferes (a partir de "rar")
// Una esfera: color propi (tonalitat segons el número) i capes d'efectes que s'acumulen amb la raresa.
// mode 'live' = animada; 'still' = fixa (llistes). 'locked' = silueta d'una esfera que encara no tens.
function orbHtml(i, size = 64, mode = 'still') {
  if (mode === 'locked') return `<span class="orb locked" style="--s:${size}px" aria-hidden="true"><i class="sph"></i></span>`;
  const t = gTi(i), h1 = (i * 47 + t * 23) % 360, h2 = (h1 + 35 + (i % 5) * 28) % 360, pat = i % 4;
  const sat = [30, 52, 68, 78, 86, 92, 94, 96, 100, 100][t];
  const rings = (t >= 4) + (t >= 5) + (t >= 7), live = mode === 'live', big = live && size >= 100;
  const glyph = ORB_GLYPHS[(i * 7 + t * 3) % ORB_GLYPHS.length], kind = ['ember', 'snow', 'bubble', 'spark'][i % 4];
  const moons = (t >= 4) + (t >= 6) + (t >= 8);
  let x = '';
  if (big) x += '<i class="flr"></i>';
  if (t >= 3) x += '<i class="aura"></i>';
  if (t >= 6) x += '<i class="rays"></i>';
  x += `<i class="sph p${pat}">${t >= 2 ? `<i class="gly">${glyph}</i>` : ''}${t >= 7 ? '<i class="stars"></i>' : ''}${t >= 8 ? '<i class="core"></i>' : ''}</i>`;
  for (let k = 0; k < rings; k++) x += `<i class="ring r${k}"></i>`;
  if (live) for (let k = 0; k < moons; k++) x += `<i class="moon m${k}"></i>`;
  if (live && t >= 3) x += `<i class="pt ${kind}"></i>`;
  if (t >= 5) x += '<i class="spk"></i>';
  if (live && t >= 5) x += '<i class="flare"></i>';
  if (t >= 8) x += '<i class="wave"></i>';
  return `<span class="orb t${t} ${mode}${t === 9 ? ' rb' : ''}" style="--s:${size}px;--h1:${h1};--h2:${h2};--sat:${sat}%" aria-hidden="true">${x}</span>`;
}
// Barra de sort (sense text): 7 trossos, un per dia de la setmana; ple = la millor esfera assegurada a la pròxima tirada
function gLuckBar() {
  const g = gs(), days = gWkDays(g.wk), t = today(), n = gDoneDays(g), ready = gBestReady();
  const seg = days.map((d, k) => `<i class="${gDayDone(g, d, k) ? 'on' : ''} ${d === t ? 'td' : ''}"></i>`).join('');
  return `<div class="gluck wk ${ready ? 'hot' : ''} ${g.claimed ? 'got' : ''}" role="img" aria-label="Sort ${n} de 7 dies">${seg}</div>`;
}
// Registre: la millor esfera i el total de cada setmana passada
function gHistHtml() {
  const h = gs().hist; if (!h.length) return '';
  const fmtWk = wk => { if (!wk) return 'Abans'; const [y, m, d] = wk.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short' }); };
  return `<h3 class="gtg ghh">${ic('star')}Setmanes<small>${h.length}</small></h3><div class="ghist">${h.map(w => {
    const ids = Object.keys(w.own).map(Number), b = Math.max(...ids), t = gTier(b);
    return `<div class="ghw" style="--tc:${t[2]}">${orbHtml(b, 40, 'still')}<span><b>${esc(GORBS[b])}</b><small>${fmtWk(w.wk)} · ${t[0]}</small></span><em>${ids.length}<small>/${GORBS.length}</small></em></div>`;
  }).join('')}</div>`;
}
function viewGacha() {
  const n = gOwned(), dev = gDev(), pct = Math.round(n / GORBS.length * 100);
  return `<div class="card gacha">
    <i class="gglow" aria-hidden="true"></i>
    <div class="cardhead"><h2>Gacha d'esferes</h2><span class="gkan" lang="ja" aria-hidden="true">運</span></div>
    <div class="gside">
      <div class="gcover"><img src="art/gacha.png" alt="" loading="lazy"></div>
      <div class="gtxt"><div class="gtok"><b>${dev ? '∞' : gAvail()}</b><span>tirades</span></div>${gLuckBar()}</div></div>
    <div class="gbtns"><button class="primary gten" onclick="gachaPull10()" ${gCan10() ? '' : 'disabled'}>${ic('play')}Tirar ×10</button><button class="gone" onclick="gachaPull()" ${gCan() ? '' : 'disabled'}>×1</button></div>
    <button class="gcollbtn" onclick="gachaColl()" aria-label="Col·lecció ${n} de ${GORBS.length}"><span>Col·lecció</span><span class="gbar"><i style="width:${pct}%"></i></span><b>${n}<small>/${GORBS.length}</small></b>${ic('right')}</button>
  </div>`;
}
// Full superposat: resultat de la tirada i col·lecció
function gSheet(html, cls = '', style = '') {
  let s = document.getElementById('gsheet');
  if (!s) { s = document.createElement('div'); s.id = 'gsheet'; document.body.appendChild(s); document.addEventListener('keydown', e => { if (e.key === 'Escape') gClose(); }); }
  s.className = 'gsheet ' + cls; s.setAttribute('style', style); s.innerHTML = html; s.hidden = false; document.body.classList.add('gopen');
  // Durant la cinemàtica es deixa de pintar la resta de l'app (queda tapada): menys feina per al mòbil
  document.body.classList.toggle('gwishing', cls === 'wish');
  return s;
}
function gTimersOff() { if (gW && gW.timers) gW.timers.forEach(clearTimeout); }
function gClose() { gTimersOff(); const s = document.getElementById('gsheet'); if (s) s.hidden = true; document.body.classList.remove('gopen', 'gwishing'); clearTimeout(gT); if (tab === 'profile') render(); }
let gT;
// ---- Tirada estil "wish": cinemàtica neutra (sense pistes) → esferes una a una (de menys a més rara) → resum ----
let gW = null;
// Cinemàtica de la tirada. Capes (de fons a primer pla): cel, estels amb profunditat, gran kanji, pètals, cercle màgic que es dibuixa,
// canal de línies de velocitat, nucli d'energia que creix a cada impacte, meteors del color de cada tirada, ones d'impacte,
// punts de progrés (un per tirada) i, segons la millor esfera, trons, feix de llum, ones de xoc i vinyeta. Res no diu quina esfera és.
const W_RUNES = '運命星月火水木金土龙光';
function gStarsShadow(n, big) {
  return [...Array(n)].map(() => `${(gRand() * 100).toFixed(1)}vw ${(gRand() * 100).toFixed(1)}vh 0 ${(gRand() * (big ? 1.2 : .6)).toFixed(1)}px rgba(255,255,255,${(.35 + gRand() * .65).toFixed(2)})`).join(',');
}
function gCircleSvg() {
  // Heptagrama regular {7/3}: set puntes, una cap amunt, inscrites al cercle de punts (r=62)
  const oct = [0, 3, 6, 2, 5, 1, 4].map(j => { const a = (j * 360 / 7 - 90) * Math.PI / 180; return `${(62 * Math.cos(a)).toFixed(2)},${(62 * Math.sin(a)).toFixed(2)}`; }).join(' ');
  const runes = [...W_RUNES].map((c, j) => `<text x="0" y="-70" text-anchor="middle" transform="rotate(${j * (360 / W_RUNES.length)})">${c}</text>`).join('');
  return `<svg class="wcircle" viewBox="-100 -100 200 200" aria-hidden="true">
    <g class="cg a"><circle r="98" stroke-dasharray=".8 7.75" stroke-width="2.6" opacity=".7"/><circle class="dr" r="94"/><circle r="89" stroke-dasharray="1.5 4.5"/></g>
    <g class="cg b">${runes}<circle class="dr" r="80"/><circle r="62" stroke-dasharray="3 3"/></g>
    <g class="cg c"><polygon class="dr" pathLength="620" stroke-linejoin="miter" points="${oct}"/><circle class="dr" r="22"/></g></svg>`;
}
function gRip(col) {
  const c = document.querySelector('#gsheet .wrips'); if (!c) return;
  const e = document.createElement('i'); e.style.setProperty('--mc', col); c.appendChild(e); setTimeout(() => e.remove(), 950);
}
function gWishStart(res) {
  const n = res.length, W = innerWidth, H = innerHeight, best = Math.max(...res.map(r => gTi(r.i)));
  // Ritme: l'inici és molt ràpid (les esferes que no interessen passen com un llamp) i el final és lent;
  // com més bona és la millor esfera, més lent i llarg és el final. Només les 3 millors (èpic o més) tenen càmera lenta.
  const asc = res.slice().sort((a, b) => gTi(a.i) - gTi(b.i));   // la millor arriba l'última
  const nImp = Math.min(3, asc.filter(r => gTi(r.i) >= 3).length);
  const fast = asc.slice(0, asc.length - nImp), slow = asc.slice(asc.length - nImp);
  const items = [];
  fast.forEach((r, k) => items.push({ r, dl: .12 + k * .07, du: .5 }));
  const fastEnd = fast.length ? .12 + (fast.length - 1) * .07 + .5 : .45;
  let cur = Math.max(fastEnd, .65), firstSlow = null;
  slow.forEach(r => { const ti = gTi(r.i), du = .9 + .12 * ti; if (firstSlow === null) firstSlow = cur; items.push({ r, dl: cur, du }); cur += du * .92 + .4 + .08 * ti; });
  const lastArr = items.reduce((m, it) => Math.max(m, it.dl + it.du * .92), 0);
  const hold = nImp ? .9 + .14 * best : .35;
  const T = Math.min(10.5, lastArr + hold), ts = firstSlow === null ? Math.max(.3, T - .8) : firstSlow, te = Math.max(.7, T - ts - .55);
  gW = { res: res.slice().sort((a, b) => gTi(a.i) - gTi(b.i) || a.i - b.i), k: 0, n, ready: 0, timers: [] };
  const cols = items.map(it => G_TIERS[gTi(it.r.i)][2]);
  const bc = best === 9 ? '#ffffff' : G_TIERS[best][2];
  const met = items.map((it, k) => {
    const sx = (gRand() - .5) * W * 1.4, sy = -H * (.55 + gRand() * .25), a = Math.atan2(-sy, -sx) * 180 / Math.PI;
    return `<i class="${gTi(it.r.i) === 9 ? 'rb' : ''}" style="--mc:${cols[k]};--sx:${sx.toFixed(0)}px;--sy:${sy.toFixed(0)}px;--rot:${a.toFixed(1)}deg;--dl:${it.dl.toFixed(3)}s;--du:${it.du.toFixed(3)}s"></i>`;
  }).join('');
  const tun = [...Array(26)].map((_, k) => `<i style="--a:${Math.round(k * 14 + (k % 3) * 3)}deg;--dl:${(((k * 37) % 100) / 100 * Math.min(T, 1.6) * .5).toFixed(2)}s"></i>`).join('');
  const petals = [...Array(12)].map(() => `<i style="--x:${(gRand() * 100).toFixed(1)}vw;--w:${(7 + gRand() * 9).toFixed(1)}px;--du:${(7 + gRand() * 6).toFixed(1)}s;--dl:${(-gRand() * 8).toFixed(1)}s;--dx:${((gRand() - .5) * 40).toFixed(0)}vw"></i>`).join('');
  // Planetes i estels que apareixen durant la part lenta: com més rara és la millor esfera, més n'hi ha i més grans
  const nPl = best < 3 ? 0 : best < 5 ? 1 : best < 7 ? 2 : best < 9 ? 3 : 4, nSp = best < 3 ? 0 : 5 + (best - 3) * 2;
  const slots = [[16, 13], [84, 20], [14, 84], [86, 79]], big = best >= 7;
  const cosmos = [...Array(nPl)].map((_, k) => {
    const c = G_TIERS[Math.min(best, 3 + k * 2 > 9 ? 9 : 3 + k * 2)][2], s = (big ? 13 : 10) + gRand() * 5, pd = ts + te * (.08 + .2 * k);
    return `<i class="wpl${(k % 2 === 1 || best >= 6) ? ' rg' : ''}" style="--x:${slots[k][0]}%;--y:${slots[k][1]}%;--s:${s.toFixed(1)}vmin;--pc:${c};--pd:${pd.toFixed(2)}s;--pt:${(7 + gRand() * 5).toFixed(1)}s;--dx:${((gRand() - .5) * 5).toFixed(1)}vmin;--dy:${((gRand() - .5) * 5).toFixed(1)}vmin"></i>`;
  }).join('') + [...Array(nSp)].map((_, k) => {
    const c = k % 3 === 0 ? G_TIERS[best][2] : '#ffffff', s = (best >= 6 ? 10 : 7) + gRand() * (best >= 6 ? 14 : 8), pd = ts + te * gRand() * .85;
    return `<i class="wsp" style="--x:${(4 + gRand() * 92).toFixed(1)}%;--y:${(4 + gRand() * 86).toFixed(1)}%;--s:${s.toFixed(1)}px;--sc:${c};--pd:${pd.toFixed(2)}s;--pt:${(1.4 + gRand() * 1.6).toFixed(2)}s"></i>`;
  }).join('');
  const dots = items.map((_, k) => `<i style="--dc:${cols[k]}"></i>`).join('');
  const extra = (best >= 5 ? '<div class="wbolt"></div>' : '') + (best >= 6 ? '<div class="wbeam"></div><div class="wshock"></div><div class="wshock s2"></div><div class="wshock s3"></div>' : '') + (best >= 8 ? '<div class="wvig"></div>' : '');
  gSheet(`<div class="gwish lv${best} ${best >= 3 ? 'shk' : ''}" style="--T:${T.toFixed(2)}s;--ts:${ts.toFixed(2)}s;--te:${te.toFixed(2)}s;--c1:${G_TIERS[0][2]};--sh:${[0, 0, 0, 3, 4, 5, 7, 9, 11, 13][best]}px;--e:0">
    <div class="wsky"></div>
    <div class="wtints" aria-hidden="true">${[...Array(best)].map((_, k) => `<i style="--tc:${k + 1 === 9 ? '#ffffff' : G_TIERS[k + 1][2]}"></i>`).join('')}</div>
    <div class="wst s1" style="box-shadow:${gStarsShadow(30)}"></div><div class="wst s2" style="box-shadow:${gStarsShadow(20)}"></div><div class="wst s3" style="box-shadow:${gStarsShadow(10, true)}"></div>
    <div class="wkan" lang="ja" aria-hidden="true">運</div>
    <div class="wpet" aria-hidden="true">${petals}</div>
    ${best >= 7 ? `<div class="waur" aria-hidden="true" style="--a1:${G_TIERS[best - 1][2]};--a2:${best === 9 ? '#ff9ad0' : G_TIERS[best][2]}"><i></i><i></i></div>` : ''}
    ${cosmos ? `<div class="wcos" aria-hidden="true">${cosmos}</div>` : ''}
    ${best >= 3 ? '<div class="wrays" aria-hidden="true"></div>' : ''}
    ${gCircleSvg()}
    <div class="worb" aria-hidden="true">${items.map((_, k) => `<i style="--a:${(k * 360 / items.length).toFixed(1)}deg;--dc:${cols[k]}"><b></b></i>`).join('')}</div>
    <div class="wshoot" aria-hidden="true">${[...Array(3)].map((_, k) => `<i style="--x:${(10 + gRand() * 70).toFixed(0)}vw;--y:${(4 + gRand() * 40).toFixed(0)}vh;--dl:${(.3 + k * 1.3 + gRand()).toFixed(2)}s;--pt:${(3.2 + gRand() * 2).toFixed(2)}s"></i>`).join('')}</div>
    ${best >= 3 ? `<div class="wspk" aria-hidden="true">${[...Array(12)].map((_, k) => `<i style="--a:${(k * 30 + gRand() * 20).toFixed(0)}deg;--d:${(34 + gRand() * 26).toFixed(0)}vmin;--dl:${(gRand() * 1.6).toFixed(2)}s;--pt:${(1.3 + gRand() * .9).toFixed(2)}s"></i>`).join('')}</div>` : ''}
    ${best >= 3 ? '<div class="wdim"></div><div class="wnova"></div>' : ''}${best >= 4 ? '<div class="wstreak"></div>' : ''}
    <div class="wtun">${tun}</div>${extra}<div class="wring"></div>
    <div class="wcore"><i></i></div>
    <div class="wrips"></div><div class="wmet">${met}</div>
    <div class="wdots" aria-hidden="true">${dots}</div>
    <div class="wflash"></div>
    <button class="wskip" onclick="gWishSkip()">Saltar ${ic('next')}</button></div>`, 'wish');
  clearTimeout(gT); gT = setTimeout(gWishCards, T * 1000);
  // Cada meteor que arriba al centre: ona, punt encès i el nucli creix
  items.forEach((it, k) => gW.timers.push(setTimeout(() => {
    const w = document.querySelector('#gsheet .gwish'); if (!w) return;
    w.style.setProperty('--e', ((k + 1) / items.length).toFixed(2)); const d = w.querySelectorAll('.wdots i')[k]; if (d) d.classList.add('on');
    const ob = w.querySelectorAll('.worb i')[k]; if (ob) ob.classList.add('on');   // l'energia de cada tirada queda orbitant el cercle
    gRip(cols[k]);
  }, (it.dl + it.du * .92) * 1000)));
  gW.timers.push(setTimeout(() => { const w = document.querySelector('#gsheet .gwish'); if (w) w.classList.add('implode'); }, Math.max(0, T - .8) * 1000));
  // El color de l'escena comença neutre i puja per les categories: les baixes ràpid, les altes durant el final lent
  for (let j = 1; j <= best; j++) {
    const at = j <= 2 || nImp === 0 ? .12 + .2 * j :ts + te * (.12 + .7 * (j - 3) / Math.max(1, best - 3));
    gW.timers.push(setTimeout(() => {
      const w = document.querySelector('#gsheet .gwish'); if (!w) return;
      w.style.setProperty('--c1', j === 9 ? '#ffffff' : G_TIERS[j][2]); if (j === 9) w.classList.add('rbw');
      // el resplendor de fons canvia amb un fos d'opacitat (barat), no repintant tot el cel
      const ts_ = w.querySelectorAll('.wtints i'); ts_.forEach((e, k) => e.classList.toggle('on', k === j - 1));
    }, at * 1000));
  }
}
function gWishSkip() { clearTimeout(gT); gTimersOff(); if (gW && gW.n > 1) gWishSummary(); else gWishCards(); }
// Després de la cinemàtica: al ×10 es veuen tots els resultats de cop; a la tirada ×1, l'esfera sola
function gWishCards() { if (!gW) return; clearTimeout(gT); gTimersOff(); gW.k = 0; if (gW.n > 1) gWishSummary(); else gCard(); }
function gCardNext() {
  if (!gW || Date.now() < gW.ready) return;
  if (++gW.k >= gW.n) gWishSummary(); else gCard();
}
// Una esfera de la tirada, a pantalla completa
function gCard() {
  const r = gW.res[gW.k], i = r.i, t = gTier(i), ti = gTi(i), g = gs(), n = gW.n, single = n === 1;
  const h1 = (i * 47 + ti * 23) % 360, nb = ti >= 4 ? 6 + ti * 3 : 0;
  const burst = nb ? `<div class="gburst" aria-hidden="true">${[...Array(nb)].map((_, k) => `<i style="--a:${Math.round(k * 360 / nb + (k % 2) * 9)}deg;--d:${90 + (k % 3) * 38 + ti * 6}px"></i>`).join('')}</div>` : '';
  gW.ready = Date.now() + (ti >= 6 ? 1500 : 650);
  const acts = single
    ? `<div class="row"><button onclick="gEquip(${i});gClose()">${ic('check')}Posar-la</button><button onclick="gClose()">Tancar</button></div>
       <div class="row" style="margin-top:8px"><button class="small" onclick="gachaPull()" ${gCan() ? '' : 'disabled'}>Tirar ×1</button><button class="small" onclick="gachaPull10()" ${gCan10() ? '' : 'disabled'}>Tirar ×10</button></div>`
    : `<p class="gtap">${gW.k === n - 1 ? 'Toca per veure el resum' : 'Toca per continuar'}</p>`;
  gSheet(`${ti >= 6 ? '<div class="gflash" aria-hidden="true"></div>' : ''}
    ${n > 1 ? `<button class="wskip" onclick="gWishSkip()">Saltar ${ic('next')}</button>` : ''}
    <div class="gbox" style="--tc:${t[2]}" ${n > 1 ? 'onclick="gCardNext()"' : ''}>
      ${n > 1 ? `<div class="gprog" aria-hidden="true">${gW.res.map((_, k) => `<i class="${k <= gW.k ? 'on' : ''}"></i>`).join('')}</div>` : ''}
      <div class="gstage"><div class="gorbwrap">${orbHtml(i, 150, 'live')}</div>${burst}</div>
      <div class="gres"><span class="gtier">${t[0]}</span><h3>${esc(GORBS[i])}</h3>
        <p class="godds">1 entre ${gFmt(gOdds(i))}</p>
        <p class="gnew">${r.isNew ? 'Esfera nova!' : `Repetida · ×${g.own[i]}`}</p>${acts}</div></div>`,
    `card t-${t[0].replace(' ', '')} tier${ti}`, `--gh:${h1};--ga:${[0, 0, .1, .22, .3, .4, .5, .58, .66, .7][ti]}`);
  requestAnimationFrame(() => requestAnimationFrame(() => { const s = document.getElementById('gsheet'); if (s) s.classList.add('open'); }));
}
// Resum de la tirada: totes les esferes, de més a menys rares
function gWishSummary() {
  clearTimeout(gT); if (!gW) return;
  const rs = gW.res.slice().sort((a, b) => gTi(b.i) - gTi(a.i) || a.i - b.i);
  const best = gTi(rs[0].i);
  gSheet(`<div class="gsum"><h2>Resultat</h2>
    <div class="gsgrid">${rs.map((r, k) => { const t = gTier(r.i); return `<button class="gsc ${gTi(r.i) >= 6 ? 'hi' : ''}" style="--tc:${t[2]};--d:${((rs.length - 1 - k) * .04).toFixed(2)}s" onclick="gTapSum(${r.i})" aria-label="${esc(GORBS[r.i])}">${orbHtml(r.i, 52, 'still')}<b>${esc(GORBS[r.i])}</b><small>${t[0]}</small>${r.isNew ? '<em>NOVA</em>' : ''}</button>`; }).join('')}</div>
    ${gLuckBar()}
    <p class="muted gsnote">Toca una esfera per posar-la al perfil</p>
    <div class="row"><button onclick="gClose()">Tancar</button><button onclick="gachaPull()" ${gCan() ? '' : 'disabled'}>Tirar ×1</button><button class="primary" onclick="gachaPull10()" ${gCan10() ? '' : 'disabled'}>Tirar ×10</button></div></div>`,
    'sum', `--gh:${(rs[0].i * 47 + best * 23) % 360};--ga:${[0, 0, .08, .16, .22, .3, .38, .44, .5, .55][best]}`);
}
function gTapSum(i) { gEquip(i); toast(gs().eq === i ? `Posada: ${GORBS[i]}` : 'Esfera treta del perfil'); }
function gEquip(i) { gs().eq = gs().eq === i ? -1 : i; save(); if (tab === 'profile') render(); }
function gTap(i) {
  if (!gs().own[i]) return;
  const l = document.querySelector('.glist'), st = l ? l.scrollTop : 0;
  gEquip(i); gachaColl(); const n = document.querySelector('.glist'); if (n) n.scrollTop = st;
}
// Col·lecció: quadrícula d'esferes agrupades per categoria
function gachaColl() {
  const g = gs();
  const chips = G_TIERS.map(t => { const ids = GORBS.map((_, i) => i).filter(i => gTier(i) === t); return `<span class="gtc" style="--tc:${t[2]}"><i class="gdot"></i>${t[0]}<b>${ids.filter(i => g.own[i]).length}/${ids.length}</b></span>`; }).join('');
  const groups = G_TIERS.map(t => {
    const ids = GORBS.map((_, i) => i).filter(i => gTier(i) === t);
    return `<h3 class="gtg" style="--tc:${t[2]}"><i class="gdot"></i>${t[0]}<small>${ids.filter(i => g.own[i]).length}/${ids.length}</small></h3>` + ids.map(i => {
      const own = g.own[i];
      return `<button class="ocell ${own ? 'own' : ''} ${g.eq === i ? 'eq' : ''}" ${own ? `onclick="gTap(${i})"` : 'tabindex="-1"'} aria-label="${own ? esc(GORBS[i]) : 'Esfera per descobrir'}">${orbHtml(i, 64, own ? 'still' : 'locked')}
        <b>${own ? esc(GORBS[i]) : '???'}</b><small>1/${gFmt(gOdds(i))}${own > 1 ? ` · ×${own}` : ''}</small>${g.eq === i ? `<em>${ic('check')}</em>` : ''}</button>`;
    }).join('');
  }).join('');
  gSheet(`<div class="gcoll"><div class="gch"><h2>Col·lecció <span>${gOwned()}/${GORBS.length}</span></h2><button aria-label="Tancar" onclick="gClose()">${ic('x')}</button></div>
    <div class="gtiers">${chips}</div>
    ${g.eq >= 0 ? `<p class="geq">${orbHtml(g.eq, 26, 'still')}<span>Al perfil: <b>${esc(GORBS[g.eq])}</b></span> <button class="small" onclick="gEquip(${g.eq});gachaColl()">Treure</button></p>` : ''}
    <div class="glist ogrid">${groups}${gHistHtml()}</div></div>`);
}
// ---------- Instal·lar l'app ----------
let installEv = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (tab === 'profile') render(); });
window.addEventListener('appinstalled', () => { installEv = null; if (tab === 'profile') render(); });
function doInstall() {
  if (!installEv) return;
  installEv.prompt();
  installEv.userChoice.finally(() => { installEv = null; render(); });
}
function viewInstall() {
  if (isStandalone()) return `<div class="card"><h2>Instal·lar l'app</h2><p class="muted"><span class="tag ok">Instal·lada</span></p></div>`;
  const how = installEv ? '<p class="muted">Afegeix Climb a la pantalla d\'inici i s\'obrirà com una app, a pantalla completa.</p><p><button class="primary" style="width:100%" onclick="doInstall()">Instal·lar</button></p>'
    : isIOS() ? '<p class="muted">A l\'iPhone o iPad, obre aquesta pàgina amb <b>Safari</b>, toca el botó <b>Compartir</b> (el quadrat amb la fletxa amunt) i tria <b>Afegir a la pantalla d\'inici</b>.</p>'
    : '<p class="muted">Obre aquesta pàgina amb <b>Chrome</b>, toca el menú <b>⋮</b> i tria <b>Instal·lar l\'aplicació</b> (o <b>Afegir a la pantalla d\'inici</b>).</p>';
  return `<div class="card"><h2>Instal·lar l'app</h2>${how}</div>`;
}
// ---------- Recordatoris ----------
// Notificació els dies que el pla té exercicis (només si l'app és oberta) i fitxer .ics per al calendari del mòbil.
const rem = () => (S.remind = Object.assign({ on: false, time: '18:00', last: '' }, S.remind));
const notifSupported = () => 'Notification' in window;
function setRemind(on) {
  rem().on = on; save();
  if (on && notifSupported() && Notification.permission === 'default') Notification.requestPermission().then(render);
  render();
}
function setRemindTime(v) { rem().time = v || '18:00'; rem().last = ''; save(); }
function notifyNow(title, body) {
  if (!notifSupported() || Notification.permission !== 'granted') return false;
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, { body, icon: 'icon.svg', tag: 'escalada' }));
    else new Notification(title, { body, icon: 'icon.svg' });
    return true;
  } catch { return false; }
}
function testNotif() {
  const send = () => { notifyNow('Recordatori de prova', 'Així et sortirà l\'avís.'); render(); };
  if (notifSupported() && Notification.permission === 'default') Notification.requestPermission().then(send); else send();
}
function remindCheck() {
  const r = rem(); if (!r.on) return;
  const n = new Date(), items = planDay((n.getDay() + 6) % 7);
  if (!items.length || r.last === ymd(n) || S.active || S.sessions.some(s => s.date === ymd(n))) return;
  if (`${pad2(n.getHours())}:${pad2(n.getMinutes())}` < r.time) return;
  if (notifyNow('Avui toca entrenar', items.slice(0, 3).join(' · '))) { r.last = ymd(n); save(); }
}
function exportIcs() {
  const [hh, mm] = rem().time.split(':').map(Number), BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const tx = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const mon = mondayOf(new Date()), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Climb//CA', 'CALSCALE:GREGORIAN'];
  DAY_NAMES.forEach((_, i) => {
    const items = planDay(i); if (!items.length) return;
    const d = new Date(mon); d.setDate(d.getDate() + i);
    const start = ymd(d).replace(/-/g, '') + 'T' + pad2(hh) + pad2(mm) + '00';
    L.push('BEGIN:VEVENT', `UID:escalada-${BY[i]}@escalada.local`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT1H30M',
      `RRULE:FREQ=WEEKLY;BYDAY=${BY[i]}`, `SUMMARY:${tx('Entrenament d\'escalada')}`, `DESCRIPTION:${tx(items.join('\n'))}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Entrenament', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' }));
  a.download = 'entrenaments.ics'; a.click();
}
function viewRemind() {
  const r = rem(), planned = DAY_NAMES.some((_, i) => planDay(i).length);
  const perm = !notifSupported() ? '<span class="tag bad">Sense suport</span>' : Notification.permission === 'granted' ? '<span class="tag ok">Permeses</span>'
    : Notification.permission === 'denied' ? '<span class="tag bad">Bloquejades</span>' : '<span class="tag warn">Cal permetre</span>';
  return `<div class="card"><h2>Recordatoris</h2>
    <div class="seg"><button class="${r.on ? '' : 'on'}" onclick="setRemind(false)">No</button><button class="${r.on ? 'on' : ''}" onclick="setRemind(true)">Sí</button></div>
    <label>Hora d'avís</label><input type="time" value="${r.time}" onchange="setRemindTime(this.value)">
    <p class="muted">${perm}</p>
    <div class="row"><button onclick="testNotif()">Provar</button>
      <button ${planned ? '' : 'disabled'} onclick="exportIcs()">Afegir al calendari</button></div>
  </div>`;
}
// Gràfica de línia per a registres {date, kg}, amb l'eix horitzontal proporcional a les dates (cal ≥ 2 registres)
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const dmy = d => d.split('-').reverse().join('/');
function trendChart(l, f, aria) {
  if (l.length < 2) return '';
  const t = l.map(r => new Date(r.date + 'T00:00:00').getTime()), t0 = t[0], span = (t[t.length - 1] - t0) || 1;
  const lo = Math.min(...l.map(r => r.kg)), hi = Math.max(...l.map(r => r.kg)), vr = (hi - lo) || 1;
  const X = i => 14 + (t[i] - t0) / span * 272, Y = v => 22 + (1 - (v - lo) / vr) * 74;
  return `<svg viewBox="0 0 300 126" width="100%" role="img" aria-label="${aria}">
    <text x="2" y="${Y(hi) - 6}" class="axis">${f(hi)} kg</text><text x="2" y="${Y(lo) - 6}" class="axis">${f(lo)} kg</text>
    <line x1="2" x2="298" y1="${Y(hi)}" y2="${Y(hi)}" class="grid"/><line x1="2" x2="298" y1="${Y(lo)}" y2="${Y(lo)}" class="grid"/>
    <polyline points="${l.map((r, i) => `${X(i)},${Y(r.kg)}`).join(' ')}" fill="none" stroke="var(--accent-soft)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${l.map((r, i) => `<circle cx="${X(i)}" cy="${Y(r.kg)}" r="4.5" fill="var(--accent-soft)" stroke="var(--card)" stroke-width="2"/>`).join('')}
    <text x="14" y="120" text-anchor="start" class="axis">${dmy(l[0].date)}</text>
    <text x="286" y="120" text-anchor="end" class="axis">${dmy(l[l.length - 1].date)}</text></svg>`;
}

// ---------- Pes corporal (un registre per dia) ----------
const wts = () => (S.weight = S.weight || []);
let wAsk = -1;
function addWeight() {
  const kg = parseFloat($('wkg').value.replace(',', '.'));
  if (isNaN(kg) || kg <= 0) return $('wkg').focus();
  const l = wts(), i = l.findIndex(r => r.date === today());
  if (i >= 0) l[i].kg = kg; else l.push({ date: today(), kg });
  l.sort(byDate); save(); render();
}
function askDelWeight(i) { wAsk = i; render(); }
function delWeight(i) { wts().splice(i, 1); wAsk = -1; save(); render(); }
function viewWeight() {
  const l = wts(), last = l[l.length - 1], diff = l.length > 1 ? Math.round((last.kg - l[0].kg) * 10) / 10 : null;
  const f1 = v => String(Math.round(v * 10) / 10);
  return `<div class="card"><h2>Pes corporal</h2>
    ${l.length ? `<div class="stats" style="grid-template-columns:repeat(2,1fr)"><div class="stat"><b>${f1(last.kg)} kg</b><span>actual</span></div>
      <div class="stat"><b>${diff === null ? '—' : (diff > 0 ? '+' : '') + f1(diff) + ' kg'}</b><span>des de l'inici</span></div></div>` : ''}
    ${trendChart(l, f1, 'Pes corporal al llarg del temps')}
    <div class="row"><input id="wkg" type="number" inputmode="decimal" step="0.1" min="0" placeholder="kg" value="${last && last.date === today() ? last.kg : ''}" onkeydown="if(event.key==='Enter')addWeight()">
      <button class="primary" style="flex:none" onclick="addWeight()">Desar pes</button></div>
    ${l.length ? `<ul class="list presets" style="margin-top:8px">${l.map((r, i) => ({ r, i })).reverse().slice(0, 5).map(({ r, i }) => `<li><span><b>${f1(r.kg)} kg</b><br><span class="muted">${dmy(r.date)}</span></span>
      ${wAsk === i
        ? `<span class="pre"><button class="small" onclick="askDelWeight(-1)">Cancel·lar</button><button class="small sure" onclick="delWeight(${i})">Esborrar</button></span>`
        : `<span class="pre"><button class="small danger" aria-label="Esborrar" onclick="askDelWeight(${i})">${ic('x')}</button></span>`}</li>`).join('')}</ul>` : ''}
  </div>`;
}

// ---------- Son i recuperació: dues puntuacions d'1 a 5 per dia (es desen en tocar) ----------
const recs = () => (S.rec = S.rec || []);
function setRec(k, v) {
  const l = recs();
  let r = l.find(x => x.date === today());
  if (!r) { r = { date: today() }; l.push(r); l.sort(byDate); }
  r[k] = r[k] === v ? undefined : v;   // tocar la mateixa nota un altre cop la treu
  if (r.sleep === undefined && r.feel === undefined) l.splice(l.indexOf(r), 1);
  save(); render();
}
function viewRecovery() {
  const l = recs(), td = l.find(r => r.date === today()) || {};
  const avg = k => { const v = l.filter(r => daysAgo(r.date) < 7 && r[k]).map(r => r[k]); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '—'; };
  const sc = (k, val) => `<div class="scale" style="grid-template-columns:repeat(5,1fr)">${[1, 2, 3, 4, 5].map(n => `<button class="${val === n ? 'on' : ''}" onclick="setRec('${k}',${n})">${n}</button>`).join('')}</div>`;
  const tag = v => `<span class="tag ${v >= 4 ? 'ok' : v === 3 ? 'warn' : 'bad'}">${v}</span>`;
  return `<div class="card"><h2>Son i recuperació</h2>
    <label>Son (1 pitjor · 5 millor)</label>${sc('sleep', td.sleep)}
    <label>Sensació</label>${sc('feel', td.feel)}
    <div class="stats" style="grid-template-columns:repeat(2,1fr);margin-top:10px"><div class="stat"><b>${avg('sleep')}</b><span>son · 7 dies</span></div>
      <div class="stat"><b>${avg('feel')}</b><span>sensació · 7 dies</span></div></div>
    ${l.length ? `<ul class="list" style="margin-top:8px">${l.slice().reverse().slice(0, 5).map(r => `<li><span class="muted">${dmy(r.date)}</span>
      <span>${r.sleep ? `son ${tag(r.sleep)}` : ''} ${r.feel ? `sensació ${tag(r.feel)}` : ''}</span></li>`).join('')}</ul>` : ''}
  </div>`;
}

// ---------- Importar activitats de Garmin (.fit, o el .zip de "Exportar original") ----------
// Llegeix el resum de la sessió (durada, pulsacions, calories) i les pulsacions durant l'activitat.
const FIT_EPOCH = 631065600;   // els FIT compten els segons des del 31/12/1989
const FIT_TYPES = { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 5: 4, 6: 4, 8: 4, 10: 1, 11: 2, 12: 4, 13: 1 };
function fitRead(v, p, f, le) {
  const sz = FIT_TYPES[f.type];
  if (!sz || f.size < sz || p + sz > v.byteLength) return null;
  let x, bad;
  switch (f.type) {
    case 1: x = v.getInt8(p); bad = 0x7F; break;
    case 3: x = v.getInt16(p, le); bad = 0x7FFF; break;
    case 5: x = v.getInt32(p, le); bad = 0x7FFFFFFF; break;
    case 4: x = v.getUint16(p, le); bad = 0xFFFF; break;
    case 6: x = v.getUint32(p, le); bad = 0xFFFFFFFF; break;
    case 11: x = v.getUint16(p, le); bad = 0; break;
    case 12: x = v.getUint32(p, le); bad = 0; break;
    case 10: x = v.getUint8(p); bad = 0; break;
    case 8: return v.getFloat32(p, le);
    default: x = v.getUint8(p); bad = 0xFF;
  }
  return x === bad ? null : x;
}
function fitParse(buf) {
  const v = new DataView(buf);
  if (buf.byteLength < 14 || v.getUint32(8, true) !== 0x5449462E) throw new Error('No és un fitxer FIT');
  const hs = v.getUint8(0), end = Math.min(buf.byteLength - 2, hs + v.getUint32(4, true)), defs = {}, out = { sessions: [], hr: [] };
  let pos = hs;
  while (pos < end) {
    const h = v.getUint8(pos++);
    let def;
    if (h & 0x80) def = defs[(h >> 5) & 3];
    else if (h & 0x40) {
      const dev = h & 0x20; pos++;
      const le = v.getUint8(pos++) === 0, gnum = v.getUint16(pos, le), n = v.getUint8(pos + 2); pos += 3;
      const fields = [];
      for (let i = 0; i < n; i++, pos += 3) fields.push({ num: v.getUint8(pos), size: v.getUint8(pos + 1), type: v.getUint8(pos + 2) & 0x1F });
      let devSize = 0;
      if (dev) { const dn = v.getUint8(pos++); for (let i = 0; i < dn; i++, pos += 3) devSize += v.getUint8(pos + 1); }
      defs[h & 0x0F] = { le, gnum, fields, devSize };
      continue;
    } else def = defs[h & 0x0F];
    if (!def) break;
    const msg = {};
    for (const f of def.fields) { msg[f.num] = fitRead(v, pos, f, def.le); pos += f.size; }
    pos += def.devSize;
    if (def.gnum === 18) out.sessions.push(msg);
    else if (def.gnum === 20 && msg[3] != null && msg[253] != null) out.hr.push([msg[253], msg[3]]);
  }
  return out;
}
// Una sessió de l'app a partir d'una sessió del FIT. Esport 31 = escalada de roca, 28 = alpinisme.
function fitSessions(buf) {
  const { sessions, hr } = fitParse(buf);
  return sessions.map(s => {
    const t0 = s[2] != null ? s[2] : s[253]; if (t0 == null) return null;
    const secs = (s[7] != null ? s[7] : s[8] || 0) / 1000, mins = Math.max(1, Math.round(secs / 60));
    const pts = hr.filter(([t]) => t >= t0 && t <= t0 + secs), B = Math.min(60, pts.length), hrs = [];
    for (let i = 0; i < B; i++) { const sl = pts.slice(Math.floor(i * pts.length / B), Math.floor((i + 1) * pts.length / B)); hrs.push(Math.round(sl.reduce((a, p) => a + p[1], 0) / sl.length)); }
    return {
      id: Date.now() + Math.floor(Math.random() * 1e6), fitId: t0, date: ymd(new Date((t0 + FIT_EPOCH) * 1000)),
      type: s[5] === 31 || s[5] === 28 ? 'escalada' : 'gym', climbs: [], exercises: [], duration: mins, rpe: 5, fatigue: 5,
      garmin: { avg: s[16] || null, max: s[17] || null, kcal: s[11] || null, hrs }
    };
  }).filter(Boolean);
}
async function inflateRaw(data) {
  const r = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(r).arrayBuffer();
}
// Extreu els .fit d'un zip (només el que fa servir Garmin: mètode 0 o deflate, sense zip64)
async function unzipFit(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = [];
  let e = -1;
  for (let i = buf.byteLength - 22; i >= 0; i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Zip no vàlid');
  const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
  for (let k = 0; k < n && v.getUint32(p, true) === 0x02014b50; k++) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!/\.fit$/i.test(name)) continue;
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), data = u8.subarray(start, start + csize);
    out.push(method === 0 ? data.slice().buffer : await inflateRaw(data));
  }
  return out;
}
let impMsg = '';
async function importFit(files) {
  let added = 0, dup = 0, bad = 0;
  for (const f of files) {
    try {
      const buf = await f.arrayBuffer(), isZip = new Uint8Array(buf, 0, 2).join() === '80,75';
      for (const b of isZip ? await unzipFit(buf) : [buf])
        for (const s of fitSessions(b)) {
          if (S.sessions.some(x => x.fitId === s.fitId)) dup++;
          else { S.sessions.push(s); added++; }
        }
    } catch { bad++; }
  }
  S.sessions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  save();
  impMsg = `${added} ${added === 1 ? 'sessió importada' : 'sessions importades'}` + (dup ? ` · ${dup} ja hi eren` : '') + (bad ? ` · ${bad} ${bad === 1 ? 'fitxer no vàlid' : 'fitxers no vàlids'}` : '');
  render();
}
function setSessRpe(i, n) { S.sessions[i].rpe = n; save(); render(); }
function viewGarmin() {
  return `<div class="card"><h2>Garmin</h2>
    <p class="muted" style="margin:0 0 8px">Garmin Connect web → activitat → ⋯ → Exportar original → tria el .zip o .fit</p>
    <button class="primary" style="width:100%" onclick="$('fitfile').click()">Importar activitats</button>
    <input id="fitfile" type="file" accept=".fit,.zip" multiple style="display:none" onchange="importFit(this.files)">
    ${impMsg ? `<p class="imp">${impMsg}</p>` : ''}
  </div>`;
}
// Fila de dades de Garmin a l'historial: pulsacions, calories, gràfica i esforç editable
function garminRow(s, i) {
  const g = s.garmin, h = g.hrs || [];
  let spark = '';
  if (h.length > 1) {
    const lo = Math.min(...h), hi = Math.max(...h), vr = hi - lo || 1;
    spark = `<svg class="hrchart" viewBox="0 0 300 46" preserveAspectRatio="none" role="img" aria-label="Pulsacions durant la sessió"><polyline points="${h.map((x, k) => `${(k / (h.length - 1) * 300).toFixed(1)},${(42 - (x - lo) / vr * 38).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--accent-soft)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
  }
  return `<p style="margin:0"><span class="tag">Garmin</span> ${g.avg ? `<span class="tag warn">♥ ${g.avg}${g.max ? ` / ${g.max}` : ''}</span> ` : ''}${g.kcal ? `<span class="tag">${g.kcal} kcal</span>` : ''}</p>${spark}
    <label style="margin-top:8px">Esforç</label>${slider('rpe-' + i, s.rpe || 5, `S.sessions[${i}].rpe=+this.value;save()`, 'render()')}`;
}

// ---------- Força de dits: test de suspensió màxima (llast afegit, kg) ----------
const fing = () => (S.fingers = S.fingers || []);
let fingAsk = -1;
function addFinger() {
  const kg = parseFloat($('fkg').value.replace(',', '.')), mm = parseInt($('fmm').value) || 20;
  if (isNaN(kg)) return $('fkg').focus();
  fing().push({ date: today(), kg, mm });
  fing().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  save(); render();
}
function askDelFinger(i) { fingAsk = i; render(); }
function delFinger(i) { fing().splice(i, 1); fingAsk = -1; save(); render(); }
function viewFingers() {
  const l = fing(), last = l[l.length - 1], best = l.length ? Math.max(...l.map(r => r.kg)) : null;
  const sgn = v => (v > 0 ? '+' : '') + v;
  const chart = trendChart(l, sgn, 'Llast de la suspensió màxima al llarg del temps');
  return `<div class="card"><h2>Força de dits</h2>
    <p class="muted" style="margin:0 0 6px">Penjada màxima 10 s · llast en kg (− si t'ajudes)</p>
    ${l.length ? `<div class="stats" style="grid-template-columns:repeat(2,1fr)"><div class="stat"><b>${sgn(last.kg)} kg</b><span>últim</span></div><div class="stat"><b>${sgn(best)} kg</b><span>millor</span></div></div>` : ''}
    ${chart}
    <div class="row"><div><label>Llast (kg)</label><input id="fkg" type="number" inputmode="decimal" step="0.5" placeholder="0"></div>
      <div><label>Vora (mm)</label><input id="fmm" type="number" inputmode="numeric" min="1" value="${last ? last.mm : 20}"></div></div>
    <p><button class="primary" style="width:100%" onclick="addFinger()">Desar test</button></p>
    ${l.length ? `<ul class="list presets">${l.map((r, i) => ({ r, i })).reverse().slice(0, 6).map(({ r, i }) => `<li><span><b>${sgn(r.kg)} kg</b> · ${r.mm} mm<br><span class="muted">${r.date.split('-').reverse().join('/')}</span></span>
      ${fingAsk === i
        ? `<span class="pre"><button class="small" onclick="askDelFinger(-1)">Cancel·lar</button><button class="small sure" onclick="delFinger(${i})">Esborrar</button></span>`
        : `<span class="pre"><button class="small danger" aria-label="Esborrar" onclick="askDelFinger(${i})">${ic('x')}</button></span>`}</li>`).join('')}</ul>` : ''}
  </div>`;
}
function saveProfile() {
  const d = pdraft();
  S.profile = { maxGrade: d.maxGrade, goal: d.goal, days: +d.days || 3, start: d.start || today(), name: (d.name || '').trim(), gym: (d.gym || '').trim(), since: String(d.since || '').trim() };
  pd = null; profEdit = false; save(); go('profile'); toast(S.profile.name ? `Desat, ${S.profile.name}` : 'Perfil desat');
}
function exportData() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
  a.download = `escalada-${today()}.json`; a.click();
}
function importData(f) {
  if (!f) return;
  f.text().then(t => { S = Object.assign(blank(), JSON.parse(t)); save(); go('home'); toast('Dades importades'); })
    .catch(() => toast('Fitxer no vàlid'));
}

// Actualització automàtica: busca una versió nova en obrir l'app, en tornar-hi i cada 30 min; quan n'hi ha, recarrega
// sola (però mai enmig d'una sessió o de l'escalfament: espera que acabis)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  let updatePending = false;
  const idle = () => !S.active && !picking && !wz;
  const tryReload = () => { if (updatePending && idle()) location.reload(); };
  navigator.serviceWorker.register('sw.js').then(reg => {
    const check = () => reg.update().catch(() => {}); check();
        window.addEventListener('online', check); window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); tryReload(); } });
    setInterval(() => { check(); tryReload(); }, 30 * 60 * 1000);
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) { updatePending = true; tryReload(); } });
  setInterval(tryReload, 60 * 1000);
}
go(S.active ? 'session' : 'home');
setInterval(() => { remindCheck(); homeRemind(); }, 30000); remindCheck();
