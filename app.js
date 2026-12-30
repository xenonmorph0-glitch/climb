// ---------- Dades ----------
// Graus del rocòdrom per colors, de fàcil a difícil; cada color té nivell fàcil i difícil
const COLORS = { Verd: '#3fa34d', Blau: '#2f6fd6', Lila: '#8e55c9', 'Marró': '#8a5a35', Vermell: '#d63a3a', Blanc: '#f2f2f2' };
const LEVELS = ['fàcil', 'difícil'];
const GRADES = Object.keys(COLORS).flatMap(c => LEVELS.map(l => `${c} ${l}`));
const TYPES = { escalada: 'Escalada', gym: 'Gym', casa: 'A casa', correr: 'Córrer' };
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
let tab = 'home';
let restEnd = 0, ticker = null;

// Dades vàlides: un objecte amb la llista de sessions (i cada sessió amb data)
const validData = d => !!d && typeof d === 'object' && !Array.isArray(d) && Array.isArray(d.sessions) && d.sessions.every(s => s && /^\d{4}-\d\d-\d\d$/.test(s.date));
const readData = k => { try { const d = JSON.parse(localStorage.getItem(k)); return validData(d) ? d : null; } catch { return null; } };
const KEY_BK = 'escalada-copia', KEY_PRE = 'escalada-abans-importar';
// Si les dades estan malmeses, se'n guarda l'original a part i es recupera la còpia diària (mai es comença de zero sense provar-ho)
function load() {
  let raw = null; try { raw = localStorage.getItem(KEY); } catch {}
  const d = readData(KEY); if (d) return Object.assign(blank(), d);
  if (raw) { try { localStorage.setItem('escalada-malmesa', raw); } catch {} const b = readData(KEY_BK); if (b) return Object.assign(blank(), b); }
  return blank();
}
let S = load(), saveWarn = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { if (Date.now() - saveWarn > 60000) { saveWarn = Date.now(); toast('No s\'ha pogut desar: no queda espai al mòbil'); } }
}
// Còpia de seguretat interna, un cop al dia en obrir l'app
function dailyCopy() {
  try { if (S.sessions.length && localStorage.getItem(KEY_BK + '-dia') !== today()) { localStorage.setItem(KEY_BK, JSON.stringify(S)); localStorage.setItem(KEY_BK + '-dia', today()); } } catch {}
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch {}   // que el navegador no esborri les dades per falta d'espai
}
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
const BANNER_SEAL = { session: 'mtn', history: 'bars', health: 'heart', plan: 'cal', profile: 'user' }   // icona del segell de cada capçalera;

// ---------- Mètriques ----------
// Càrrega de sessió = minuts × esforç percebut (sRPE)
// Escalada amb autos o corda: l'activitat «Climb Indoor» del rellotge, o totes les vies marcades com a autos
const isRope = s => s.k ? s.k === 'autos' : s.parts ? (l => !!l.length && l.every(p => p.k === 'autos'))(s.parts.filter(p => PT[p.k] === 'escalada')) : !!(s.garmin || {}).rope || (!!(s.climbs || []).length && s.climbs.every(c => c.style === 'autos'));
const typeName = s => s.type === 'escalada' && isRope(s) ? 'Autos / corda' : TYPES[s.type];
// Una sessió pot tenir diverses activitats: s.parts = [{ k, min, st, en, fitId, garmin }] (k: bloc, autos, gym, correr o casa; st/en: inici i final, ms).
// Amb una de sola, el garmin i el fitId són a la sessió; amb més, a cada activitat. s.fits: activitats del rellotge que s'han tret (no tornen)
const PT = { bloc: 'escalada', autos: 'escalada', gym: 'gym', correr: 'correr', casa: 'casa' };
const KN = { bloc: 'Bloc', autos: 'Autos / corda', gym: 'Gym', correr: 'Córrer', casa: 'A casa' };
const isRun = e => e.name === 'Correr';
function partsOf(s) {
  let l;
  if (s.parts && s.parts.length) l = s.parts.map(p => ({ ...p, ...(s.parts.length === 1 && s.fitId ? { fitId: s.fitId } : {}), ...(s.parts.length === 1 && s.garmin ? { garmin: s.garmin } : {}) }));
  else {
    const kind = t => PT[t] && t !== 'escalada' ? t : isRope(s) ? 'autos' : 'bloc', g = s.garmin, e = s.split ? Object.entries(s.split) : [[s.type, s.duration || 0]];
    l = e.map(([t, min]) => ({ k: kind(t), min, ...(PT[kind(t)] === 'escalada' && !g ? { auto: 1 } : {}) }));
    if (g || s.fitId) { const t = g && g.km ? 'correr' : g && (g.rope || (g.act && !g.reps)) ? 'escalada' : s.type, p = l.find(x => PT[x.k] === t) || l[0]; if (g) p.garmin = g; if (s.fitId) p.fitId = s.fitId; }
  }
  l.forEach(p => { if (p.fitId && !p.st) p.st = (p.fitId + FIT_EPOCH) * 1000; if (p.st && !p.en) p.en = p.st + p.min * 6e4; });
  return l;
}
function putParts(o, l) {
  l = l.map(({ auto, cl, ex, ...p }) => p);
  const t = {}; l.forEach(p => { t[PT[p.k]] = (t[PT[p.k]] || 0) + p.min; });
  o.duration = l.reduce((a, p) => a + p.min, 0); o.type = Object.keys(t).sort((x, y) => t[y] - t[x])[0];
  if (Object.keys(t).length > 1) o.split = t; else delete o.split;
  delete o.garmin; delete o.fitId;
  if (l.length === 1) { const { garmin, fitId, ...p } = l[0]; if (garmin) o.garmin = garmin; if (fitId) o.fitId = fitId; l = [p]; }
  o.parts = l; return o;
}
const partsName = l => Object.keys(KN).filter(k => l.some(p => p.k === k)).map(k => KN[k]).join(' + ');
const partsTxt = l => l.map(p => `${KN[p.k]} ${p.min} min`).join(' · ');
const fitIds = s => [...new Set([s.fitId, ...(s.fits || []), ...(s.parts || []).map(p => p.fitId)].filter(x => x != null))];
// On és una activitat del rellotge ja importada: ok = amb totes les dades (o treta expressament)
function fitHit(id) {
  if (S.active && fitIds(S.active).includes(id)) return { s: S.active, ok: true };
  const s = S.sessions.find(x => fitIds(x).includes(id)); if (!s) return null;
  const p = partsOf(s).find(x => x.fitId === id); return { s, ok: !p || !!(p.garmin || {}).v };
}
// La sessió repartida en activitats, cada una com si fos una sessió amb els seus minuts, vies, exercicis i dades del rellotge
function segs(s) {
  if (!s.parts && !s.split) return [s];
  const l = partsOf(s), has = k => l.some(p => p.k === k), both = has('bloc') && has('autos'), rest = l.find(p => p.k === 'gym') || l.find(p => p.k !== 'correr') || l[0];
  return l.map(p => ({ ...s, parts: undefined, split: undefined, k: p.k, type: PT[p.k], duration: p.min, garmin: p.garmin,
    climbs: l.length === 1 ? s.climbs : PT[p.k] !== 'escalada' ? [] : both ? (s.climbs || []).filter(c => (c.style === 'autos') === (p.k === 'autos')) : s.climbs,
    exercises: l.length === 1 ? s.exercises : (s.exercises || []).filter(e => (isRun(e) && has('correr') ? 'correr' : rest.k) === p.k) }));
}
const loadOf = s => (s.duration || 0) * (s.rpe || 0);

// ---------- Enfoc: esforç, músculs treballats i tipus d'activitat (la millora personal, més que les vies) ----------
// 7 grups musculars de l'escalada (clau, nom, kanji, color)
const MUSC = [['dits', 'Dits', '#ef5a3c'], ['esquena', 'Esquena', '#f2c14e'], ['bracos', 'Braços', '#e8913c'], ['core', 'Core', '#3fd1a4'],
  ['cames', 'Cames', '#5aa9ff'], ['espatlles', 'Espatlles', '#a46ad6'], ['antag', 'Antagonistes', '#ff7eb6']];
const MUSC_CLIMB = { dits: 1, esquena: .8, bracos: .5, core: .5, espatlles: .4, cames: .3 };
const MUSC_CAT = { 'Dits i antebraços': { dits: 1 }, 'Esquena': { esquena: 1, bracos: .4 }, 'Braços': { bracos: 1 }, 'Core': { core: 1 },
  'Cames i malucs': { cames: 1 }, 'Espatlles i estabilitzadors': { espatlles: 1 }, 'Antagonistes': { antag: 1, espatlles: .3 } };
const MUSC_HOME = { 'Megos Hang': { dits: 1 }, 'Estiraments 10 min': { cames: .3, espatlles: .3, core: .2, dits: .2 }, 'Foam roller 10 min': { cames: .5, esquena: .5 }, "Estiraments d'avantbraços": { dits: 1 }, 'Mobilitat de canells': { dits: 1 }, 'Passejar 30 min': { cames: 1 }, 'Multipack': { core: 1, cames: 1, bracos: 1, antag: 1, espatlles: .6 }, 'Hangboard a casa': { dits: 1 }, 'Dominades a la barra de casa': { esquena: 1, bracos: .5 }, 'Flexions a casa': { antag: 1, bracos: .3 },
  'Fons a la cadira': { bracos: 1, antag: .4 }, 'Esquats a casa': { cames: 1 }, 'Circuit de core a casa': { core: 1 },
  'Mobilitat a casa': { espatlles: .5, cames: .3 }, 'Estiraments a casa': { espatlles: .3, dits: .2, cames: .2 } };
// Exercicis que compta el rellotge: categoria de Garmin → nom de l'exercici a l'app (els que no hi són, amb els seus músculs a WG_MUSC)
const WG_EX = { 0: 'Press banca', 1: 'Elevacions de bessons', 3: 'Caminar amb pes', 4: 'Llenyataire', 5: 'Abdominals', 6: 'Abdominals', 7: 'Curl de bíceps amb manuelles', 8: 'Pes mort', 9: 'Obertures de pit', 10: 'Pont de glutis', 11: 'Mobilitat de malucs', 12: 'Balanceig de maluc', 13: 'Hiperextensions', 14: 'Elevacions laterals', 15: 'Curl de cames', 16: 'Elevacions de cames estirat', 17: 'Zancades', 18: 'Halterofília', 19: 'Planxa', 20: 'Salts', 21: 'Dominades', 22: 'Flexions', 23: 'Remada amb manuelles', 24: "Press d'espatlles amb manuelles", 25: 'Rotació externa amb goma', 26: "Encongiments d'espatlles", 27: 'Abdominals', 28: 'Esquats', 29: 'Cos sencer', 30: 'Extensions de tríceps amb goma' };
const WG_MUSC = { 'Caminar amb pes': { dits: 1, core: .6, cames: .4 }, 'Llenyataire': { core: 1 }, 'Pes mort': { cames: 1, esquena: .6, core: .4, dits: .3 }, 'Obertures de pit': { antag: 1 }, 'Balanceig de maluc': { cames: 1, core: .5 }, 'Hiperextensions': { core: 1, cames: .5 }, 'Elevacions laterals': { espatlles: 1 },
  'Curl de cames': { cames: 1 }, 'Halterofília': { cames: 1, espatlles: .6, esquena: .5 }, 'Salts': { cames: 1 }, "Encongiments d'espatlles": { esquena: 1 }, 'Cos sencer': { cames: 1, core: .7, espatlles: .6, esquena: .6, antag: .5, bracos: .5 }, 'Sèries del rellotge': { esquena: 1, bracos: .7, core: .7, antag: .7, cames: .7, espatlles: .6 } };
// Els estiraments guiats no compten com a múscul treballat dins d'una sessió (hi restarien pes a l'escalada)
const isStretch = n => { const g = packOf(n); return !!g && g !== 'pack'; };
function muscOf(name) {
  if (packOf(name)) return MUSC_MP[packOf(name)];
  if (WG_MUSC[name]) return WG_MUSC[name];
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
const HOME_MIN = 10, HOME_RPE = 6, HOME_RPE_BY = { 'Hangboard a casa': 7, 'Dominades a la barra de casa': 7, 'Multipack': 6, 'Megos Hang': 8, 'Estiraments globals': 2, 'Estiraments post-escalada': 2 };   // un entreno a casa compta com ~10 min a esforç 6
// Totes les activitats entre fa `to` i fa `from` dies: sessions i entrenos a casa, amb tipus, minuts, esforç, càrrega i músculs
// Dies sencers enrere (0 = avui), sense dependre de l'hora ni dels canvis d'hora
const ago = d => { const n = new Date(); return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d + 'T00:00:00')) / 864e5); };
function acts(from, to) {
  const inR = d => { const x = ago(d); return x >= from && x < to; }, out = [];
  // Una sessió amb escalada i gym compta com dues activitats, cada una amb els seus minuts
  S.sessions.filter(s => inR(s.date)).flatMap(s => s.parts ? segs(s) : !s.split ? [s] : Object.entries(s.split).map(([type, duration]) => ({ ...s, type, duration, climbs: type === 'escalada' ? s.climbs : [], exercises: type === 'gym' || !s.split.gym ? s.exercises : [] }))).forEach(s => {
    const L = loadOf(s), ex = (s.exercises || []).filter(e => !isStretch(e.name) && e.name !== 'Megos Hang' && muscOf(e.name)), parts = ex.map(e => muscOf(e.name)), names = ex.map(e => e.name);
    if (s.type === 'escalada' || (s.climbs || []).length) { parts.unshift(MUSC_CLIMB); names.unshift(''); }
    if ((s.tired || []).length) parts.push(Object.fromEntries(s.tired.map(k => [k, 1])));   // els músculs que has marcat com a cansats pesen més
    // El Megos Hang ja és dins dels minuts de la sessió: s'emporta només la part de l'esforç que li toca pel que dura
    const hg = (s.exercises || []).some(e => e.name === 'Megos Hang'), f = !hg ? 0 : parts.length ? Math.min(1, homeMin('Megos Hang') / (s.duration || 1)) : 1, R = L * (1 - f), D = MUSC_HOME['Megos Hang'];
    const m = parts.length ? spread(parts, R) : {}, x = parts.reduce((r, p, i) => fine(spread([p], R / parts.length), names[i], r), {});
    if (hg) { Object.entries(spread([D], L * f)).forEach(([k, v]) => { m[k] = (m[k] || 0) + v; }); fine(spread([D], L * f), 'Megos Hang', x); }
    const type = TYPES[s.type] ? s.type : 'escalada';
    out.push({ type, k: type === 'escalada' ? isRope(s) ? 'autos' : 'bloc' : type, date: s.date, min: s.duration || 0, rpe: s.rpe || 0, load: L, m, x });
  });
  (S.homeLog || []).filter(h => inR(h.date)).forEach(h => {
    const mn = h.min || HOME_MIN, rp = h.rpe || HOME_RPE_BY[h.name] || HOME_RPE, L = mn * rp, p = h.g ? MUSC_MP[h.g] : muscOf(h.name);
    out.push({ type: 'casa', k: 'casa', date: h.date, min: mn, rpe: rp, load: L, m: p ? spread([p], L) : {},
      x: h.g || h.name === 'Multipack' ? Object.fromEntries(Object.entries(fineMp(h.g || 'pack')).map(([k, v]) => [k, v * L])) : p ? fine(spread([p], L), h.name) : {} });
  });
  return out;
}
const muscSum = list => { const r = {}; list.forEach(a => Object.entries(a.m).forEach(([k, v]) => { r[k] = (r[k] || 0) + v; })); return r; };
const actSum = list => {
  const min = list.reduce((a, x) => a + x.min, 0), load = list.reduce((a, x) => a + x.load, 0);
  return { n: list.length, min, load, rpe: min ? load / min : 0 };
};
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}<small> h </small>${m % 60 ? pad2(Math.round(m % 60)) : ''}` : `${Math.round(m)}<small> min</small>`;
const trend = (a, b) => !b || Math.abs(Math.round((a - b) / b * 100)) < 1 ? '' : `<em class="tr ${a > b ? 'up' : 'dn'}">${a > b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))} %</em>`;
const ACT_COL = { escalada: 'var(--accent-soft)', gym: '#f2c14e', casa: '#3fd1a4', correr: '#5aa9ff' };
// Barres de músculs: cada grup amb la seva part de la càrrega (els que no has tocat queden apagats)
function muscBars(ms) {
  const mx = Math.max(1, ...Object.values(ms)), tot = Object.values(ms).reduce((a, b) => a + b, 0) || 1;
  return `<div class="mbars">${MUSC.map(([k, n, c]) => { const v = ms[k] || 0;
    return `<div class="mb ${v ? '' : 'off'}" style="--mc:${c}"><i></i><span>${n}</span><b><u style="width:${(v / mx * 100).toFixed(1)}%"></u></b><em>${v ? Math.round(v / tot * 100) + '%' : '—'}</em></div>`; }).join('')}</div>`;
}
const actChips = list => {
  const by = {}; list.forEach(a => { (by[a.type] = by[a.type] || { n: 0, min: 0 }); by[a.type].n++; by[a.type].min += a.min; });
  return Object.keys(TYPES).filter(t => by[t]).map(t => `<span class="achip" style="--ac:${ACT_COL[t]}"><i></i>${TYPES[t]}<b>${by[t].n}×</b><small>${Math.round(by[t].min)} min</small></span>`).join('');
};
// Zona bona: l'esforç que et convé cada setmana per millorar sense passar-te. Surt de les 4 setmanes anteriors i s'hi adapta:
// si vas quedar dins, puja una mica; si et vas passar, afluixa; i la d'ara també baixa si estàs cansat o tens dolor. No canvia més d'un 12 % per setmana.
const Z_LO = .85, Z_HI = 1.2, Z_MAX = 1.5;
function effortZone(pain) {
  const first = Math.max(-1, ...[...trainedDates()].map(ago)), n = Math.min(30, Math.floor(first / 7) + 1); if (first < 21) return null;
  const w = Array(n).fill(0); acts(0, n * 7).forEach(a => { w[Math.floor(ago(a.date) / 7)] += a.load; }); w.reverse();   // de la més antiga a la d'ara
  const c = [], min = 150;
  w.forEach((_, i) => {
    if (!i) return c.push(Math.max(min, w.slice(0, 4).reduce((a, b) => a + b, 0) / Math.min(4, n)));
    const s = Math.max(0, i - 4), l = w.slice(s, i).map((x, j) => Math.min(x, c[s + j] * Z_MAX)), q = w[i - 1] / c[i - 1], f = q > Z_MAX ? .85 : q > Z_HI ? .95 : q >= Z_LO ? 1.06 : 1;
    const v = c[i - 1] * .6 + l.reduce((a, b) => a + b, 0) / l.length * f * .4; c.push(Math.max(min, c[i - 1] * .88, Math.min(c[i - 1] * 1.12, v)));
  });
  const k = c.length - 1, b = wellBad(); c[k] *= Math.max(.8, (b > 1 ? .85 : b ? .93 : 1) * (pain >= 5 ? .85 : 1) * (deloadAsk() ? .8 : 1));   // si toca descarregar, també baixa
  return [...Array(8)].map((_, i) => c[k - 7 + i] || 0);
}
// Esforç de 8 setmanes en línia, amb la zona bona de cada setmana
function estLine(wk, back, z) {
  const zi = z.map((b, i) => b ? i : -1).filter(i => i >= 0);
  const mx = Math.max(1, ...wk, ...z.map(b => b * Z_HI)) * 1.04, X = i => 12 + i * 272 / 7, Y = v => 138 - v / mx * 122;
  const st = (v, b) => !b ? ['', '#a39a8c'] : v > b * Z_MAX ? ['massa', '#e86a62'] : v > b * Z_HI ? ['fort', '#f2c14e'] : v < b * Z_LO ? ['suau', '#6fb4ff'] : ['al punt', '#3fd1a4'];
  const cs = wk.map((v, i) => st(v, z[i])), P = wk.map((v, i) => [X(i), Y(v)]), ln = smooth(P);
  const gx = (id, x1, x2, s) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1.toFixed(1)}" y1="0" x2="${x2.toFixed(1)}" y2="0">${s}</linearGradient>`;
  return `<p class="chr" aria-live="polite">Esforç: ${Math.round(wk[7])}</p><svg class="chs" viewBox="0 0 296 146" role="img" aria-label="Esforç de les últimes 8 setmanes">
    <defs>${gx('esl', X(0), X(7), cs.map((c, i) => `<stop offset="${(i / 7).toFixed(3)}" stop-color="${c[1]}"/>`).join(''))}
      <linearGradient id="esa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="esm"><rect width="296" height="146" fill="url(#esa)"/></mask></defs>
    ${zi.length > 1 ? `<path class="ezn" d="${smooth(zi.map(i => [X(i), Y(z[i] * Z_HI)]))}L${smooth(zi.map(i => [X(i), Y(z[i] * Z_LO)]).reverse()).slice(1)}Z"/>` : ''}
    <path fill="url(#esl)" mask="url(#esm)" d="${ln}L${X(7)},144L${X(0)},144Z"/>
    <path class="eln" stroke="url(#esl)" d="${ln}"/>
    ${P.map(([x, y], i) => `<g class="chp${i === 7 ? ' ara' : ''}" data-t="${chDay(back((7 - i) * 7 + 6))} – ${chDay(back((7 - i) * 7))}: ${Math.round(wk[i])}${cs[i][0] ? ` · ${cs[i][0]}` : ''}"><rect x="${(x - 19.4).toFixed(1)}" y="0" width="38.8" height="146"/><line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="6" y2="144"/>${i === 7 ? `<circle class="halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" style="fill:${cs[i][1]}"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === 7 ? 6 : 4}" style="fill:${cs[i][1]}"/></g>`).join('')}</svg>
    <div class="wkl"><span>${chDay(back(55))}</span>${zi.length > 1 ? '<span class="ezl"><i></i>zona bona</span>' : ''}<span>ara</span></div>`;
}
// Corba suau que passa per tots els punts sense passar-se'n mai per sobre ni per sota
function smooth(p) {
  const n = p.length, F = v => v.toFixed(1); if (n < 2) return `M${p.map(q => q.map(F)).join(' ')}`;
  const d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return `M${F(p[0][0])},${F(p[0][1])}` + p.slice(1).map((q, i) => { const a = p[i], h = (q[0] - a[0]) / 3; return `C${F(a[0] + h)},${F(a[1] + m[i] * h)} ${F(q[0] - h)},${F(q[1] - m[i + 1] * h)} ${F(q[0])},${F(q[1])}`; }).join('');
}
// Inici · Estat: com va la setmana respecte del que fas de costum, els dies entrenats i l'esforç de les últimes 8 setmanes
function viewEstat() {
  const m = metrics(), st = streakStats(), target = st.planned || S.profile.days || 3, hu = hurtOn()[0], z = effortZone(hu ? 5 : m.pain) || Array(8).fill(0), r = z[7] ? m.l7 / z[7] : 0, dset = trainedDates(), ti = (new Date().getDay() + 6) % 7;
  const back = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return ymd(d); };
  const [name, cls] = !r ? ['', ''] : r > Z_MAX ? ['Massa càrrega', 'bad'] : r > Z_HI ? ['Setmana forta', 'warn'] : r < Z_LO ? ['Setmana suau', 'low'] : ['Al punt', 'ok'];
  const lo = Math.ceil(z[7] * Z_LO), hi = Math.round(z[7] * Z_HI), v = Math.round(m.l7), wk = [...Array(8)].map((_, i) => actSum(acts((7 - i) * 7, (8 - i) * 7)).load), any = wk.some(Boolean);
  const days = 'dl dt dc dj dv ds dg'.split(' ').map((n, i) => { const on = i <= ti && dset.has(back(ti - i)), pl = planDay(i).length; return `<i class="${on ? 'on' : pl && i >= ti ? 'pl' : ''}${i === ti ? ' now' : ''}"><u>${on ? ic('check') : ''}</u><small>${n}</small></i>`; }).join('');
  return `<div class="card chc est"><div class="cardhead"><h2>Estat</h2>${deloadOn() ? '<span class="tag ok">Descàrrega</span>' : ''}${m.pain >= 5 ? `<span class="tag bad">Dolor ${m.pain}/10</span>` : ''}</div>
    ${hu ? `<div class="esh bad"><b>Recupera't</b><span>Lesió · dia ${hurtDay(hu)}</span></div>` : deloadOn() ? `<div class="esh ok"><b>Afluixa</b><span>Fins a ${S.deload.cap} d'esforç</span></div>` : r || z[7] ? `<div class="esh ${cls || 'low'}"><b>${name || 'Setmana suau'}</b><span>${r > Z_HI ? `${v - hi} per sobre de la zona bona` : r < Z_LO ? `Et falten ${Math.max(1, lo - v)} d'esforç per la zona bona` : 'Dins de la zona bona'}</span></div>
    <div class="esg" role="img" aria-label="${name || 'Setmana suau'}"><u style="left:${Math.max(2, Math.min(98, r * 50)).toFixed(1)}%"></u></div>` : ''}
    <div class="esw"><div class="esd" role="img" aria-label="${st.thisWeek} de ${target} dies aquesta setmana">${days}</div><div class="esn"><b>${st.thisWeek}<small>/${target}</small></b><span>dies</span></div></div>
    ${st.streak > 1 ? `<div class="ess"><svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="flg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d03a23"/><stop offset=".6" stop-color="#ee6a2c"/><stop offset="1" stop-color="#f2b84b"/></linearGradient></defs><path d="M12 1.5c.6 4.2 6.2 6.6 6.2 12.7a6.2 6.2 0 0 1-12.4 0c0-3 1.8-4.6 2.4-7.4 1.9 1.1 3 2.3 3.2 4.3 1.2-2.6 1.1-6.2.6-9.6z" fill="url(#flg)"/><path d="M12 22.2a3.3 3.3 0 0 1-3.3-3.3c0-2.1 1.9-3.2 3.3-5.3 1.4 2.1 3.3 3.2 3.3 5.3a3.3 3.3 0 0 1-3.3 3.3z" fill="#f7dc8a"/></svg><b>${st.streak}</b> setmanes seguides</div>` : ''}
    ${any ? `<div class="esc">${estLine(wk, back, z)}</div>` : ''}</div>`;
}
// Inici: el que has treballat els últims 7 dies (esforç, temps, intensitat, activitats i músculs) comparat amb els 7 anteriors
function viewFocus() {
  const a = acts(0, 7), p = acts(7, 14), c = actSum(a), q = actSum(p);
  if (!a.length && !p.length) return `<div class="card focus"><h2>Aquesta setmana</h2><div class="empty">${eyeSvg()}Encara no hi ha entrenaments</div></div>`;
  return `<div class="card focus"><div class="cardhead"><h2>Últims 7 dies</h2></div>
    <div class="stats tot">
      <div class="stat"><b>${Math.round(c.load)}</b><span>esforç</span>${trend(c.load, q.load)}</div>
      <div class="stat"><b>${fmtMin(c.min)}</b><span>temps</span>${trend(c.min, q.min)}</div>
      <div class="stat"><b>${c.rpe ? c.rpe.toFixed(1) : '—'}<small>/10</small></b><span>intensitat</span>${trend(c.rpe, q.rpe)}</div></div>
    ${a.length ? `<div class="achips">${actChips(a)}</div>` : ''}
    ${a.length ? bodyMap(a) : ''}</div>`;
}
// Dies amb algun entrenament (sessió o a casa)
const trainedDates = () => new Set([...S.sessions, ...(S.homeLog || [])].map(x => x.date));
function metrics() {
  const l7 = actSum(acts(0, 7)).load, l28 = actSum(acts(0, 28)).load;
  // La ràtio aguda:crònica només té sentit amb ~3 setmanes d'historial
  const enough = [...trainedDates()].some(d => ago(d) >= 21);
  const acwr = enough && l28 ? l7 / (l28 / 4) : 0;
  const recent = S.sessions.filter(s => { const d = ago(s.date); return d >= 0 && d < 7; });
  const pain = Math.max(0, ...recent.map(s => Math.max(0, ...Object.values(s.pain || {}))));
  const sends = S.sessions.flatMap(s => s.climbs || []).filter(c => c.result !== 'projecte'); // les vies antigues "intent" no compten
  const best = sends.length ? gradeAt(Math.max(...sends.map(c => gi(c.grade)))) : '—';
  return { l7, l28, acwr, pain, best, count7: new Set(acts(0, 7).map(a => a.date)).size };
}

// ---------- Navegació ----------
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
// Barra inferior: una sola bombolla (amb la seva lloma) que llisca d'una pestanya a l'altra, i la icona nova es dibuixa a sobre
$('tabs').insertAdjacentHTML('afterbegin', '<i class="nb" aria-hidden="true"></i>');
document.querySelectorAll('#tabs svg > *').forEach(e => e.setAttribute('pathLength', 1));
const TAB_ORDER = ['home', 'session', 'timer', 'history', 'health', 'plan', 'profile'];
// Animació d'entrada: només en canviar de pestanya (render() també es crida en desar o editar dades)
function animateIn(dir) {
  const v = $('view'), t = document.querySelector('.ttl');
  [...v.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 9)));
  [v, t].forEach(el => { if (el) { el.style.setProperty('--dir', dir); el.classList.remove(el === v ? 'enter' : 'swap'); void el.offsetWidth; el.classList.add(el === v ? 'enter' : 'swap'); } });
  const nav = $('tabs');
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
  if (!same) petMove(t);
  tab = t; planOff = {}; planSel = -1; planAdd = -1; planCopy = false; planClearAsk = false; pd = null; profEdit = false; if (t !== 'history') calOpen = null;
  if (t !== 'timer' && !itvRun) hgView = false;
  if (t !== 'timer' && mp) mpStop();
  if (t !== 'session' && t !== 'timer') startAsk = false;
  // El temporitzador no té botó propi (s'hi arriba des de la sessió): la barra manté "Sessió" il·luminada
  const navT = t === 'timer' ? 'session' : t;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === navT));
  { const bs = [...document.querySelectorAll('#tabs button')]; $('tabs').style.setProperty('--k', bs.findIndex(b => b.dataset.tab === navT)); }
  $('title').textContent = { home: 'Inici', session: 'Sessió', timer: 'Temporitzador', history: 'Historial', health: 'Salut', plan: 'Pla d\'entrenament', profile: 'Perfil' }[t];
  render();
  if (!same) animateIn(dir);
}
// Banner de paper a la part de dalt de cada pestanya (mateix estil que l'inici): kanji vertical, ull, segell
function banner() {
  let k, label, big, sub = '', subHtml = '';
  if (tab === 'session') {
    const a = S.active;
    label = a ? (TYPES[a.type] || 'Escalada') : 'Avui';
    if (a && a.fin && a.parts) { label = partsName(a.parts); big = chMin(a.parts.reduce((x, p) => x + p.min, 0)); }
    else if (!a) big = picking ? 'Escalfament' : 'Sessió';
    else if (a.type === 'correr') big = `${((a.garmin || {}).km || 0).toFixed(1).replace('.', ',')} km`;
    else if (a.type !== 'escalada') { const n = (a.exercises || []).length; big = `${n} ${n === 1 ? 'exercici' : 'exercicis'}`; }
    else { const n = a.climbs.length; big = `${n} ${n === 1 ? 'via' : 'vies'}`; }
  } else if (tab === 'history') {
    const all = acts(0, 1e6), n = all.length; label = 'Total'; big = `${n} ${n === 1 ? 'entreno' : 'entrenos'}`; sub = n ? `${Math.round(actSum(all).min / 60)} h entrenades` : '';
    if (calOpen) { const d = new Date(calOpen + 'T00:00:00'); label = 'Dia'; big = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toLowerCase()}`; sub = `${d.getFullYear()}`; }
  } else if (tab === 'health') {
    const f = foodSum(today()), sl = wLast('sl'), h = sl ? fmtH(sl).replace(/<[^>]+>/g, '') : '';
    label = 'Avui'; big = f ? `${fmtN(f.kcal)} kcal` : h || 'Salut'; sub = f ? h && `${h} de son` : h ? 'de son' : '';
  } else if (tab === 'plan') {
    const st = streakStats(), n = DAY_NAMES.reduce((a, _, i) => a + planDay(i).length, 0);
    label = 'Setmana'; big = `${st.planned}/7 dies`; sub = n ? `${n} exercicis` : '';
  } else if (tab === 'profile') {
    const pr = S.profile, n = pr.since ? new Date().getFullYear() - +pr.since : 0;
    label = gName() ? `${orbHtml(gs().eq, 20, 'live')}<span class="oname">${esc(gName())}</span>` : pr.maxGrade; big = pr.name || 'El teu nom';
    // Més dibuix que text: icona de l'objectiu, barretes dels dies i el color del nivell
    subHtml = `<div class="pbadges" aria-label="${esc({ bloc: 'Bloc', via: 'Via', mix: 'Mixt' }[pr.goal] || '')}, ${pr.days} dies per setmana">
      <div class="pb"><i class="pf-dot" style="--c:${COLORS[(pr.maxGrade || '').split(' ')[0]] || '#888'}"></i><small>nivell</small></div>
      <div class="pb">${ic(pr.goal)}<small>estil</small></div>
      <div class="pb"><span class="pf-days">${[...Array(7)].map((_, i) => `<i class="${i < pr.days ? 'on' : ''}"></i>`).join('')}</span><small>dies</small></div>
      ${n > 0 ? `<div class="pb"><b>${n}</b><small>${n === 1 ? 'any' : 'anys'}</small></div>` : ''}</div>`;
  } else return '';
  return `<div class="hero banner b-${tab}"><span class="vert" aria-hidden="true"></span>${tab === 'profile' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="handimg" src="ma.png" alt=""></div>`
      : tab === 'session' && !S.active && picking ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="fist" src="art/puny.png" alt=""></div>`
      : tab === 'session' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="sun" src="sol.png" alt=""><img class="mtn" src="muntanya.png" alt=""></div>`
      : tab === 'history' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="cloud" src="nuvol.png" alt=""><img class="column" src="columna.png" alt=""></div>`
      : tab === 'health' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="medi" src="art/meditacio.png" alt=""></div>`
      : tab === 'plan' ? `<div class="scene" aria-hidden="true"><svg class="ring" viewBox="0 0 200 200">${RING}</svg><img class="torii" src="torii.png" alt=""></div>`
      : artSvg(tab)}
    <div class="date">${label}</div><div class="big">${esc(big)}</div>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${subHtml}<span class="hanko" aria-hidden="true">${ic(BANNER_SEAL[tab])}</span></div>`;
}
// Il·lustracions de tinta com a fons suau d'algunes targetes (segons el títol)
const CARD_ART = { 'Estat': 'mussol', 'Escalada d\'avui': 'mans-pinca', 'Força de dits': 'mans-pinca', 'Afegir via': 'mans-roca', 'Progressió': 'catedral', 'Recordatoris': 'lluna', 'Lesions': 'espina', 'Son i recuperació': 'mussol' };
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
  const v = $('view'), html = banner() + { home: viewHome, session: viewSession, timer: viewItv, history: viewHistory, health: viewHealth, plan: viewPlan, profile: viewProfile }[tab]();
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
  cosSoon();
  petsSync();
}

// Un exercici del pla ja està fet avui? (a casa: apuntat; escalada: hi ha sessió d'escalada; gym: surt en una sessió d'avui)
function dtiName(b) { const p = b.closest('.hday').querySelector('.dtn'), on = p.textContent !== b.dataset.n; p.textContent = on ? b.dataset.n : ''; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', on && x === b)); }
function doneToday(name) {
  if (isHomeEx(name)) return homeOn(name).length > 0 || S.sessions.some(s => s.date === today() && (s.exercises || []).some(e => e.name === name)) || !!(S.active && S.active.date === today() && (S.active.extra || []).includes(name));
  const ss = S.sessions.filter(s => s.date === today());
  return isClimbEx(name) ? ss.some(s => s.type === 'escalada' || (s.split && s.split.escalada)) : ss.some(s => (s.exercises || []).some(e => e.name === name));
}
// ---------- Inici ----------
function viewHome() {
  const todayIdx = (new Date().getDay() + 6) % 7;
  const items = planDay(todayIdx), left = items.filter(n => !doneToday(n)).length;
  const dt = new Date().toLocaleDateString('ca-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  return `
  ${hurtHome()}${testHome()}<div class="hero">
    <span class="vert" aria-hidden="true"></span>${eyeSvg()}
    <div class="date">${S.profile.name ? `${esc(S.profile.name)} · ` : ''}${dt}</div>
    <div class="big">${S.active ? S.active.edit ? 'Per completar' : 'Sessió en curs' : !items.length ? 'Dia de descans' : left ? 'Avui toca' : 'Fet per avui'}</div>
    <p class="sub">${!items.length ? '' : left === items.length || !left ? `${items.length} ${items.length === 1 ? 'exercici' : 'exercicis'}` : `Et ${left === 1 ? 'queda' : 'queden'} ${left} de ${items.length}`}</p>
    <span class="hanko" aria-hidden="true">${ic('eye')}</span>
    ${S.active ? `<button class="start" onclick="go('session')">${S.active.edit ? 'Completar' : 'Continuar'} sessió ${arrow}</button>` : `<button class="start" onclick="startSession()">Començar sessió ${arrow}</button>`}
  </div>
  ${viewDeload()}
  <div class="card day hday ${items.length ? '' : 'rest'}"><img class="lily" src="lliri.png" alt="" aria-hidden="true">
    <h2><span class="wd" aria-hidden="true">${new Date().getDate()}</span>${DAY_NAMES[todayIdx]}</h2>
    ${items.length ? (() => {
      // Imatges en lloc de la llista de noms; en tocar-ne una, en surt el nom
      return `<div class="dti">${items.map(i => `<button class="${doneToday(i) ? 'ok' : ''}" aria-label="${esc(i)}${doneToday(i) ? ', fet' : ''}" data-n="${esc(i)}" onclick="dtiName(this)">${EXIMG[i] ? exIcon(i) : ic(isHomeEx(i) ? 'home' : isClimbEx(i) ? 'bloc' : 'star')}${doneToday(i) ? ic('check') : injRisk(i) ? warnI() : ''}</button>`).join('')}</div><p class="dtn" aria-live="polite"></p>`;
    })() : `<button class="small" onclick="go('plan')">+ Afegir al pla</button>`}
  </div>
  ${viewFocus()}
  ${injList().map(j => `<div class="card day"><h2>Rehab · ${injName(j)}</h2>
    ${phaseBar(j.phase)}
    <p class="muted" style="margin:8px 0">Fase ${j.phase}/${REHAB.length} · ${injChecks(j).length}/${REHAB[j.phase - 1].ex.length} fets</p>
    <button class="small" onclick="go('plan')">Obrir</button></div>`).join('')}
  ${viewEstat()}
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
// En començar, primer es tria on ets: El pati (escalada i gym) o A casa (només els 3 entrenos de casa)
let startAsk = false;   // false, 'on' (tria el lloc) o 'home' (llista de casa)
function startSession() {
  if (S.active) return go('session');
  startAsk = 'on'; go('session'); scrollTo(0, 0);
}
function chooseStart(k) {
  if (k === 'home') { startAsk = 'home'; render(); scrollTo(0, 0); return; }
  startAsk = false; beginSession();
  // El pati: si avui el pla només té gym, la sessió s'obre ja a Gym
  const p = planDay((new Date().getDay() + 6) % 7).filter(n => !isHomeEx(n));
  if (p.length && !p.some(isClimbEx)) setType('gym');
}
function viewStartAsk() {
  if (startAsk === 'home') return viewHomeCard(HOME_EX()) + `<button class="small" style="width:100%" onclick="startAsk='on';render()">${ic('left')}Canviar de lloc</button>`;
  return `${hurtWarn()}<div class="card startask"><h2>On ets?</h2>
    <div class="tiles two big"><button onclick="chooseStart('pati')">${ic('pati')}<span>El pati<small>Escalada · Gym</small></span></button><button onclick="chooseStart('home')">${ic('home')}<span>A casa<small>${HOME_EX().length} entrenos</small></span></button></div>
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
      <img class="inkw zen" src="art/meditacio.png" alt=""><span class="wz-seal" aria-hidden="true">${ic('check')}</span></div>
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
  const want = !!(S.active || tsw || itvRun || mp || (wz && wz.phase !== 'intro' && wz.phase !== 'done'));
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
  itvSeq++;
  itvDone = false;
  audioOn();   // desbloqueja l'àudio amb el toc de l'usuari (al mòbil, si no, el primer pit pot no sonar o arribar tard)
  itvRun = { phase: 'ready', rep: 1, set: 1, end: Date.now() + 3000, last: null, warned: false };
  clearTimeout(itvTimer); itvTick(); wakeSync();
}
// En acabar, torna sol a la Sessió, si entremig no s'ha començat res més
let itvSeq = 0;
function itvBack() { const q = itvSeq; setTimeout(() => { if (q === itvSeq && !itvRun && !mp && tab === 'timer') go('session'); }, 2600); }
function itvStop() {
  clearTimeout(itvTimer); itvRun = null; itvSync(); wakeSync();
  // Entreno a casa (fora de la sessió): queda apuntat i torna a la pestanya Sessió
  if (itvDone && itvFrom && itvFrom.tab === 'casa') {
    const nm = itvFrom.name; homeAdd(nm, { min: Math.max(1, Math.round((itv.sets * (itv.reps * itv.work + (itv.reps - 1) * itv.rest) + (itv.sets - 1) * itv.setRest) / 60)) }); itvFrom = null; itvSync();
    toast(`+${G_HOME} tirades · ${homeOn(nm).length}/${homeMax(nm)}`);
    if (tab !== 'timer') render(); else itvBack();
    return;
  }
  // Si el temporitzador s'ha acabat sol i venia d'un exercici de la sessió (ex. l'hangboard), el marca fet i torna sol
  if (itvDone && itvFrom && itvFrom.tab === 'session' && S.active) {
    const a = S.active; if (SES_EX.includes(itvFrom.name)) sesExMark(itvFrom.name, true); else { a.gymDone = a.gymDone || {}; a.gymDone[itvFrom.name] = true; }
    // Premi: 10 tirades del gacha, una vegada per sessió
    const paid = !a.hangPaid; if (paid) { a.hangPaid = true; gs().wbonus += G_HANG_BONUS; }
    syncGym(); itvFrom = null; itvSync();
    toast(paid ? `+${G_HANG_BONUS} tirades` : 'Fet');
    if (tab !== 'timer') render(); else itvBack();
  }
}
// Timers predefinits per a exercicis concrets (treball, descans, repeticions, sèries, descans entre sèries)
const HANGBOARD_EX = 'Hangboard a casa';
const EX_PRESETS = {
  // Megos Hang: 5 × 7 s penjat / 3 s descans, 4 cops, amb 3 min entre sèries
  'Megos Hang': { work: 7, rest: 3, reps: 5, sets: 4, setRest: 180 },
  [HANGBOARD_EX]: { work: 10, rest: 50, reps: 10, sets: 1, setRest: 0 },
  // Dominades: 10 sèries de 30 s d'activitat amb 1 min de descans
  'Dominades a la barra de casa': { work: 30, rest: 60, reps: 10, sets: 1, setRest: 0 }
};
let itvFrom = null;   // d'on s'ha obert el temporitzador (per tornar-hi sol en acabar)
const G_HANG_BONUS = 30;
let hgView = false;    // pantalla visual de l'entrenament guiat (es manté fins que surts, per veure el final)
// Obre el temporitzador ja preparat per a un exercici del gym/casa de la sessió, i el comença de seguida
function startExTimer(i, name) {
  const p = EX_PRESETS[name]; if (!p) return; if (itvRun) return go('timer');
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
        <span class="hg-win" aria-hidden="true">${ic('check')}<em>+${itvFrom && itvFrom.tab === 'session' ? G_HANG_BONUS : G_HOME}<small>${ic('star')}</small></em></span></div></div>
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
    if (Date.now() - t0 < 1500) sndEnd();   // si el mòbil ha estat adormit, no sonen de cop totes les fases passades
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
  const el = $('clock'); if (el && !S.active.past) { const m = sessMs(S.active); el.textContent = fmt((m[S.active.type] || 0) / 1000); document.querySelectorAll('[data-clk]').forEach(x => { x.textContent = fmt((m[x.dataset.clk] || 0) / 1000); }); }
  const r = $('rest');
  if (r) {
    const left = (restEnd - Date.now()) / 1000;
    r.textContent = restEnd ? (left > 0 ? 'Descans ' + fmt(left) : 'Som-hi!') : '';
  }
}
let restT = null;
function startRest(sec) {
  audioOn(); clearTimeout(restT); restEnd = Date.now() + sec * 1000; tick();
  restT = setTimeout(() => { if (S.active && restEnd && Date.now() >= restEnd - 500) sndEnd(); }, sec * 1000);
}

// Pestanya Sessió sense sessió en curs: què toca avui i com va la darrera
function viewSessionIdle() {
  const items = planDay((new Date().getDay() + 6) % 7), last = S.sessions[0];
  const sd = d => d.split('-').reverse().join('/');
  const today_ = `<div class="card"><h2>Avui al pla</h2>${items.length
    ? `<ul class="list todaylist">${items.map(n => `<li class="${doneToday(n) ? 'ok' : ''}">${exLabel(n)}${doneToday(n) ? ic('check') : ''}</li>`).join('')}</ul>`
    : `<p class="muted" style="margin:0 0 12px">Dia de descans</p><button class="small" onclick="go('plan')">+ Afegir al pla</button>`}</div>`;
  const lastC = last ? `<div class="card"><h2>Última sessió</h2>
    <div class="stats"><div class="stat"><b>${ago(last.date) === 0 ? 'Avui' : ago(last.date) === 1 ? 'Ahir' : ago(last.date) < 7 ? `${ago(last.date)}<small> dies</small>` : chDay(last.date)}</b><span>${ago(last.date) > 1 && ago(last.date) < 7 ? 'fa' : TYPES[last.type] || 'Sessió'}</span></div><div class="stat"><b>${last.duration || '—'}<small>${last.duration ? ' min' : ''}</small></b><span>durada</span></div><div class="stat"><b>${last.rpe || '—'}<small>/10</small></b><span>esforç</span></div></div></div>` : '';
  return today_ + lastC;
}
// Músculs que treballa la sessió en curs (segons el tipus i els exercicis fets)
function sessMusc(a) {
  const parts = (a.exercises || []).filter(e => !isStretch(e.name)).map(e => muscOf(e.name)).filter(Boolean);
  if (a.type === 'escalada' || a.climbs.length) parts.unshift(MUSC_CLIMB);
  const m = parts.length ? spread(parts, 1) : {}, l = MUSC.filter(([k]) => m[k]).sort((x, y) => m[y[0]] - m[x[0]]);
  return l.length ? `<div class="mchips">${l.map(([k, n, c]) => `<span style="--mc:${c};--o:${(.45 + m[k] * 1.6).toFixed(2)}"><i></i>${n}</span>`).join('')}</div>` : '';
}
// Afegir vies amb un toc i la llista de les apuntades: serveix durant la sessió i a la pantalla d'acabar
const viesForm = (a, pick) => `<div class="cardhead"><h2 style="opacity:0;height:0;margin:0"></h2>
      <button class="starbtn ${pick.first ? 'on' : ''}" aria-label="Primer cop" aria-pressed="${!!pick.first}" title="Primer cop" onclick="toggleFirst(this)">${ic('star')}</button></div>
    ${tilePick('style', STYLES, pick.style || 'bloc', 'two')}
    ${tilePick('result', RESULTS, pick.result || 'flash', 'three')}
    <p class="muted qhint">Toca el grau per afegir la via</p>
    <div class="qgrid">${Object.entries(COLORS).map(([c, hex]) => LEVELS.map(l => { const g = `${c} ${l}`, n = a.climbs.filter(x => x.grade === g).length;
      return `<button class="qg${l === LEVELS[1] ? ' hard' : ''}" style="--c:${hex}" onclick="quickClimb('${g}')" aria-label="Afegir ${g}"><i></i><span>${c}<small>${l}</small></span>${n ? `<em>${n}</em>` : ''}</button>`; }).join('')).join('')}</div>
    <ul class="list qlist">${a.climbs.map((c, i) => [c, i]).reverse().map(([c, i]) => `<li><span>${dot(c.grade)}<b>${c.grade}</b> <span class="ics">${ic(c.style)}${ic(c.result)}${c.first ? ic('star') : ''}</span></span>
      <button class="small danger" aria-label="Esborrar" onclick="S.active.climbs.splice(${i},1);save();render()">${ic('x')}</button></li>`).join('')}</ul>`;
function viewSession() {
  const a = S.active;
  if (picking) return viewWarmups();
  const run = itvRun ? `<button class="card runcard" onclick="go('timer')">${ic('play')}<b>Timer en marxa</b><span>Tornar-hi</span>${ic('right')}</button>` : '';
  if (a && a.fin) return viewFinish(a);
  if (!a && startAsk) return run + viewStartAsk();
  if (run && !a) return run + viewHomeCard() + viewSessionIdle();
  if (!a) return `<div class="card"><button class="primary" style="width:100%" onclick="startSession()">${ic('play')}Començar sessió</button>${pastAsk ? '' : viewPastAsk()}</div>${pendCard()}${pastAsk ? viewPastAsk() : ''}${viewHomeCard()}${viewSessionIdle()}`;
  const pick = a.pick || (a.pick = { color: 'Verd', level: 'fàcil', style: isRope(a) ? 'autos' : 'bloc' });
  return run + `
  <div class="card">
    <div class="seg stabs">${Object.entries(TYPES).filter(([t]) => (t !== 'casa' && t !== 'correr') || a.type === t).map(([t, n]) => `<button class="${a.type === t ? 'on' : ''}" aria-pressed="${a.type === t}" onclick="setType('${t}')">${n}${a.past ? '' : `<small data-clk="${t}">00:00</small>`}</button>`).join('')}</div>
    ${sessMusc(a)}
    ${a.past ? `<p class="pasth">${ic('back')}<b>${dayLong(a.date)}</b></p><label>Durada (min)</label><input type="number" min="1" inputmode="numeric" value="${a.dur}" onchange="S.active.dur=Math.max(1,+this.value||1);save()">` : `${Array.isArray(a.warmup) ? `<p class="wudone">${ic('check')}Escalfament fet</p>` : `<button class="small wubtn" onclick="openWarmup()">${ic('play')}Escalfament guiat <small>opcional · 5 min</small></button>`}
    <div class="timer" id="clock">00:00</div>
    <div class="timer rest" id="rest" style="font-size:28px"></div>
    <div class="seg">
      <button onclick="startRest(90)">1:30</button><button onclick="startRest(180)">3:00</button>
      <button onclick="startRest(300)">5:00</button><button aria-label="Tancar" onclick="restEnd=0;tick()">${ic('x')}</button>
    </div>`}
  </div>
  ${a.type === 'casa' ? '' : viewSesEx(a)}
  ${a.type === 'escalada' ? `${climbToday().length ? `<div class="card"><h2>Escalada d'avui</h2>
    <ul class="list">${climbToday().map(n => `<li>${exLabel(n)}</li>`).join('')}</ul></div>` : ''}<details class="card vdet"><summary><h2>Vies <small class="muted">${a.climbs.length || ''}</small></h2>${ic('right')}</summary>
    ${viesForm(a, pick)}
  </details>` : viewGym(a)}
  <div class="card">
    ${discardAsk
      ? `<p>Descartar sessió?</p><p class="row"><button onclick="askDiscard(false)">Cancel·lar</button>
      <button class="primary" style="background:var(--bad)" onclick="cancelSession()">Descartar</button></p>`
      : `<p class="row"><button class="danger" onclick="askDiscard(true)">Descartar</button>
      <button class="primary" onclick="finOpen()">Acabar sessió</button></p>`}
  </div>`;
}
// ---------- Tancar la sessió: tot és opcional i amb un sol toc; les respostes surten a Gràfiques ----------
const PC = { bloc: 'var(--accent-soft)', autos: '#a46ad6', gym: '#f2c14e', correr: '#5aa9ff', casa: '#3fd1a4' };
const FEEL = ['Fatal', 'Fluix', 'Normal', 'Bé', 'Genial'], SLEEP = ['Gens', 'Poc', 'Regular', 'Bé', 'Molt bé'];
const FOCUS = { forca: 'Força', resistencia: 'Resistència', tecnica: 'Tècnica', projecte: 'Projecte', volum: 'Volum', suau: 'Suau' };
const PAIN_Z = { dits: 'Dits', colzes: 'Colzes', espatlles: 'Espatlles', canells: 'Canells', esquena: 'Esquena', genolls: 'Genolls' }, PAIN_L = { 3: 'una mica', 6: 'força' };
function finOpen() { const a = S.active; a.fin = true; a.endAt = a.past ? 0 : a.watch ? a.endAt : Date.now(); delete a.parts; finParts(a); discardAsk = false; save(); render(); scrollTo(0, 0); }
// Activitats de la sessió que s'està acabant o corregint
function finParts(a) {
  if (!a.parts) {
    const sp = a.past || a.watch ? null : sessSplit(a, a.endAt), ms = a.past || a.watch ? {} : sessMs(a, a.endAt);
    a.parts = partsOf({ ...a, type: Object.keys(ms).sort((x, y) => ms[y] - ms[x])[0] || a.type, split: sp, duration: a.past ? Math.max(1, +a.dur || 60) : Math.max(1, Math.round((a.endAt - a.start) / 60000)) });
  }
  a.parts.forEach(p => { if (p.auto && PT[p.k] === 'escalada') p.k = (a.climbs || []).length && a.climbs.every(c => c.style === 'autos') ? 'autos' : 'bloc'; });
  a.pick = a.pick || { color: 'Verd', level: 'fàcil', result: 'flash', style: a.parts.some(p => p.k === 'bloc') || !a.parts.some(p => p.k === 'autos') ? 'bloc' : 'autos' };
  return a.parts;
}
// En treure una activitat (o canviar-la de tipus) se'n van les seves vies o exercicis; si la tornes a posar, tornen
function partTake(a, p) {
  if (a.parts.some(x => x.k === p.k)) return;
  const move = (k, f) => { const l = (a[k] || []).filter(f); a[k] = (a[k] || []).filter(x => !f(x)); return l; };
  if (PT[p.k] === 'escalada') { const cl = a.parts.some(x => PT[x.k] === 'escalada'); p.cl = move('climbs', c => !cl || (c.style === 'autos') === (p.k === 'autos')); }
  else p.ex = move('exercises', p.k === 'correr' ? isRun : e => !isRun(e));
}
function partGive(a, p) {
  if (p.cl) { a.climbs.push(...p.cl); delete p.cl; }
  if (p.ex) { a.exercises = [...(a.exercises || []), ...p.ex]; delete p.ex; }
  if (p.k === 'correr' && !(a.exercises || []).some(isRun)) a.exercises = [...(a.exercises || []), { name: 'Correr', load: 0 }];
}
function partDel(i) { const a = S.active, p = a.parts.splice(i, 1)[0]; partTake(a, p); (a.gone = a.gone || []).push(p); if (p.fitId) a.fits = [...new Set([...(a.fits || []), p.fitId])]; save(); render(); }
function partAdd(k) {
  const a = S.active, g = a.gone || [], i = g.findIndex(p => p.k === k), p = i < 0 ? { k, min: k === 'correr' ? 30 : 60 } : g.splice(i, 1)[0];
  a.parts.forEach(x => delete x.auto);
  a.parts.push(p); partGive(a, p); a.pick.style = PT[k] === 'escalada' ? k : a.pick.style; save(); render();
}
function partKind(i, k) {
  const a = S.active, p = a.parts[i], was = p.k; if (!KN[k] || k === was) return;
  a.parts.splice(i, 1); partTake(a, p); p.k = k; delete p.auto; if (p.cl && PT[k] === 'escalada') p.cl.forEach(c => { c.style = k; });
  const keep = PT[k] === 'escalada' ? 'ex' : 'cl', x = p[keep]; delete p[keep]; partGive(a, p); if (x) p[keep] = x;   // el que no toca queda guardat fins que es desa
  a.parts.splice(i, 0, p); if (PT[k] === 'escalada') a.pick.style = k; save(); render();
}
function partMin(i, m) { if (m > 0 && m <= 1440) { S.active.parts[i].min = Math.round(m); save(); } render(); }
// Exercicis de gym: els de la sessió, els del pla d'aquell dia i els que hi afegeixis
function finExNames(a) { const r = gymRoutine(a), l = a.exN || (a.exN = []); [...(a.exercises || []).map(e => e.name), ...(r ? r.items.map(x => x.name) : [])].forEach(n => { if (n !== 'Correr' && !l.includes(n)) l.push(n); }); return l; }
function finEx(n) {
  const a = S.active, off = a.exOff || (a.exOff = {}), i = (a.exercises = a.exercises || []).findIndex(e => e.name === n);
  if (i < 0) a.exercises.push(off[n] || { name: n, load: +(a.gymLoad || {})[n] || 0 }); else off[n] = a.exercises.splice(i, 1)[0];
  (a.gymDone = a.gymDone || {})[n] = i < 0; save(); render();
}
function finExAdd(n) { if (!n) return; if (S.active.exercises.some(e => e.name === n)) return render(); finExNames(S.active); finEx(n); }
function finKg(n, v) { const a = S.active, e = (a.exercises || []).find(x => x.name === n), kg = Math.max(0, parseFloat(String(v).replace(',', '.')) || 0); if (e) e.load = kg; else ((a.exOff = a.exOff || {})[n] = a.exOff[n] || { name: n }).load = kg; (a.gymLoad = a.gymLoad || {})[n] = kg; save(); }
function finSleep(v) { const a = S.active; if (!a.edit) return setRec('sleep', v); a.sleep = v; save(); render(); }
function finBack() { const a = S.active; delete a.fin; if (!a.watch) { delete a.endAt; delete a.parts; delete a.gone; } save(); render(); scrollTo(0, 0); }
function finSet(k, v) { const a = S.active; a[k] = a[k] === v ? undefined : v; save(); render(); }
function finTog(k, v) { const a = S.active, l = a[k] || (a[k] = []), i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); save(); render(); }
function finPain(z) { const p = S.active.pain || (S.active.pain = {}); p[z] = p[z] === 3 ? 6 : p[z] ? 0 : 3; if (!p[z]) delete p[z]; save(); render(); }
function viewFinish(a) {
  const five = (names, val, on) => `<div class="fin5">${names.map((n, i) => `<button class="${val === i + 1 ? 'on' : ''}" aria-pressed="${val === i + 1}" onclick="${on(i + 1)}"><b>${i + 1}</b><small>${n}</small></button>`).join('')}</div>`;
  const chip = (on, click, t) => `<button class="chip${on ? ' on' : ''}" aria-pressed="${!!on}" onclick="${click}">${t}</button>`;
  const ps = finParts(a), isT = a.date === today(), slp = a.sleep || (isT ? (recs().find(r => r.date === today()) || {}).sleep : 0), climb = ps.some(p => PT[p.k] === 'escalada'), gym = ps.some(p => p.k === 'gym'), w = ps.filter(p => p.garmin);
  const act = `<div class="card fin"><h2>Què has fet?</h2>${a.past || !isT ? `<p class="muted pday">${dayLong(a.date)}${a.rev && (S.rev || []).length > 1 ? ` <span class="tag">${S.rev.length - 1} més per completar</span>` : ''}</p>` : a.rev && (S.rev || []).length > 1 ? `<p class="muted pday"><span class="tag">${S.rev.length - 1} més per completar</span></p>` : ''}
    <ul class="parts">${ps.map((p, i) => `<li style="--pc:${PC[p.k]}"><select aria-label="Activitat" onchange="partKind(${i},this.value)">${Object.keys(KN).filter(k => k !== 'casa' || p.k === 'casa').map(k => `<option value="${k}" ${k === p.k ? 'selected' : ''}>${KN[k]}</option>`).join('')}</select>
      <span class="pmin"><input type="number" min="1" max="1440" inputmode="numeric" aria-label="Minuts de ${KN[p.k]}" value="${p.min}" onchange="partMin(${i},+this.value)"><small>min</small></span>
      ${ps.length > 1 ? `<button class="small" aria-label="Treure ${KN[p.k]}" onclick="partDel(${i})">${ic('x')}</button>` : ''}</li>`).join('')}</ul>
    <div class="chips padd">${['bloc', 'autos', 'gym', 'correr'].filter(k => !ps.some(p => p.k === k)).map(k => `<button class="chip" onclick="partAdd('${k}')">+ ${KN[k]}</button>`).join('')}</div></div>`;
  const wat = w.length ? `<details class="card vdet wgd"${ps.length === 1 ? ' open' : ''}><summary><h2>Del rellotge</h2>${ic('right')}</summary>${w.map(p => `${ps.length > 1 ? `<label>${KN[p.k]}</label>` : ''}${wgStats(p.garmin, p.min)}`).join('')}</details>` : '';
  const vies = climb || a.climbs.length ? `<details class="card vdet"><summary><h2>Vies <small class="muted">${a.climbs.length || ''}</small></h2>${ic('right')}</summary>
    ${viesForm(a, a.pick)}</details>` : '';
  const exs = gym || (a.exercises || []).some(e => !isRun(e) && !SES_EX.includes(e.name)) ? finExNames(a).filter(n => !SES_EX.includes(n)) : [], done = n => (a.exercises || []).find(e => e.name === n);
  const gymC = gym || exs.length ? `<details class="card vdet"><summary><h2>Exercicis <small class="muted">${exs.filter(done).length || ''}</small></h2>${ic('right')}</summary>
    <ul class="list">${exs.map(n => { const e = done(n), v = e || (a.exOff || {})[n] || {}; return `<li class="gymrow"><button class="check ${e ? 'on' : ''}" aria-label="Fet: ${esc(n)}" aria-pressed="${!!e}" data-n="${esc(n)}" onclick="finEx(this.dataset.n)">${e ? ic('check') : ''}</button>
      <span style="flex:1"><b>${exLabel(n)}</b>${v.sets ? `<small class="muted exttot">${v.sets}×${v.reps}</small>` : ''}</span>${EX_PRESETS[n] ? '' : `<input type="number" min="0" step="any" inputmode="decimal" placeholder="kg" style="width:72px" value="${v.load || ''}" aria-label="Kg: ${esc(n)}" data-n="${esc(n)}" onchange="finKg(this.dataset.n,this.value)">`}</li>`; }).join('')}</ul>
    <select class="exadd" aria-label="Afegir un exercici" onchange="finExAdd(this.value)"><option value="">+ Afegir un exercici</option>${Object.entries(PLAN_CATALOG).filter(([g]) => g !== 'Escalada' && g !== 'A casa').map(([g, l]) => `<optgroup label="${esc(g)}">${l.filter(n => n !== 'Correr' && !done(n)).map(n => `<option>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></details>` : '';
  const btn = a.edit ? `<button onclick="finLater()">${a.rev ? 'Més tard' : 'Cancel·lar'}</button>` : a.past || (a.watch && ps[0].k === 'correr') || (a.watch && ps[0].k === 'gym') ? `<button onclick="cancelSession()">${a.past ? 'Cancel·lar' : 'Descartar'}</button>` : '<button onclick="finBack()">Tornar</button>';
  return `${act}${wat}<div class="card fin"><h2>Com ha anat?</h2>
    ${five(FEEL, a.feel, v => `finSet('feel',${v})`)}
    <label>Esforç</label>${scale('rpe', a.rpe)}
    <label>Fatiga</label>${scale('fatigue', a.fatigue)}
  </div>
  <div class="card fin"><h2>Què has treballat?</h2>${sessMusc({ type: climb ? 'escalada' : '', climbs: a.climbs, exercises: a.exercises })}
    <div class="chips" style="margin-top:12px">${Object.entries(FOCUS).map(([k, n]) => chip((a.focus || []).includes(k), `finTog('focus','${k}')`, n)).join('')}</div>
    <label>Músculs més cansats</label>
    <div class="chips">${MUSC.filter(m => m[0] !== 'antag').map(([k, n]) => chip((a.tired || []).includes(k), `finTog('tired','${k}')`, n)).join('')}</div>
  </div>
  <div class="card fin"><h2>Com està el cos?</h2>
    <label>Dolor</label>
    <div class="chips">${Object.entries(PAIN_Z).map(([k, n]) => { const v = (a.pain || {})[k]; return `<button class="chip${v ? v > 3 ? ' on hurt' : ' on some' : ''}" aria-pressed="${!!v}" onclick="finPain('${k}')">${n}${v ? ` · ${PAIN_L[v] || v}` : ''}</button>`; }).join('')}</div>
    ${isT ? `<label>Com has dormit?</label>${five(SLEEP, slp, v => `finSleep(${v})`)}` : ''}
  </div>${vies}${gymC}${a.edit || a.past || a.watch ? viewSesEx(a) : ''}
  <p class="row finb">${btn}<button class="primary" onclick="finishSession()">Desar sessió</button></p>`;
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
// Cada pestanya de la sessió té el seu temps: en canviar, s'atura l'un i continua l'altre. tm = mil·lisegons ja tancats de cada tipus; sw = quan ha començat el tram actual
function sessMs(a, end = Date.now()) { const r = { ...(a.tm || {}) }; r[a.type] = (r[a.type] || 0) + Math.max(0, end - (a.sw || a.start)); return r; }
function setType(t) { const a = S.active; if (a.type === t) return; if (!a.past) { a.tm = sessMs(a); a.sw = Date.now(); } a.type = t; save(); render(); }
// Minuts de cada tipus en acabar. Un tipus amb menys d'un minut (una pestanya tocada sense voler) se suma a l'altre
function sessSplit(a, end) {
  const l = Object.entries(sessMs(a, end)).sort((x, y) => y[1] - x[1]), big = l.filter(([, v]) => v >= 60000); if (big.length < 2) return null;
  const extra = l.filter(([, v]) => v < 60000).reduce((s, [, v]) => s + v, 0); big[0][1] += extra;
  return Object.fromEntries(big.map(([k, v]) => [k, Math.max(1, Math.round(v / 60000))]));
}
// Botons de selecció (sense tornar a pintar, per no perdre el text escrit)
function segPick(key, opts, val) {
  return `<div class="seg" id="sg-${key}">${Object.entries(opts).map(([k, n]) =>
    `<button class="${val === k ? 'on' : ''}" data-v="${k}" onclick="setSeg('${key}','${k}')">${n}</button>`).join('')}</div>`;
}
// Icones de línia per a estil i resultat de la via
const BOLT = 'M13 2L5 14H11L10 22L19 9H13Z';
const IC = {
  heart: '<path d="M12 20C5 15.5 3 12 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8C21 12 19 15.5 12 20Z"/>',
  cam: '<path d="M3 8.5h4L8.8 6h6.4L17 8.5h4V19H3Z"/><circle cx="12" cy="13.3" r="3.3"/>',
  img: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M4 16.5l4.5-4.5 3.5 3.5 3-3 5 4.5"/><circle cx="15.5" cy="9" r="1.2"/>',
  bloc: '<path d="M3 19L5.5 9L11 5L17 7L21 14L19 19Z"/><path d="M11 5L12 12L17 7M12 12L19 19"/>',
  autos: '<path d="M12 3V6"/><rect x="7" y="6" width="10" height="15" rx="5"/><path d="M7 13H11"/>',
  flash: `<path d="${BOLT}"/>`,
  semiflash: `<path d="${BOLT}" fill="none"/><clipPath id="hb"><rect x="0" y="0" width="12" height="24"/></clipPath><path d="${BOLT}" fill="currentColor" clip-path="url(#hb)"/>`,
  noflash: `<path d="${BOLT}" opacity=".55"/><path d="M4 4L20 20"/>`,
  star: '<path d="M12 3L14.8 8.8L21 9.7L16.5 14.1L17.6 20.3L12 17.3L6.4 20.3L7.5 14.1L3 9.7L9.2 8.8Z"/>',
  // Icones dels segells
  mtn: '<path d="M2.500 19L9 7L13 14L15.500 10L21.500 19Z"/>', bars: '<path d="M5 20V13M12 20V5M19 20V9"/>', cal: '<path d="M4 7H20V20H4ZM4 11.500H20M8.500 3.500V7M15.500 3.500V7"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500C5 15.500 8 14 12 14S19 15.500 19.500 20.500"/>',
  eye: '<path d="M2.500 12C6 6.500 18 6.500 21.500 12C18 17.500 6 17.500 2.500 12Z"/><circle cx="12" cy="12" r="2.600"/>', sun: '<circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 2.500V4.800M12 19.200V21.500M2.500 12H4.800M19.200 12H21.500M5.300 5.300L6.900 6.900M17.100 17.100L18.700 18.700M18.700 5.300L17.100 6.900M6.900 17.100L5.300 18.700"/>',
  // Icones d'interfície (en lloc de símbols de text)
  left: '<path d="M15 5L8 12L15 19"/>',
  right: '<path d="M9 5L16 12L9 19"/>',
  via: '<path d="M9 3c7 3-7 6 0 9s7 5 0 9"/><circle cx="17" cy="5" r="1.4" fill="currentColor"/>',
  // Logo del Pati (colors propis)
  pati: '<g transform="translate(-.6 -.55) scale(.087)" stroke="none"><path fill="#8f8e8d" d="M145 27L281 253H215L145 137L75 253H9Z"/><path fill="#ffd06b" d="M79 262L121 192L143 225L148 195L163 202L167 189L210 262Z"/></g>',
  mix: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  // A casa: mateixa estètica que el logo del Pati
  home: '<g transform="translate(-.6 -.55) scale(.087)" stroke="none"><path fill="#8f8e8d" d="M145 27L281 138V253H217V170L145 111L73 170V253H9V138Z"/><path fill="#ffd06b" d="M87 262V180L145 132L203 180V262H168V210H122V262Z"/></g>',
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
      <button class="check ${done[it.name] ? 'on' : ''}" aria-label="Fet: ${esc(it.name)}" aria-pressed="${!!done[it.name]}" data-n="${esc(it.name)}" onclick="toggleGym(this.dataset.n)">${done[it.name] ? ic('check') : ''}</button>
      <span style="flex:1"><b>${exLabel(it.name)}</b>${EX_PRESETS[it.name] ? `<small class="muted exttot">${itvPresetLabel(EX_PRESETS[it.name])}</small>` : ''}</span>
      ${EX_PRESETS[it.name] ? `<button class="small" style="flex:none" onclick="startExTimer(${i},'${it.name}')">${ic('play')}Timer</button>`
        : `<input type="number" min="0" inputmode="decimal" placeholder="kg" style="width:72px" value="${load[it.name] || ''}" aria-label="Kg: ${esc(it.name)}" data-n="${esc(it.name)}" onchange="setGymLoad(this.dataset.n,this.value)">`}
    </li>`).join('')}</ul>
    <p class="muted">${Object.values(done).filter(Boolean).length}/${r.items.length} fets</p>
  </div>`;
}
// Megos Hang i estiraments dins d'una sessió al pati: queden a la sessió (a.extra), no a l'historial de casa
const SES_EX = ['Megos Hang', 'Estiraments globals', 'Estiraments post-escalada'];
function sesExMark(n, on) { const a = S.active; a.extra = (a.extra || []).filter(x => x !== n); a.exercises = (a.exercises || []).filter(e => e.name !== n); if (on) { a.extra.push(n); a.exercises.push({ name: n, load: 0 }); } save(); }
function sesExTap(n) {
  const a = S.active, on = (a.extra || []).includes(n);
  if (on || a.past || a.fin) { sesExMark(n, !on); render(); return; }   // ja fet: un toc el desmarca; en una sessió acabada, només es marca
  if (packOf(n)) startMultipack(packOf(n), false, 'session'); else startExTimer(0, n);
}
function viewSesEx(a) {
  return `<div class="card sesx"><div class="tiles three">${SES_EX.map(n => { const on = (a.extra || []).includes(n), g = packOf(n), sv = !on && !a.past && !a.fin && g && mpSaved(g);
    return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${esc(n)}${on ? ', fet' : ''}" onclick="sesExTap('${n}')"><img src="exercicis/${EXIMG[n]}" alt=""><span>${esc(n.replace('Estiraments ', 'Estir. '))}</span><small>${sv ? 'A mitges' : `${homeMin(n)} min`}</small>${on ? ic('check') : ''}</button>`; }).join('')}</div></div>`;
}
function syncGym() {
  // Els del pla marcats, els afegits a mà o pel rellotge i, al final, el Megos Hang i els estiraments
  const a = S.active, r = gymRoutine(), x = (a.extra || []).map(name => ({ name, load: 0 })); if (!r && !a.extra) return;
  a.exercises = (r ? r.items.map(it => ({ name: it.name, load: +(a.gymLoad || {})[it.name] || 0 })).filter(e => (a.gymDone || {})[e.name]) : [])
    .concat((a.exercises || []).filter(e => !SES_EX.includes(e.name) && !(r && r.items.some(it => it.name === e.name))), x);
  save();
}
function toggleGym(n) {
  const a = S.active; a.gymDone = a.gymDone || {};
  a.gymDone[n] = !a.gymDone[n];
  syncGym(); render();
}
function setGymLoad(n, v) {
  const a = S.active; a.gymLoad = a.gymLoad || {};
  a.gymLoad[n] = +v || 0;
  syncGym();
}
const splitTxt = s => Object.keys(TYPES).filter(t => s[t]).map(t => `${TYPES[t]} ${s[t]} min`).join(' · ');
// Corregir o completar una sessió ja desada (rellotge o no): es treballa sobre una còpia i només en desar canvia l'original
const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
function openEdit(s, rev) {
  const id = s.id ?? (s.id = Date.now());
  if (S.active && S.active.edit) { if (S.active.edit !== id) toast('Primer desa o tanca aquesta'); return go('session'); }
  if (S.active) S.hold = S.active;   // la sessió en curs espera i després continua
  const c = clone(s), a = { edit: id, id, date: s.date, past: true, fin: true, start: Date.now(), type: s.type, warmup: s.warmup, parts: partsOf(c), fits: fitIds(s), climbs: c.climbs || [], exercises: c.exercises || [] };
  ['rpe', 'ar', 'fatigue', 'feel', 'focus', 'tired', 'pain'].forEach(k => { if (c[k] !== undefined) a[k] = c[k]; });
  a.extra = a.exercises.map(e => e.name).filter(n => SES_EX.includes(n));
  if (rev) a.rev = true;
  delSessAsk = -1; S.active = a; finParts(a); save(); lastTab = null; go('session'); scrollTo(0, 0);
}
const editSession = i => openEdit(S.sessions[i]);
// Sessions del rellotge que esperen que diguis què has fet: s'ofereixen d'una en una
function reviewNext() {
  while (!S.active && (S.rev || []).length) { const s = S.sessions.find(x => x.id === S.rev[0] && x.pend); if (s) { openEdit(s, true); return true; } S.rev.shift(); }
  return false;
}
function editEnd(a) {
  S.active = S.hold || null; delete S.hold; if (S.active) S.active.last = Date.now(); save();
  if (a.rev) { if (!S.active && reviewNext()) return; return go(S.active ? 'session' : 'home'); }
  calOpen = a.date; tab = 'session'; const d = a.date; go('history'); if (calOpen !== d) { calOpen = d; render(); } scrollTo(0, 0);
}
function finLater() { const a = S.active; if (a.rev) S.rev = []; editEnd(a); }
function finEdit(a) {
  let o = S.sessions.find(x => x.id === a.edit); if (!o) { o = { id: a.id, date: a.date, warmup: a.warmup || null }; S.sessions.push(o); }
  const late = partsOf({ ...o, duration: o.duration || 0 }).filter(p => p.fitId && !a.fits.includes(p.fitId));   // arribades mentre es corregia
  o.climbs = a.climbs; o.exercises = a.exercises; o.rpe = a.rpe || 5; o.fatigue = a.fatigue || 5;
  ['feel', 'focus', 'tired', 'pain'].forEach(k => { const v = a[k]; if (v && (typeof v !== 'object' || Object.keys(v).length)) o[k] = v; else delete o[k]; });
  putParts(o, [...a.parts, ...late]);
  const gone = a.fits.filter(f => !a.parts.some(p => p.fitId === f)); if (gone.length) o.fits = gone; else delete o.fits;
  delete o.pend; delete o.ar; S.sessions.sort(bySess);
  if (a.sleep) { const r = recs().find(x => x.date === today()); if (!r || r.sleep !== a.sleep) setRec('sleep', a.sleep); }
  S.rev = (S.rev || []).filter(x => x !== a.edit);
  editEnd(a); toast(`Sessió desada · ${partsTxt(o.parts)}`);
}
const bySess = (x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.id - x.id);
const pendTag = s => s.pend ? '<span class="tag warn">per completar</span>' : '';
function pendCard() {
  const l = S.sessions.filter(s => s.pend && ago(s.date) < 15); if (!l.length) return '';
  return `<div class="card"><h2>Per completar</h2><ul class="list recent">${l.map(s => `<li><button class="rs" onclick="editSession(${S.sessions.indexOf(s)})"><span class="rsd"><b>${+s.date.slice(8)}</b><small>${MONTHS[+s.date.slice(5, 7) - 1].slice(0, 3)}</small></span><span class="rsm"><b>${partsName(partsOf(s))}</b><small>${s.duration} min</small></span>${ic('right')}</button></li>`).join('')}</ul></div>`;
}
function finishSession(endAt, auto) {
  if (S.active.edit) return finEdit(S.active);
  if (S.active.fin) finParts(S.active);
  const a = S.active, end = a.endAt || (typeof endAt === 'number' ? endAt : Date.now()), split = a.past || a.watch ? null : sessSplit(a, end);
  const ms = a.past || a.watch ? {} : sessMs(a, end), type = Object.keys(ms).sort((x, y) => ms[y] - ms[x])[0] || a.type;   // el tipus principal és el que ha durat més
  S.sessions.unshift({
    id: a.id, date: a.date, type, ...(split ? { split } : {}), warmup: a.warmup, climbs: a.climbs, exercises: a.exercises,
    duration: a.past ? Math.max(1, +a.dur || 60) : split ? Object.values(split).reduce((x, y) => x + y, 0) : Math.max(1, Math.round((end - a.start) / 60000)),
    rpe: a.rpe || 5, fatigue: a.fatigue || 5,
    ...(a.feel ? { feel: a.feel } : {}), ...((a.focus || []).length ? { focus: a.focus } : {}), ...((a.tired || []).length ? { tired: a.tired } : {}),
    ...(Object.keys(a.pain || {}).length ? { pain: a.pain } : {})
  });
  if (a.garmin) S.sessions[0].garmin = a.garmin;
  if (a.fitId) S.sessions[0].fitId = a.fitId;
  const s0 = S.sessions[0];
  if (a.parts) { putParts(s0, a.parts); if ((a.fits || []).length) s0.fits = a.fits.filter(f => !a.parts.some(p => p.fitId === f)); }
  if (a.past || a.watch) S.sessions.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.id - x.id));
  S.active = null; restEnd = 0; discardAsk = false; if (itvFrom && itvFrom.tab === 'session') itvFrom = null; save(); if (auto || !reviewNext()) go('home');
  toast(`${auto ? 'Sessió tancada per inactivitat (−1 h) · ' : 'Sessió desada · '}${s0.parts && s0.parts.length > 1 ? partsTxt(s0.parts) : s0.split ? splitTxt(s0.split) : `${s0.duration} min`}${(s0.climbs || []).length ? ` · ${s0.climbs.length} ${s0.climbs.length === 1 ? "via" : "vies"}` : ''}`);
}
// Les confirmacions es fan dins la pàgina (confirm() no funciona a tots els navegadors)
let discardAsk = false;
function askDiscard(v) { discardAsk = v; render(); }
function cancelSession() { discardAsk = false; restEnd = 0; S.active = null; if (itvFrom && itvFrom.tab === 'session') itvFrom = null; save(); go('home'); }
// Inactivitat: si la sessió porta 1 h sense cap activitat (tocs, vies, exercicis, temporitzadors) es tanca sola i es resta aquella hora de la durada
const IDLE_MS = 60 * 60e3;
function touchActive() { const a = S.active; if (!a || a.past) return; idleCheck(); if (S.active !== a) return; const n = Date.now(); a.last = n; if (n - (a.sv || 0) > 20000) { a.sv = n; save(); } }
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
    <div class="row" style="justify-content:space-between"><b>${s.parts ? partsName(s.parts) : s.split ? Object.keys(TYPES).filter(t => s.split[t]).map(t => typeName({ ...s, type: t })).join(' + ') : typeName(s) || s.type}</b>
      ${delSessAsk === i
        ? `<span class="row" style="flex:none"><button class="small" onclick="askDelSession(-1)">Cancel·lar</button><button class="small sure" style="background:var(--bad);color:#fff" onclick="delSession(${i})">Esborrar</button></span>`
        : `<span class="row" style="flex:none"><button class="small" onclick="editSession(${i})">${s.pend ? 'Completar' : 'Corregir'}</button><button class="small danger" onclick="askDelSession(${i})">Esborrar</button></span>`}</div>
    <p style="margin:6px 0">${s.parts && s.parts.length > 1 ? s.parts.map(p => `<span class="tag">${KN[p.k]} ${p.min} min</span>`).join(' ') : `<span class="tag">${s.split ? splitTxt(s.split) : `${s.duration} min`}</span>`} <span class="tag">esforç ${s.rpe}</span> <span class="tag">fatiga ${s.fatigue}</span>${Array.isArray(s.warmup) ? ` <span class="tag ok">escalfament${ic('check')}</span>` : ''}${Object.entries(s.pain || {}).filter(([, v]) => v > 0).map(([k, v]) => ` <span class="tag ${v >= 5 ? 'bad' : 'warn'}">dolor ${(PAIN_Z[k] || k).toLowerCase()}${PAIN_L[v] ? ' · ' + PAIN_L[v] : ' ' + v}</span>`).join('')}</p>
    ${s.feel || s.focus || s.tired ? `<p style="margin:6px 0">${[s.feel ? FEEL[s.feel - 1] : '', ...(s.focus || []).map(k => FOCUS[k]), ...(s.tired || []).map(k => (MUSC.find(m => m[0] === k) || [])[1] + ' cansats')].filter(Boolean).map(t => `<span class="tag">${t}</span>`).join(' ')}</p>` : ''}
    ${s.garmin || (s.parts || []).some(p => p.garmin) ? garminRow(s, i) : ''}
    ${(s.climbs || []).length ? `<p>${s.climbs.map(c => `<span class="tag ${c.result !== 'projecte' ? 'ok' : ''}">${dot(c.grade)}${c.grade}</span>`).join(' ')}</p>` : ''}
    ${(s.exercises || []).length ? `<p class="muted">${s.exercises.map(e => `${esc(e.name)}${e.sets ? ` ${e.sets}×${e.reps}` : ''}${e.load ? ` +${e.load}kg` : ''}`).join(' · ')}</p>` : ''}
    ${s.notes ? `<p class="muted">“${esc(s.notes)}”</p>` : ''}
  </div>`;
}
function viewHistory() { return calOpen ? viewDay(calOpen) : histTabs() + (hTab === 'graf' ? viewCharts() : viewCalendar() + viewTotals() + viewRecent()); }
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
    <div class="elg">${Object.keys(TYPES).filter(t => weeks.some(w => w[t])).map(t => `<span><i style="background:${ACT_COL[t]}"></i>${TYPES[t]}</span>`).join('')}</div>
    <h2 style="margin-top:18px">Músculs · 30 dies</h2>${muscBars(m30)}</div>`;
}
// Últimes sessions: un toc obre el dia. Es veu el tipus, el temps, l'esforç i els músculs principals
let recentAll = false;
function viewRecent() {
  const ss = [...S.sessions, ...homeLog().map(h => ({ date: h.date, home: h.name, type: 'casa', duration: h.min || HOME_MIN, rpe: h.rpe || HOME_RPE_BY[h.name] || HOME_RPE, exercises: [{ name: h.name }] }))].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  if (!ss.length) return '';
  const show = recentAll ? ss.slice(0, 40) : ss.slice(0, 5);
  const row = s => {
    const d = new Date(s.date + 'T00:00:00'), parts = (s.exercises || []).filter(e => s.home || !isStretch(e.name)).map(e => muscOf(e.name)).filter(Boolean);
    if (s.type === 'escalada' || (s.climbs || []).length) parts.unshift(MUSC_CLIMB);
    const m = parts.length ? spread(parts, 1) : {}, top = MUSC.filter(([k]) => m[k]).sort((x, y) => m[y[0]] - m[x[0]]).slice(0, 3);
    return `<li><button class="rs" onclick="calPick('${s.date}')"><span class="rsd"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0, 3)}</small></span>
      <span class="rsm"><b>${s.home ? esc(s.home.replace(' a casa', '').replace(' a la barra de casa', '')) : s.parts ? partsName(s.parts) : s.split ? (isRope(s) ? 'Autos / corda + Gym' : 'Escalada + Gym') : typeName(s) || 'Sessió'}</b><small>${s.duration ? s.duration + ' min' : ''}${top.length ? ' · ' + top.map(x => x[1]).join(', ') : ''}${s.pend ? ' · per completar' : ''}</small></span>
      ${s.rpe ? `<span class="rse" style="--e:${s.rpe / 10}"><b>${s.rpe}</b><small>esforç</small></span>` : ''}${ic('right')}</button></li>`;
  };
  return `<div class="card"><h2>Últims entrenos</h2><ul class="list recent">${show.map(row).join('')}</ul>
    ${ss.length > 5 ? `<button class="small" style="width:100%;margin-top:10px" onclick="recentAll=!recentAll;render()">${recentAll ? 'Veure\'n menys' : ss.length > 40 ? 'Veure\'n els últims 40' : `Veure'ls tots (${ss.length})`}</button>` : ''}</div>`;
}
// ---------- Gràfiques (Historial › Gràfiques) ----------
// Tot surt d'acts(): sessions i entrenos a casa. En tocar una barra, un punt o un dia, el valor surt a la línia .chr de la targeta.
let hTab = 'cal', chR = 91, chM = 'load';
const histTabs = () => `<div class="seg htabs"><button class="${hTab === 'cal' ? 'on' : ''}" aria-pressed="${hTab === 'cal'}" onclick="hTab='cal';render()">Calendari</button><button class="${hTab === 'graf' ? 'on' : ''}" aria-pressed="${hTab === 'graf'}" onclick="hTab='graf';render()">Gràfiques</button></div>`;
const dayBack = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const chDay = d => { const x = typeof d === 'string' ? new Date(d + 'T00:00:00') : d; return `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3).toLowerCase()}`; };
const chMin = m => m >= 60 ? `${Math.floor(m / 60)} h${Math.round(m % 60) ? ' ' + pad2(Math.round(m % 60)) : ''}` : `${Math.round(m)} min`;
const CH_M = { load: ['Esforç', v => Math.round(v)], min: ['Temps', chMin], n: ['Entrenos', v => v], rpe: ['Intensitat', v => v.toFixed(1)] };
// Trams del període: dies (30 dies), setmanes (3 mesos) o mesos (1 any)
function chBuckets() {
  if (chR === 30) return { R: 30, n: 30, idx: g => 29 - g, lab: i => chDay(dayBack(29 - i)) };
  if (chR === 91) return { R: 91, n: 13, idx: g => 12 - Math.floor(g / 7), lab: i => i === 12 ? 'Últims 7 dies' : `${chDay(dayBack((12 - i) * 7 + 6))} – ${chDay(dayBack((12 - i) * 7))}` };
  const now = new Date(), first = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return { R: ago(ymd(first)) + 1, n: 12, idx: g => { const d = dayBack(g); return 11 - ((now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth()); },
    lab: i => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; } };
}
const chCard = (title, body, read = '', head = '') => `<div class="card chc"><div class="cardhead"><h2>${title}</h2>${head}</div>${read ? `<p class="chr" aria-live="polite">${read}</p>` : ''}${body}</div>`;
// Punt invisible sobre una gràfica .scr (posició de 0 a 1): surt amb la guia quan el dit hi és a prop
const chDot = (x, y, t) => `<i data-t="${t}" style="left:${(x * 100).toFixed(2)}%;--y:${(y * 100).toFixed(1)}%"></i>`;
const chAxis = B => `<div class="wkl"><span>${chR === 366 ? B.lab(0).slice(0, 3) : chDay(dayBack(B.R - 1))}</span><span>ara</span></div>`;
const chLeg = l => `<div class="elg">${l.map(([c, t, cls]) => `<span><i class="${cls || ''}" style="background:${c}"></i>${t}</span>`).join('')}</div>`;
const chKinds = l => Object.keys(KN).filter(k => l.some(a => a.k === k));   // com chTypes, amb el bloc i els autos per separat
const chTypes = l => Object.keys(TYPES).filter(t => l.some(a => a.type === t));
// Llegir una gràfica: el dit (o el ratolí) la recorre i el valor del punt més proper surt a dalt de la targeta, en viu.
// Un sol gestor per a totes: qualsevol fila de [data-t] ordenada d'esquerra a dreta. Un gest vertical desplaça la pàgina i no tria res.
const CH_TRACK = '.chbars, svg.chs:not(.tap), .chmini, .chheat, .scr, .wnit';
let chS = null, chRaf = 0;   // gest en curs: { tr, pts, x0, y0, x, y, on, id, touch, hold }
const chBox = m => m.closest('.scrw') || m.closest('.chc');
function chShow(m) {
  const w = m.closest('.wsl');
  if (w) { const d = w.firstElementChild; d.children[0].innerHTML = m.dataset.v || (m.dataset.h ? fmtH(+m.dataset.h) : '—'); d.children[1].textContent = m.dataset.t; w.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); m.classList.add('sel'); return; }
  const c = chBox(m), r = c && c.querySelector('.chr'); if (!r) return;
  if (!r.style.minHeight) r.style.minHeight = r.getBoundingClientRect().height + 'px';   // la targeta no canvia d'alçada en llegir-la
  c.querySelectorAll('[data-t].sel').forEach(x => { if (x !== m) x.classList.remove('sel'); });
  m.classList.add('sel');
  if (c.classList.contains('ef2')) { const k = [...m.parentNode.children].indexOf(m); c.querySelectorAll('.chbars').forEach(b => b.children[k] && b.children[k].classList.add('sel')); }   // mateixos dies a dalt i a baix
  const s = m.dataset.t; if (r.textContent !== s) { r.textContent = s; r.classList.toggle('long', s.length > 34); }
}
function chPts(tr) {
  return [...tr.querySelectorAll('[data-t]')].map(m => { const q = (m.ownerSVGElement && m.querySelector('circle:not(.halo)')) || m, b = q.getBoundingClientRect(); return { m, x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
}
function chNear(s) {
  const two = s.tr.classList.contains('chheat'); let best = null, bd = 1e9;
  s.pts.forEach(p => { const dx = Math.abs(p.x - s.x), dy = Math.abs(p.y - s.y), d = two ? Math.hypot(dx, dy) : dx + Math.min(dy, 500) / 1e3; if (d < bd) { bd = d; best = p; } });   // amb la mateixa x, el més proper en alçada
  return best && best.m;
}
function chTrack(e) { const tr = e.target.closest && e.target.closest(CH_TRACK); return tr && tr.querySelector('[data-t]') ? tr : null; }
function chFrame() {
  chRaf = 0; const s = chS; if (!s || !s.on) return;
  if (!s.tr.isConnected || !s.pts.length || !s.pts[0].m.isConnected) {   // l'app s'ha repintat a mig gest: es torna a agafar la gràfica
    if (!s.tr.isConnected) { const q = document.elementFromPoint(s.x, s.y), n = q && q.closest(CH_TRACK); if (!n) return; s.tr = n; }
    s.pts = chPts(s.tr);
  }
  const m = chNear(s); if (m && !(m === s.m && m.classList.contains('sel'))) { s.m = m; chShow(m); }
}
const chAsk = () => { if (!chRaf) chRaf = requestAnimationFrame(chFrame); };
const chEnd = () => { if (chS) { clearTimeout(chS.hold); if (chS.on && chRaf) { cancelAnimationFrame(chRaf); chFrame(); } } chS = null; };
document.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return; const tr = chTrack(e); chEnd(); if (!tr) return;
  chS = { tr, pts: chPts(tr), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, id: e.pointerId, touch: e.pointerType !== 'mouse' };
  if (chS.touch) chS.hold = setTimeout(() => { if (chS && !chS.on) { chS.on = true; chAsk(); } }, 220);   // dit quiet: es llegeix sense esperar que es mogui
  else { chS.on = true; chAsk(); }
});
document.addEventListener('pointermove', e => {
  let s = chS;
  if (!s || s.hover) {   // ratolí per sobre, sense prémer
    if (e.pointerType !== 'mouse') return; const tr = chTrack(e); if (!tr) { chS = null; return; }
    if (!s || s.tr !== tr || s.sy !== e.pageY - e.clientY) s = chS = { tr, pts: chPts(tr), on: true, hover: true, sy: e.pageY - e.clientY };
  } else if (e.pointerId !== s.id) return;
  s.x = e.clientX; s.y = e.clientY;
  if (!s.on) { const dx = Math.abs(s.x - s.x0), dy = Math.abs(s.y - s.y0); if (dx < 5 && dy < 5) return; clearTimeout(s.hold); if (dy >= dx) { chS = null; return; } s.on = true; }
  chAsk();
}, { passive: true });
document.addEventListener('pointerup', chEnd); document.addEventListener('pointercancel', chEnd);
// Un toc tria el punt més proper; amb el teclat (o a les gràfiques sense ordre), l'element mateix
document.addEventListener('click', e => {
  const m = e.target.closest && e.target.closest('[data-t]'), tr = chTrack(e);
  if (tr && e.detail) { const n = chNear({ tr, pts: chPts(tr), x: e.clientX, y: e.clientY }); if (n) chShow(n); } else if (m) chShow(m);
});
document.addEventListener('focusin', e => { if (e.target.matches('.chb[data-t]:focus-visible')) chShow(e.target); });
document.addEventListener('mouseover', e => { const m = e.target.closest && e.target.closest('[data-t]'); if (m && !m.closest(CH_TRACK)) chShow(m); });

function viewCharts() {
  const B = chBuckets(), all = acts(0, B.R * 2).map(a => ({ ...a, g: ago(a.date) })), A = all.filter(a => a.g < B.R), Q = all.filter(a => a.g >= B.R);
  const seg = `<div class="seg chrange">${[[30, '30 dies'], [91, '3 mesos'], [366, '1 any']].map(([v, n]) => `<button class="${chR === v ? 'on' : ''}" aria-pressed="${chR === v}" onclick="chR=${v};render()">${n}</button>`).join('')}</div>`;
  if (!A.length) return seg + `<div class="card"><div class="empty">${eyeSvg()}Encara no hi ha entrenaments</div></div>` + viewProgress();
  return chYear() + seg + chEvo(A, Q, B) + chAcum(A, Q, B) + chHeat() + chCard('Mapa del cos', bodyMap(A)) + chRadar(A, Q) + chMuscRows(A, B) + chDonut(A) + chWeekday(A, B) + chIntens(A) + chBalance() + chScatter(A) + chHr() + chWatch(B) + chFeel() + chFocus(B) + chFatigue() + chHurt(B) + chPain(B) + chHang(B) + chStretch(B) + chHome(B) + chReps() + chTests() + chRecords() + viewProgress();
}
// 1. Evolució: esforç, temps, entrenos (apilats per activitat) o intensitat
function chEvo(A, Q, B) {
  const bs = [...Array(B.n)].map(() => []); A.forEach(a => { const i = B.idx(a.g); if (bs[i]) bs[i].push(a); });
  const val = l => actSum(l)[chM], f = CH_M[chM][1], v = bs.map(val), mx = chM === 'rpe' ? 10 : Math.max(1, ...v), c = val(A), q = val(Q);
  const bars = bs.map((l, i) => {
    const t = `${B.lab(i)}: ${l.length ? f(v[i]) : '—'}`;
    const parts = chM === 'rpe' ? (v[i] ? `<i style="height:${v[i] * 10}%;background:var(--accent-soft)"></i>` : '')
      : Object.keys(KN).map(k => { const x = val(l.filter(a => a.k === k)); return x ? `<i style="height:${(x / mx * 100).toFixed(1)}%;background:${PC[k]}"></i>` : ''; }).join('');
    return `<button class="chb" data-t="${t}" aria-label="${t}"><span>${parts}</span></button>`;
  }).join('');
  const ms = `<div class="seg chm">${Object.entries(CH_M).map(([k, x]) => `<button class="${chM === k ? 'on' : ''}" aria-pressed="${chM === k}" onclick="chM='${k}';render()">${x[0]}</button>`).join('')}</div>`;
  return chCard('Evolució', `<div class="chbars" style="--n:${B.n}">${bars}</div>${chAxis(B)}${chM === 'rpe' ? '' : chLeg(chKinds(A).map(k => [PC[k], KN[k]]))}${ms}`,
    `${CH_M[chM][0]}: ${f(c)}${chM === 'rpe' ? ' / 10' : ''}`, trend(c, q));
}
// 2. Esforç acumulat: aquest període contra l'anterior
function chAcum(A, Q, B) {
  const cum = (l, off) => { const d = Array(B.R).fill(0); l.forEach(a => { const i = B.R - 1 - (a.g - off); if (i >= 0 && i < B.R) d[i] += a.load; }); let s = 0; return d.map(x => s += x); };
  const a = cum(A, 0), q = cum(Q, B.R), mx = Math.max(1, a[B.R - 1], q[B.R - 1]), X = i => 4 + i / (B.R - 1) * 288, Y = v => 104 - v / mx * 92;
  const line = l => l.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' '), k = Math.min(B.R - 1, 120), step = (B.R - 1) / k;
  const hits = [...Array(k + 1)].map((_, j) => { const i = Math.round(j * step); return `<g class="chp" data-t="${chDay(dayBack(B.R - 1 - i))}: ${Math.round(a[i])}${Q.length ? ` · abans ${Math.round(q[i])}` : ''}"><line x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="6" y2="104"/><circle cx="${X(i).toFixed(1)}" cy="${Y(a[i]).toFixed(1)}" r="4"/></g>`; }).join('');
  return chCard('Esforç acumulat', `<svg class="chs" viewBox="0 0 296 112" role="img" aria-label="Esforç acumulat: ${Math.round(a[B.R - 1])}, període anterior ${Math.round(q[B.R - 1])}">
    <line x1="4" x2="292" y1="104" y2="104" class="chx"/><polygon points="4,104 ${line(a)} 292,104" fill="var(--accent-soft)" opacity=".13"/>
    ${Q.length ? `<polyline points="${line(q)}" class="chl" stroke="var(--muted)" stroke-dasharray="3 4"/>` : ''}<polyline points="${line(a)}" class="chl" stroke="var(--accent-soft)"/>${hits}</svg>
    ${chAxis(B)}${Q.length ? chLeg([['var(--accent-soft)', 'Ara'], ['var(--muted)', 'Període anterior']]) : ''}`, `Total: ${Math.round(a[B.R - 1])}`, trend(a[B.R - 1], q[B.R - 1]));
}
// 3. Constància: cada quadret és un dia (18 setmanes); com més clar, més esforç
function chHeat() {
  const W = 18, wd = (new Date().getDay() + 6) % 7, N = (W - 1) * 7 + wd, d = {}; acts(0, N + 1).forEach(a => { d[a.date] = (d[a.date] || 0) + a.load; });
  const mx = Math.max(1, ...Object.values(d)), n = Object.keys(d).length;
  const cells = [...Array(W * 7)].map((_, i) => { const g = N - i; if (g < 0) return '<i class="no"></i>'; const x = dayBack(g), v = d[ymd(x)] || 0;
    return `<i class="l${v ? Math.min(4, Math.ceil(v / mx * 4)) : 0}" data-t="${chDay(x)}: ${v ? Math.round(v) + ' d\'esforç' : 'descans'}"></i>`; }).join('');
  return chCard('Constància', `<div class="chheat" role="img" aria-label="${n} dies entrenats en 18 setmanes">${cells}</div><div class="wkl"><span>${chDay(dayBack(N))}</span><span class="chscale">menys <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> més</span></div>`, `${n} dies entrenats de ${N + 1}`);
}
// 4. Equilibri muscular: percentatge de cada grup, ara i abans
const chMusc = l => MUSC.filter(([k]) => k !== 'antag' || l.some(a => a.m.antag));   // antagonistes, només si n'has fet
function chRadar(A, Q) {
  const MUSC = chMusc([...A, ...Q]);
  const pct = l => { const m = muscSum(l), t = Object.values(m).reduce((a, b) => a + b, 0); return t ? MUSC.map(([k]) => (m[k] || 0) / t * 100) : null; };
  const a = pct(A), q = pct(Q); if (!a) return '';
  const mx = Math.max(...a, ...(q || [0])), C = [148, 104], R = 74, P = (i, r) => { const t = -Math.PI / 2 + i / MUSC.length * 2 * Math.PI; return [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r]; };
  const poly = f => MUSC.map((_, i) => P(i, f(i)).map(x => x.toFixed(1)).join(',')).join(' '), top = a.indexOf(Math.max(...a));
  return chCard('Equilibri muscular', `<svg class="chs tap" viewBox="0 0 296 206" role="img" aria-label="${MUSC.map((m, i) => `${m[1]} ${Math.round(a[i])} %`).join(', ')}">
    ${[1 / 3, 2 / 3, 1].map(s => `<polygon points="${poly(() => R * s)}" class="chg"/>`).join('')}${MUSC.map((_, i) => { const p = P(i, R); return `<line x1="${C[0]}" y1="${C[1]}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" class="chg"/>`; }).join('')}
    ${q ? `<polygon points="${poly(i => q[i] / mx * R)}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="3 4"/>` : ''}
    <polygon points="${poly(i => a[i] / mx * R)}" fill="var(--accent-soft)" fill-opacity=".22" stroke="var(--accent-soft)" stroke-width="2" stroke-linejoin="round"/>
    ${MUSC.map((m, i) => { const p = P(i, a[i] / mx * R), l = P(i, R + 13), an = Math.abs(l[0] - C[0]) < 8 ? 'middle' : l[0] > C[0] ? 'start' : 'end';
      return `<g class="chp" data-t="${m[1]}: ${Math.round(a[i])} %${q ? ` · abans ${Math.round(q[i])} %` : ''}"><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" style="opacity:1"/><text x="${l[0].toFixed(1)}" y="${(l[1] + 4).toFixed(1)}" text-anchor="${an}">${m[1]}</text></g>`; }).join('')}</svg>
    ${q ? chLeg([['var(--accent-soft)', 'Ara'], ['var(--muted)', 'Període anterior']]) : ''}`, `Més treballat: ${MUSC[top][1].toLowerCase()} (${Math.round(a[top])} %)`);
}
// Files de minibarres amb la mateixa escala per a totes
const chRow = (mark, col, name, vals, B, f, tot, mx) => `<div class="chrow" style="--mc:${col}"><b>${mark ? '<i></i>' : ''}${name}</b><span class="chmini">${vals.map((v, i) => `<i data-t="${name}, ${B.lab(i)}: ${f(v)}"><u style="height:${v ? Math.max(8, v / mx * 100).toFixed(0) : 0}%"></u></i>`).join('')}</span><em>${tot}</em></div>`;
// 5. Cada múscul al llarg del temps
function chMuscRows(A, B) {
  const MUSC = chMusc(A);
  const v = {}; MUSC.forEach(([k]) => v[k] = Array(B.n).fill(0)); A.forEach(a => { const i = B.idx(a.g); Object.entries(a.m).forEach(([k, x]) => { if (v[k] && i >= 0) v[k][i] += x; }); });
  const mx = Math.max(1, ...Object.values(v).flat());
  return chCard('Cada múscul', MUSC.map(([k, n, c]) => chRow(1, c, n, v[k], B, x => Math.round(x), Math.round(v[k].reduce((a, b) => a + b, 0)), mx)).join('') + `<div class="chrow chrx"><b></b><span class="wkl"><span>abans</span><span>ara</span></span><em></em></div>`, 'Esforç per múscul');
}
// 6. Repartiment del temps per activitat
function chDonut(A) {
  const ts = chKinds(A), m = t => A.filter(a => a.k === t).reduce((s, a) => s + a.min, 0), tot = ts.reduce((s, t) => s + m(t), 0) || 1, C = 2 * Math.PI * 42; let o = 0;
  const arcs = ts.map(t => { const L = m(t) / tot * C, gap = ts.length > 1 ? 2 : 0, s = `<circle cx="60" cy="60" r="42" stroke="${PC[t]}" stroke-dasharray="${Math.max(.5, L - gap).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-o).toFixed(1)}"/>`; o += L; return s; }).join('');
  return chCard('Temps per activitat', `<div class="chdon"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-90 60 60)">${arcs}</g><text x="60" y="58">${Math.round(tot / 60 * 10) / 10}</text><text x="60" y="74" class="u">hores</text></svg>
    <ul>${ts.map(t => `<li><i style="background:${PC[t]}"></i><span>${KN[t]}<small>${chMin(m(t))} · ${A.filter(a => a.k === t).length}×</small></span><b>${Math.round(m(t) / tot * 100)} %</b></li>`).join('')}</ul></div>`);
}
const chCols = (vals, labs, tips, col, top) => { const mx = top || Math.max(1, ...vals); return `<div class="chbars cols" style="--n:${vals.length}">${vals.map((v, i) => `<button class="chb" data-t="${tips[i]}" aria-label="${tips[i]}"><span>${v ? `<i style="height:${Math.max(3, v / mx * 100).toFixed(1)}%;background:${col(i)}"></i>` : ''}</span><small>${labs[i]}</small></button>`).join('')}</div>`; };
// 7. Quins dies de la setmana entrenes més
function chWeekday(A) {
  const v = Array(7).fill(0), n = [...Array(7)].map(() => new Set()); A.forEach(a => { const k = (new Date(a.date + 'T00:00:00').getDay() + 6) % 7; v[k] += a.load; n[k].add(a.date); });
  const t = v.indexOf(Math.max(...v));
  return chCard('Dies de la setmana', chCols(v, ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'], v.map((x, i) => `${DAY_NAMES[i]}: ${Math.round(x)} d'esforç, ${n[i].size} ${n[i].size === 1 ? 'dia' : 'dies'}`), i => i === t ? 'var(--accent-soft)' : '#8f4132'), `El més fort: ${DAY_NAMES[t].toLowerCase()}`);
}
// 8. Quant temps passes a cada intensitat
function chIntens(A) {
  const v = Array(10).fill(0); A.forEach(a => { const r = Math.round(a.rpe); if (r >= 1) v[Math.min(10, r) - 1] += a.min; });
  if (!v.some(Boolean)) return '';
  const tot = v.reduce((a, b) => a + b, 0), hard = v.slice(6).reduce((a, b) => a + b, 0);
  return chCard('Temps a cada intensitat', chCols(v, v.map((_, i) => i + 1), v.map((x, i) => `Esforç ${i + 1}: ${chMin(x)}`), () => 'var(--accent-soft)'), `Dur (7 o més): ${Math.round(hard / tot * 100)} % del temps`);
}
// 9. Càrrega dels últims 7 dies respecte a l'habitual (28 dies), amb la franja òptima
function chBalance() {
  const D = 84, d = Array(D + 28).fill(0); acts(0, D + 28).forEach(a => { d[ago(a.date)] += a.load; });
  const first = Math.max(0, ...[...trainedDates()].map(ago)), sum = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += d[i]; return s; };
  const pts = []; for (let g = Math.min(D - 1, first - 21); g >= 0; g -= 1) { const c = sum(g, g + 28) / 4; pts.push([g, c ? sum(g, g + 7) / c : 0]); }
  if (pts.length < 7) return '';
  const G = pts[0][0], X = g => 4 + (1 - g / G) * 288, mx = 2.2, Y = v => 104 - Math.min(mx, v) / mx * 96, st = v => v > 1.5 ? 'sobrecàrrega' : v > 1.3 ? 'alerta' : v < .8 ? 'poca càrrega' : 'òptim', last = pts[pts.length - 1][1];
  const hs = pts;
  return chCard('Balanç de càrrega', `<svg class="chs" viewBox="0 0 296 112" role="img" aria-label="Càrrega recent respecte a l'habitual: ${last.toFixed(1)}, ${st(last)}">
    <rect x="4" width="288" y="${Y(1.3).toFixed(1)}" height="${(Y(.8) - Y(1.3)).toFixed(1)}" fill="var(--ok)" opacity=".18"/>
    <line x1="4" x2="292" y1="104" y2="104" class="chx"/><polyline points="${pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}" class="chl" stroke="var(--text)"/>
    ${hs.map(([g, v]) => `<g class="chp" data-t="${chDay(dayBack(g))}: ${v.toFixed(1)}, ${st(v)}"><line x1="${X(g).toFixed(1)}" x2="${X(g).toFixed(1)}" y1="6" y2="104"/><circle cx="${X(g).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4"/></g>`).join('')}</svg>
    <div class="wkl"><span>${chDay(dayBack(G))}</span><span>ara</span></div>${chLeg([['color-mix(in srgb, var(--ok) 45%, transparent)', 'Franja òptima']])}`, `Ara: ${last.toFixed(1)}, ${st(last)}`);
}
// 10. Cada entreno: durada i intensitat
function chScatter(A) {
  const l = A.filter(a => a.min && a.rpe); if (l.length < 3) return '';
  const mx = Math.max(60, Math.ceil(Math.max(...l.map(a => a.min)) / 30) * 30), X = m => 22 + m / mx * 266, Y = r => 112 - r * 10.4;
  return chCard('Durada i intensitat', `<svg class="chs" viewBox="0 0 296 130" role="img" aria-label="${l.length} entrenos segons durada i intensitat">
    ${[0, 5, 10].map(r => `<line x1="22" x2="290" y1="${Y(r)}" y2="${Y(r)}" class="chx"/><text x="16" y="${Y(r) + 3}" text-anchor="end">${r}</text>`).join('')}
    ${[0, mx / 2, mx].map((m, i) => `<text x="${X(m)}" y="126" text-anchor="${['start', 'middle', 'end'][i]}">${m} min</text>`).join('')}
    ${l.map(a => `<g class="chp" data-t="${TYPES[a.type]}, ${chDay(a.date)}: ${Math.round(a.min)} min, intensitat ${a.rpe}"><line x1="${X(a.min).toFixed(1)}" x2="${X(a.min).toFixed(1)}" y1="8" y2="112"/><circle cx="${X(a.min).toFixed(1)}" cy="${Y(a.rpe).toFixed(1)}" r="10" class="hit"/><circle cx="${X(a.min).toFixed(1)}" cy="${Y(a.rpe).toFixed(1)}" r="4.5" class="pt" style="fill:${ACT_COL[a.type]}"/></g>`).join('')}</svg>
    ${chLeg(chTypes(l).map(k => [ACT_COL[k], TYPES[k]]))}`, `${l.length} entrenos`);
}
// 11. Esforç i fatiga de les últimes sessions
function chFatigue() {
  const l = S.sessions.filter(s => s.rpe && s.fatigue).slice(0, 20).reverse(); if (l.length < 3) return '';
  const X = i => 8 + i / (l.length - 1) * 280, Y = v => 108 - v * 10, ln = k => l.map((s, i) => `${X(i).toFixed(1)},${Y(s[k])}`).join(' '), av = k => (l.reduce((a, s) => a + s[k], 0) / l.length).toFixed(1), w = Math.min(40, 280 / (l.length - 1));
  return chCard('Esforç i fatiga', `<svg class="chs" viewBox="0 0 296 114" role="img" aria-label="Mitjana d'esforç ${av('rpe')} i de fatiga ${av('fatigue')}">
    ${[0, 5, 10].map(r => `<line x1="4" x2="292" y1="${Y(r)}" y2="${Y(r)}" class="chx"/>`).join('')}
    <polyline points="${ln('rpe')}" class="chl" stroke="var(--accent-soft)"/><polyline points="${ln('fatigue')}" class="chl" stroke="#5aa9ff"/>
    ${l.map((s, i) => `<g class="chp" data-t="${chDay(s.date)}: esforç ${s.rpe}, fatiga ${s.fatigue}"><rect x="${(X(i) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="114"/><line x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="8" y2="108"/><circle cx="${X(i).toFixed(1)}" cy="${Y(s.rpe)}" r="4"/><circle cx="${X(i).toFixed(1)}" cy="${Y(s.fatigue)}" r="4" style="fill:#5aa9ff"/></g>`).join('')}</svg>
    ${chLeg([['var(--accent-soft)', 'Esforç'], ['#5aa9ff', 'Fatiga']])}`, `Últimes ${l.length} sessions: esforç ${av('rpe')}, fatiga ${av('fatigue')}`);
}
// Respostes de tancar la sessió: sensació, què has treballat, dolor i son
const chFive = (title, l, names, k) => l.length < 2 ? '' : chCard(title, chCols(l.map(s => s[k]), l.map(s => +s.date.slice(8)), l.map(s => `${chDay(s.date)}: ${names[s[k] - 1].toLowerCase()} (${s[k]}/5)`), i => l[i][k] >= 4 ? '#3fd1a4' : l[i][k] === 3 ? '#f2c14e' : 'var(--accent-soft)', 5),
  `Mitjana: ${(l.reduce((a, s) => a + s[k], 0) / l.length).toFixed(1)} de 5`);
// Pols mitjà de cada sessió feta amb el rellotge
function chHr() {
  const l = wgSegs().filter(s => s.garmin && s.garmin.avg).slice(0, 14).reverse(); if (l.length < 2) return '';
  return chCard('Pols', chCols(l.map(s => s.garmin.avg), l.map(s => +s.date.slice(8)), l.map(s => `${chDay(s.date)}: ${s.garmin.avg} de mitjana${s.garmin.max ? ` · màxim ${s.garmin.max}` : ''}`), () => 'var(--accent-soft)', Math.max(...l.map(s => s.garmin.avg)) * 1.1), `Mitjana: ${Math.round(l.reduce((a, s) => a + s.garmin.avg, 0) / l.length)} ppm`);
}
const chFeel = () => chFive('Com han anat', S.sessions.filter(s => s.feel).slice(0, 14).reverse(), FEEL, 'feel');
const chSleep = () => chFive('Son', recs().filter(r => r.sleep && !r.auto).slice().sort(byDate).slice(-14), SLEEP, 'sleep');
function chFocus(B) {
  const n = {}; S.sessions.forEach(s => { const g = ago(s.date); if (g >= 0 && g < B.R) (s.focus || []).forEach(k => { n[k] = (n[k] || 0) + 1; }); });
  const l = Object.keys(FOCUS).filter(k => n[k]).sort((a, b) => n[b] - n[a]); if (!l.length) return '';
  return chCard('Què has treballat', `<div class="mbars">${l.map(k => `<div class="chrow chh" style="--mc:var(--accent-soft)"><b>${FOCUS[k]}</b><span><u style="width:${n[k] / n[l[0]] * 100}%"></u></span><em>${n[k]}×</em></div>`).join('')}</div>`, `Sobretot: ${FOCUS[l[0]].toLowerCase()}`);
}
function chPain(B) {
  const by = {}; let t = 0; S.sessions.forEach(s => { const g = ago(s.date); if (g < 0 || g >= B.R) return; Object.entries(s.pain || {}).forEach(([k, v]) => { if (!v) return; t++; const r = by[k] = by[k] || Array(B.n).fill(0), i = B.idx(g); r[i] = Math.max(r[i], v); }); });
  const ks = Object.keys(by); if (!ks.length) return '';
  return chCard('Dolor', ks.map(k => chRow('', '#e05555', PAIN_Z[k] || k, by[k], B, x => x ? PAIN_L[x] || x : 'cap', by[k].filter(Boolean).length + '×', 10)).join('') + `<div class="chrow chrx"><b></b><span class="wkl"><span>abans</span><span>ara</span></span><em></em></div>`, `${t} ${t === 1 ? 'avís' : 'avisos'}`);
}
// 12. Entrenos a casa: cops de cada un
// Tots els entrenos guiats fets, a casa o dins d'una sessió al pati, cadascun una vegada
const guided = () => [...homeLog().map(h => ({ date: h.date, name: h.name, min: h.min || homeMin(h.name), home: true })),
  ...S.sessions.flatMap(s => [...new Set((s.exercises || []).map(e => e.name))].filter(n => HOME_EX().includes(n)).map(name => ({ date: s.date, name, min: homeMin(name), home: false })))];
const exShort = n => n.replace(' a la barra de casa', '').replace(' a casa', '').replace('Estiraments ', 'Estir. ');
const hangSec = n => { const p = n === HANGBOARD_EX || n === 'Megos Hang' ? EX_PRESETS[n] : null; return p ? p.sets * p.reps * p.work : 0; };   // segons penjat de debò
const chDur = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
const inB = (l, B) => l.map(x => ({ ...x, g: ago(x.date) })).filter(x => x.g >= 0 && x.g < B.R);
function chHome(B) {
  const l = inB(guided(), B), by = {}; l.forEach(h => { (by[h.name] = by[h.name] || Array(B.n).fill(0))[B.idx(h.g)]++; });
  const ns = Object.keys(by).sort((a, b) => a < b ? -1 : 1); if (!ns.length) return '';
  const mx = Math.max(1, ...Object.values(by).flat()), pt = l.filter(h => !h.home).length;
  return chCard('Entrenos guiats', ns.map(n => chRow('', ACT_COL.casa, esc(exShort(n)), by[n], B, x => `${x}×`, by[n].reduce((a, b) => a + b, 0) + '×', mx)).join('') + `<div class="chrow chrx"><b></b><span class="wkl"><span>abans</span><span>ara</span></span><em></em></div>`, `${l.length} en total${pt ? ` · ${pt} al pati` : ''}`);
}
// Barres apilades per tram: series = [[nom, color, valor(x)]]
function chStack(title, l, series, B, f, read) {
  const ss = series.filter(s => l.some(s[2])); if (!ss.length) return '';
  const v = ss.map(s => { const r = Array(B.n).fill(0); l.forEach(x => { r[B.idx(x.g)] += s[2](x); }); return r; }), tot = v[0].map((_, i) => v.reduce((a, r) => a + r[i], 0)), mx = Math.max(...tot);
  return chCard(title, `<div class="chbars" style="--n:${B.n}">${tot.map((x, i) => { const t = `${B.lab(i)}: ${x ? f(x) : '—'}`;
    return `<button class="chb" data-t="${t}" aria-label="${t}"><span>${ss.map((s, j) => v[j][i] ? `<i style="height:${(v[j][i] / mx * 100).toFixed(1)}%;background:${s[1]}"></i>` : '').join('')}</span></button>`; }).join('')}</div>${chAxis(B)}${chLeg(ss.map(s => [s[1], s[0]]))}`, read(tot.reduce((a, b) => a + b, 0)));
}
const chHang = B => chStack('Temps penjat', inB(guided(), B), [['Megos Hang', 'var(--accent-soft)', x => x.name === 'Megos Hang' ? hangSec(x.name) : 0], ['Hangboard', '#f2c14e', x => x.name === HANGBOARD_EX ? hangSec(x.name) : 0]], B, chDur, t => `Total: ${chDur(t)}`);
function chStretch(B) {
  const l = inB(guided(), B), post = new Set(l.filter(x => x.name === 'Estiraments post-escalada').map(x => x.date)), cl = [...new Set(acts(0, B.R).filter(a => a.type === 'escalada').map(a => a.date))];
  const g = n => x => x.name === n ? x.min : 0;
  return chStack('Estiraments', l, [['Globals', '#5aa9ff', g('Estiraments globals')], ['Post-escalada', '#3fd1a4', g('Estiraments post-escalada')]], B, chMin, t => `${chMin(t)}${cl.length ? ` · ${cl.filter(d => post.has(d)).length} de ${cl.length} dies d'escalada` : ''}`);
}
// 13. Repeticions del Multipack: progrés de cada exercici (es guarden en acabar-lo)
function chReps() {
  const l = homeLog().filter(h => h.reps && Object.keys(h.reps).length).sort(byDate); if (!l.length) return '';
  const ns = MP_G.pack.ex.map(e => e.n).filter(n => l.some(h => h.reps[n]));
  const row = n => { const p = l.filter(h => h.reps[n]).slice(-12), v = p.map(h => h.reps[n]), mx = Math.max(...v), d = v[v.length - 1] - v[0];
    return `<div class="chrow" style="--mc:var(--accent-soft)"><b>${esc(n)}</b><span class="chmini">${v.map((x, i) => `<i data-t="${esc(n)}, ${chDay(p[i].date)}: ${x} reps"><u style="height:${Math.max(8, x / mx * 100).toFixed(0)}%"></u></i>`).join('')}</span><em>${v[v.length - 1]}${d ? `<small class="tr ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</small>` : ''}</em></div>`; };
  return chCard('Repeticions del Multipack', ns.map(row).join(''), 'Últim cop, i canvi des del primer');
}
// 14. Rècords de sempre
function chRecords() {
  const l = acts(0, 1e5); if (!l.length) return '';
  const by = k => { const r = {}; l.forEach(a => { const x = k(a); r[x] = (r[x] || 0) + a.load; }); return Object.entries(r).sort((a, b) => b[1] - a[1])[0]; };
  const day = by(a => a.date), wk = by(a => ymd(mondayOf(new Date(a.date + 'T00:00:00')))), lg = l.reduce((a, b) => b.min > a.min ? b : a), tot = actSum(l);
  return `<div class="card"><h2>Rècords</h2><div class="stats tot four">
    <div class="stat"><b>${Math.round(day[1])}</b><span>millor dia</span><em class="tr">${chDay(day[0])}</em></div>
    <div class="stat"><b>${Math.round(wk[1])}</b><span>millor setmana</span><em class="tr">${chDay(wk[0])}</em></div>
    <div class="stat"><b>${fmtMin(Math.round(lg.min))}</b><span>més llarg</span><em class="tr">${chDay(lg.date)}</em></div>
    <div class="stat"><b>${Math.round(tot.min / 60)}<small> h</small></b><span>en total</span><em class="tr">${tot.n} entrenos</em></div></div></div>`;
}

// Pàgina del dia: resum de tot el que vas fer aquell dia; la fletxa torna al calendari
const dayLong = ds => { const d = new Date(ds + 'T00:00:00'); return `${DAY_NAMES[(d.getDay() + 6) % 7]} ${d.getDate()} de ${MONTHS[d.getMonth()].toLowerCase()}`; };
function viewDay(ds) {
  const ss = S.sessions.filter(s => s.date === ds), wd = (new Date(ds + 'T00:00:00').getDay() + 6) % 7;
  const climbs = ss.flatMap(s => s.climbs || []), ex = ss.flatMap(s => s.exercises || []);
  const dayA = acts(ago(ds), ago(ds) + 1), dayT = actSum(dayA), mins = dayT.min, rpe = dayT.rpe ? dayT.rpe.toFixed(1) : '—';
  const best = climbs.length ? GRADES[Math.max(...climbs.map(c => gi(c.grade)))] : null;
  const flash = climbs.length ? Math.round(climbs.filter(c => c.result === 'flash').length / climbs.length * 100) : null;
  const byG = {}; climbs.forEach(c => { byG[c.grade] = (byG[c.grade] || 0) + 1; });
  const grades = Object.entries(byG).sort((a, b) => gi(b[0]) - gi(a[0]));
  const back = `<button class="dayback" aria-label="Tornar al calendari" onclick="calClose()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>`;
  const hm = {}; homeLog().filter(h => h.date === ds).forEach(h => { const k = h.name; hm[k] = (hm[k] || 0) + 1; });
  const names = [...new Set([...HOME_EX(), ...Object.keys(hm)])];
  const hmC = ds > today() ? '' : `<div class="card"><h2>A casa</h2><ul class="list">${names.map(n => `<li class="hmday"><span>${exLabel(n)}</span><span class="stepper"><button class="small" aria-label="Treure ${esc(n)}" ${hm[n] ? '' : 'disabled'} onclick="homeDel('${ds}','${n}')">−</button><b>${hm[n] || 0}</b><button class="small" aria-label="Afegir ${esc(n)}" ${(hm[n] || 0) >= homeMax(n) ? 'disabled' : ''} onclick="homePast('${ds}','${n}')">+</button></span></li>`).join('')}</ul></div>`;
  const addP = ds <= today() && !S.active ? `<button class="small pastbtn" onclick="beginPast('${ds}')">${ic('back')}Afegir una sessió aquest dia</button>` : '';
  if (!ss.length) return `<div class="card">${back}<h2 class="dayh">${dayLong(ds)}</h2>
    <p class="muted" style="margin:4px 0 0">${planDay(wd).length ? 'Planificat: ' + esc(planDay(wd).join(' · ')) : dayA.length ? 'Fora del pla' : 'Descans'}</p>
    ${dayA.length ? `<div class="stats" style="margin-top:12px"><div class="stat"><b>${mins}</b><span>min</span></div><div class="stat"><b>${Math.round(dayT.load)}</b><span>esforç</span></div><div class="stat"><b>${rpe}</b><span>intensitat</span></div></div>${muscBars(muscSum(dayA))}` : ''}${addP}</div>${hmC}`;
  return `<div class="card">${back}<h2 class="dayh">${dayLong(ds)}</h2>
    <div class="stats">
      <div class="stat"><b>${mins}</b><span>min</span></div>
      <div class="stat"><b>${Math.round(dayT.load)}</b><span>esforç</span></div>
      <div class="stat"><b>${rpe}</b><span>intensitat</span></div>
    </div>
    ${(() => { const m = muscSum(dayA); return Object.keys(m).length ? muscBars(m) : ''; })()}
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
function calPick(ds) { delSessAsk = -1; calOpen = ds; render(); document.scrollingElement.scrollTop = 0; }
function calClose() { calOpen = null; render(); }
// Setmanes naturals (dilluns a diumenge): k = 0 és l'actual, 1 l'anterior…
function weekInfo(k, dates) {
  const m = mondayOf(new Date()); m.setDate(m.getDate() - 7 * k);
  const days = [...Array(7)].map((_, i) => { const d = new Date(m); d.setDate(d.getDate() + i); return ymd(d); });
  return days.filter(d => dates.has(d)).length;
}
function streakStats() {
  const dates = trainedDates();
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
  const bySes = {}; S.sessions.forEach(s => { bySes[s.date] = 'done'; }); homeLog().forEach(h => { bySes[h.date] = bySes[h.date] || 'done home'; });
  const cells = [...Array(lead)].map(() => '<span></span>');
  for (let d = 1; d <= nd; d++) {
    const ds = `${y}-${pad2(m + 1)}-${pad2(d)}`, wd = (lead + d - 1) % 7;
    const cls = ['cal-day', bySes[ds] ? bySes[ds] : planDay(wd).length ? 'plan' : '', ds === todayS ? 'today' : '', calSel === ds ? 'sel' : ''].join(' ');
    cells.push(`<button class="${cls}" onclick="calPick('${ds}')">${d}</button>`);
  }
  return `<div class="card">
    <div class="stats">
      <div class="stat"><b>${st.streak}</b><span>ratxa</span></div>
      <div class="stat"><b>${st.thisWeek}${st.planned ? `<small>/${st.planned}</small>` : ''}</b><span>setmana</span></div>
      ${st.adherence === null ? '' : `<div class="stat"><b>${st.adherence} %</b><span>compliment</span></div>`}
    </div>
    <div class="cal-head"><button class="small" aria-label="Mes anterior" onclick="calMove(-1)">${ic('left')}</button><b>${MONTHS[m]} ${y}</b><button class="small" aria-label="Mes següent" onclick="calMove(1)">${ic('right')}</button></div>
    <div class="cal">${['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'].map(n => `<small>${n}</small>`).join('')}${cells.join('')}</div>
    <p class="muted cal-key"><span class="k done"></span> entrenat <span class="k home"></span> a casa <span class="k plan"></span> planificat</p>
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
    <div class="scrw"><p class="chr" aria-live="polite">Millor: ${dot(best)}${best}</p>
    <div class="scr"><svg viewBox="0 0 300 126" width="100%" role="img" aria-label="Millor via encadenada per setmana">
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
    </svg>${pts.map(p => { const w = Math.round((p[0] - 14) / (272 / (W - 1))); return chDot(p[0] / 300, p[1] / 126, `${w === W - 1 ? 'Últims 7 dies' : 'Setmana del ' + chDay(dayBack((W - 1 - w) * 7 + 6))}: ${GRADES[p[2]]}`); }).join('')}</div></div>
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
  'A casa': ['Hangboard a casa', 'Megos Hang', 'Dominades a la barra de casa', 'Multipack', 'Estiraments globals', 'Estiraments post-escalada'],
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
  'Megos Hang': 'repeaters.png',
  'Estiraments globals': 'isquios.png',
  'Estiraments post-escalada': 'est-extensors.png',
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
    { n: 'Elevacions de cames estirat', k: 'r', v: 15, s: 2, img: 'cames-estirat.png' },
    { n: 'Planxa lateral', k: 't', v: 30, s: 2, sd: 1, img: 'planxa-lateral.png' }] },
  cames: { n: 'Cames', ex: [
    { n: 'Deep squats', k: 'r', v: 30, s: 2, img: 'esquats.png' },
    { n: 'Bessons pujant', k: 'r', v: 20, s: 2, sd: 1, img: 'elevacions-bessons.png' },
    { n: 'Pistol squats', k: 'r', v: 5, s: 2, sd: 1, img: 'pistol-squats.png' }] },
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
// Estiraments guiats: v = segons per costat; gap = segons per canviar de posició
const MP_G = { pack: { n: 'Multipack', ex: [...mpMain, ...MP_PARTS.estir.ex.map(e => ({ ...e, seg: 1 }))] },
  glob: { n: 'Estiraments globals', gap: 5, ex: [
    { n: 'Coll', v: 20, sd: 1, img: 'est-coll.png' },
    { n: 'Pit a la paret', v: 25, sd: 1, img: 'est-pit-paret.png' },
    { n: 'Tríceps i dorsals', v: 25, sd: 1, img: 'est-triceps-dorsal.png' },
    { n: 'Quàdriceps', v: 25, sd: 1, img: 'quadriceps.png' },
    { n: 'Flexor del maluc', v: 30, sd: 1, img: 'zancades.png' },
    { n: 'Bessons', v: 30, img: 'flexions-pica.png' },
    { n: 'Gat', v: 30, img: 'gat.png' },
    { n: 'Esquena', v: 30, img: 'esquena.png' },
    { n: 'Abdominals', v: 30, img: 'estirament-abdominals.png' },
    { n: 'Isquios', v: 30, img: 'isquios.png' },
    { n: 'Papallona', v: 30, img: 'papallona.png' },
    { n: 'Obrir cames', v: 30, img: 'obrir-cames.png' },
    { n: 'Genoll al pit', v: 25, sd: 1, img: 'est-genoll-pit.png' }].map(e => ({ ...e, k: 't', s: 1 })) },
  post: { n: 'Estiraments post-escalada', gap: 5, ex: [
    { n: 'Flexors dels dits', v: 30, sd: 1, img: 'estiraments-avantbracos.png' },
    { n: "Extensors de l'avantbraç", v: 30, sd: 1, img: 'est-extensors.png' },
    { n: 'Dits oberts', v: 20, sd: 1, img: 'est-dits-oberts.png' },
    { n: 'Canells', v: 30, img: 'est-canells-pregaria.png' },
    { n: 'Pit, espatlla i bíceps', v: 30, sd: 1, img: 'est-pit-paret.png' },
    { n: 'Tríceps i dorsals', v: 30, sd: 1, img: 'est-triceps-dorsal.png' },
    { n: 'Coll i trapezi', v: 20, sd: 1, img: 'est-coll.png' },
    { n: 'Dorsals i esquena', v: 40, img: 'esquena.png' },
    { n: 'Malucs', v: 40, img: 'mobilitat-malucs.png' }].map(e => ({ ...e, k: 't', s: 1 })) } };
const packOf = n => Object.keys(MP_G).find(g => MP_G[g].n === n) || null;
// Músculs del Multipack, calculats dels seus exercicis (cada sèrie pesa igual; per costat compta doble; els estiraments pesen un quart)
const MP_MUSC = { 'L-sit': { core: 1, bracos: .3, espatlles: .3 }, 'Planxa': { core: 1, espatlles: .4 }, 'Elevacions de cames estirat': { core: 1 }, 'Planxa lateral': { core: 1, espatlles: .3 },
  'Deep squats': { cames: 1 }, 'Bessons pujant': { cames: 1 }, 'Pistol squats': { cames: 1, core: .2 }, 'Flexions': { bracos: .7, espatlles: .4, core: .2 }, 'Fons (dips)': { bracos: .8, espatlles: .4 },
  'Avantbraços': { dits: 1 }, 'Gat': { esquena: .7, core: .3 }, 'Esquena': { esquena: 1 }, 'Abdominals': { core: 1 }, 'Quàdriceps': { cames: 1 }, 'Papallona': { cames: 1 }, 'Isquios': { cames: 1 }, 'Obrir cames': { cames: 1 },
  'Coll': { espatlles: 1 }, 'Coll i trapezi': { espatlles: .7, esquena: .3 }, 'Pit a la paret': { antag: .6, espatlles: .4 }, 'Pit, espatlla i bíceps': { antag: .4, espatlles: .3, bracos: .3 }, 'Tríceps i dorsals': { bracos: .5, esquena: .5 },
  'Flexor del maluc': { cames: 1 }, 'Bessons': { cames: 1 }, 'Genoll al pit': { cames: 1 }, 'Malucs': { cames: 1 }, 'Dorsals i esquena': { esquena: 1 },
  'Flexors dels dits': { dits: 1 }, "Extensors de l'avantbraç": { dits: 1 }, 'Dits oberts': { dits: 1 }, 'Canells': { dits: 1 } };
Object.keys(MP_G).forEach(g => { const r = {}; MP_G[g].ex.forEach(e => { const w = (e.seg ? .25 : 1) * e.s * (e.sd ? 2 : 1), m = MP_MUSC[e.n] || {}, t = Object.values(m).reduce((a, b) => a + b, 0) || 1; Object.entries(m).forEach(([k, v]) => { r[k] = (r[k] || 0) + w * v / t; }); }); MUSC_MP[g] = r; });
let mp = null;
const mpTarget = e => e.k === 'r' ? (S.mpReps && S.mpReps[e.n]) || e.v : e.v;
function mpBuild(g) {
  const ex = MP_G[g].ex, gap = MP_G[g].gap, units = [];
  [0, 1].forEach(seg => { const ids = ex.map((e, ei) => ei).filter(ei => (ex[ei].seg || 0) === seg); if (!ids.length) return; const maxS = Math.max(...ids.map(ei => ex[ei].s));
    for (let r = 1; r <= maxS; r++) ids.forEach(ei => { if (ex[ei].s >= r) units.push({ ei, s: r }); }); });   // sèries intercalades
  const st = [{ t: 'ready', end: 3 }];
  units.forEach((u, ui) => {
    const e = ex[u.ei];
    if (gap) {   // estiraments: esquerra i dreta seguides, amb uns segons per canviar
      const nx = units[ui + 1], sd = e.sd ? ['Esquerra', 'Dreta'] : [null];
      sd.forEach((side, k) => { st.push({ t: 'work', ei: u.ei, s: 1, u: ui, side, v: e.v, end: e.v }); if (sd[k + 1]) st.push({ t: 'rest', ei: u.ei, s: 1, u: ui + .4, side: sd[k + 1], end: gap, short: true }); });
      if (nx) st.push({ t: 'rest', ei: nx.ei, s: 1, u: ui + .5, side: ex[nx.ei].sd ? 'Esquerra' : null, end: gap });
      return;
    }
    if (e.k === 'c') for (let r = 1; r <= e.reps; r++) {
      st.push({ t: 'work', ei: u.ei, s: u.s, u: ui, r, nr: e.reps, v: e.on, end: e.on });
      if (r < e.reps) st.push({ t: 'rest', ei: u.ei, s: u.s, u: ui + .4, r, nr: e.reps, end: e.off, short: true });
    } else (e.sd ? ['Esquerra', 'Dreta'] : [null]).forEach(side => st.push(e.k === 'r' ? { t: 'log', ei: u.ei, s: u.s, u: ui, side, v: mpTarget(e), end: 0 } : { t: 'work', ei: u.ei, s: u.s, u: ui, side, v: mpTarget(e), end: e.k === 't' ? e.v : 0 }));
    const nx = units[ui + 1];
    if (nx && e.k !== 'n') st.push({ t: 'rest', ei: nx.ei, s: nx.s, u: ui + .5, end: MP_REST });
  });
  return st;
}
function startMultipack(g = 'pack', fresh, from) {
  if (itvRun) return go('timer');
  if (mp || (from !== 'session' && homeOn(MP_G[g].n).length >= homeMax(MP_G[g].n))) return;
  audioOn(); itvSeq++;
  const sv = fresh ? null : mpSaved(g);
  mp = { g, from, t0: Date.now() - (sv ? sv.el : 0), steps: mpBuild(g), i: 0, val: 0, lastv: sv ? sv.lastv : {}, best: sv ? sv.best : {}, timer: null, last: 0, warned: false };
  itvFrom = null; hgView = false; go('timer'); mpGo(sv ? sv.i : 0, Date.now());
}
// El punt on ets es guarda a cada pas: si surts, canvies de pestanya o es tanca l'app, el pots continuar el mateix dia
const MP_KEY = 'escalada-multipack', mpKey = g => g === 'pack' ? MP_KEY : `${MP_KEY}-${g}`;
function mpSaved(g = 'pack') {
  try { const d = JSON.parse(localStorage.getItem(mpKey(g))); return d && d.date === today() && d.i > 0 && d.n === mpBuild(g).length ? d : null; } catch { return null; }
}
function mpKeep() {
  const m = mp; if (!m || m.done) return;
  const off = m.pausedAt ? Date.now() - m.pausedAt : 0;
  try { localStorage.setItem(mpKey(m.g), JSON.stringify({ date: today(), i: m.i, n: m.steps.length, el: Date.now() - m.t0 - off, lastv: m.lastv, best: m.best || {} })); } catch {}
}
function mpForget(g = 'pack') { try { localStorage.removeItem(mpKey(g)); } catch {} }
function mpStop() { if (mp) { mpKeep(); clearTimeout(mp.timer); mp = null; } wakeSync(); }
function mpQuit() { mpStop(); go('session'); }
function mpGo(i, t0) {
  const m = mp; if (!m) return;
  m.i = i; const st = m.steps[i]; m.last = 0; m.warned = false; m.paused = 0; if (m.pausedAt) { m.t0 += Date.now() - m.pausedAt; m.pausedAt = 0; }
  st.at = st.end ? t0 + st.end * 1000 : 0;
  if (st.t === 'log') m.val = (m.lastv && m.lastv[MP_G[m.g].ex[st.ei].n]) || st.v;
  mpKeep(); mpDraw(); wakeSync(); mpTick();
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
  mpForget(m.g);
  const ses = m.from === 'session' && S.active;   // al pati queda dins de la sessió; a casa, a l'historial de casa
  if (ses) sesExMark(MP_G[m.g].n, true); else homeAdd(MP_G[m.g].n, { g: m.g, reps: { ...m.best }, min: Math.max(1, Math.round((Date.now() - m.t0) / 60000)) });
  save(); mpDraw(); wakeSync(); toast(ses ? 'Fet' : `+${G_HOME} tirades`);
  setTimeout(() => { if (mp === m) { mpStop(); if (tab === 'timer') go('session'); } }, 2600);
}
// Pausa: guarda el temps que quedava i el recupera en continuar
function mpPause() {
  const m = mp, st = m && m.steps[m.i]; if (!m || m.done || !st.end) return;
  if (m.paused) { st.at = Date.now() + m.paused; m.paused = 0; m.t0 += Date.now() - m.pausedAt; m.pausedAt = 0; m.last = 0; mpDraw(); mpTick(); }
  else { m.paused = Math.max(1, st.at - Date.now()); m.pausedAt = Date.now(); clearTimeout(m.timer); mpDraw(); }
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
  if (left <= 0) return mpAdvance(st.at, left > -1.5);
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
  const nm = m.done && g.gap ? esc(g.n) : st.t === 'rest' && !st.short ? `Següent: ${esc(e.n)}` : st.t === 'ready' ? esc(g.n) : esc(e.n);
  const sd = st.side ? `<span class="mpside">${st.side}</span>` : '';
  const det = m.done && g.gap ? '' : st.t === 'work' || st.t === 'log' || st.t === 'rest' ? (k === 'n' ? '' : g.gap ? sd : `${sd}<small>${st.r ? `rep ${st.r}/${st.nr} · ` : ''}sèrie ${st.s}/${e.s}</small>`) : '';
  const isLog = st.t === 'log', manual = !st.end && !isLog && st.t === 'work';
  const val = isLog ? `<b id="mpval">${m.val}</b>` : k === 'n' && st.t === 'work' ? '' : st.t === 'work' && k === 'r' ? `<b id="mpn">${st.v}</b><span class="mpx">×</span>` : `<b id="mpn">${st.end}</b>`;
  const btn = manual ? `<button class="hg-btn mpok" aria-label="${k === 'n' ? 'Següent' : 'Fet'}" onclick="mpOk()">${ic(k === 'n' ? 'next' : 'check')}</button>`
    : isLog ? `<button class="hg-btn mpok" aria-label="Desar" onclick="mpLog()">${ic('check')}</button>`
    : `<button class="hg-btn" aria-label="${m.paused ? 'Continuar' : 'Pausa'}" onclick="mpPause()">${ic(m.paused ? 'play' : 'pause')}</button>`;
  // Controls: reiniciar l'exercici, saltar el descans (només al descans) i passar a l'exercici següent
  const ctl = `<div class="mpctl"><button aria-label="Exercici anterior" onclick="mpBack()">${ic('back')}<span>Enrere</span></button><button aria-label="Reiniciar" onclick="mpRestart()">${ic('restart')}<span>Reiniciar</span></button>${st.t === 'rest' && !st.short && !g.gap ? `<button aria-label="Saltar el descans" onclick="mpSkip()">${ic('next')}<span>Descans</span></button>` : ''}<button aria-label="Passar a l'exercici següent" onclick="mpSkipEx()">${ic('skip')}<span>Passar</span></button></div>`;
  // sèries fetes de l'exercici actual (les unitats anteriors són les ja acabades)
  const done = ei => new Set(m.steps.filter(x => (x.t === 'work' || x.t === 'log') && x.ei === ei && x.u < st.u).map(x => x.s)).size;
  const sets = k === 'n' || !e.s || g.gap ? '' : [...Array(e.s)].map((_, i) => `<i class="${m.done || done(st.ei) > i ? 'done' : (st.t === 'work' || st.t === 'log') && st.s === i + 1 ? 'cur' : ''}"></i>`).join('');
  const exs = g.ex.map((x, i) => { const ws = g.gap ? m.steps.map((q, j) => q.t === 'work' && q.ei === i ? j : -1).filter(j => j >= 0) : null;   // estiraments: mig punt per costat
    const dn = m.done ? x.s : ws ? ws.filter(j => j < m.i).length / ws.length : done(i), f = Math.min(1, (dn + (i === st.ei && (st.t === 'work' || st.t === 'log') ? .5 / (ws ? ws.length : 1) : 0)) / x.s); return `<i class="${f >= 1 ? 'done' : ''}" style="--f:${f}"><b></b></i>`; }).join('');
  const stage = isLog ? ' style="touch-action:none;user-select:none" onpointerdown="mpDown(event)" onpointermove="mpMove(event)" onpointerup="mpUp(event)" onpointercancel="mpUp(event)"' : '';
  return `<button class="dayback" aria-label="Sortir" onclick="mpQuit()"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>
    <div class="hg-stage"${stage}><div class="hg-glow"></div>
      <svg class="hg-ring" viewBox="0 0 200 200" aria-hidden="true"><circle class="t" cx="100" cy="100" r="88"/><circle class="p" id="mpr" cx="100" cy="100" r="88" style="stroke-dasharray:${HG_C.toFixed(1)};stroke-dashoffset:0"/></svg>
      <div class="hg-mid"><span class="hg-img">${mpImg(e, m.g)}</span><span class="hg-pause" aria-hidden="true"><i></i><i></i></span>${m.done ? '' : val}${isLog ? '<span class="mphint" aria-hidden="true">‹ +1 &nbsp;·&nbsp; −1 ›</span>' : ''}
        <span class="hg-win" aria-hidden="true">${ic('check')}${m.from === 'session' ? '' : `<em>+${G_HOME}<small>${ic('star')}</small></em>`}</span></div></div>
<div class="mprow">${isLog ? '<button aria-label="Una menys" onclick="mpBump(-1)">−</button>' : ''}<p class="mplabel"><b>${nm}</b>${det}</p>${isLog ? '<button aria-label="Una més" onclick="mpBump(1)">+</button>' : ''}</div>
    <div class="hg-sets mpex" aria-hidden="true">${exs}</div>
    <div class="hg-reps" aria-hidden="true">${sets}</div>${m.done ? '' : btn + ctl}`;
}
function mpDraw() {
  const w = $('mpw'); if (!w || !mp) return;
  const st = mp.steps[mp.i]; w.className = mpCls(mp, st) + (MP_G[mp.g].gap ? ' st' : ''); w.innerHTML = mpInner();
  if (mp.paused) mpDrawTick(mp.paused / 1000, st);
}
function mpDrawTick(left, st) {
  const r = $('mpr'); if (r) r.style.strokeDashoffset = (HG_C * (1 - Math.max(0, Math.min(1, left / st.end)))).toFixed(1);
  const n = $('mpn'); if (n) { const v = String(Math.max(0, Math.ceil(left))); if (n.textContent !== v) n.textContent = v; }
}
function viewMp() { return `<div class="${mpCls(mp, mp.steps[mp.i])}${MP_G[mp.g].gap ? ' st' : ''}" id="mpw">${mpInner()}</div>`; }
const homeMin = name => { const p = EX_PRESETS[name]; return p ? Math.round((p.sets * (p.reps * p.work + (p.reps - 1) * p.rest) + (p.sets - 1) * p.setRest) / 60) : name === 'Multipack' ? 40 : packOf(name) ? Math.round(mpBuild(packOf(name)).reduce((a, x) => a + x.end, 0) / 60) : HOME_MIN; };
function homePast(ds, name) {
  if (ds > today() || homeOn(name, ds).length >= homeMax(name)) return;
  homeLog().push({ date: ds, name, t: new Date(ds + 'T12:00:00').getTime(), min: homeMin(name), ...(packOf(name) ? { g: packOf(name) } : {}) }); save(); render();
}
function homeDel(ds, name) { const l = homeLog(); for (let k = l.length - 1; k >= 0; k--) if (l[k].date === ds && l[k].name === name) { l.splice(k, 1); break; } save(); render(); }
function homeUndo(name) {
  const l = homeLog(); for (let k = l.length - 1; k >= 0; k--) if (l[k].date === today() && l[k].name === name) { l.splice(k, 1); break; }
  save(); render();
}
function startHomeTimer(name) {
  const p = EX_PRESETS[name]; if (!p) return; if (itvRun || mp) return go('timer');
  if (homeOn(name).length >= homeMax(name)) return go('session');
  Object.assign(itv, p); itvDone = false; saveItv();
  itvFrom = { tab: 'casa', name }; hgView = true;
  go('timer'); itvStart();
}
const fmtWait = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}` : `${m} min`; };
function viewHomeCard(list = homeItems()) {
  const rows = list.map(name => {
    const t = homeOn(name), full = t.length >= homeMax(name), wait = homeMax(name) > 1 && t.length === 1 ? t[0].t + HOME_GAP - Date.now() : 0;
    const dots = [...Array(homeMax(name))].map((_, k) => `<i class="${t[k] ? 'on' : ''}">${t[k] ? ic('check') : ''}</i>`).join('');
    const act = full ? `<button class="small hmdone" aria-label="Desfer l'última" onclick="homeUndo('${name}')">${ic('check')}</button>`
      : `<button class="small ${wait > 0 ? '' : 'primary'}" style="flex:none" onclick="homeTap('${name}')">${EX_PRESETS[name] ? ic('play') + 'Timer' : ic('check') + 'Fet'}</button>`;
    const g = packOf(name);
    if (g) {
      const sv = full ? null : mpSaved(g), tot = sv ? mpBuild(g).length : 0;
      return `<li class="hmrow"><span class="hmdots" aria-label="${t.length} de ${homeMax(name)}">${dots}</span><span style="flex:1;min-width:0"><b>${exLabel(name)}</b><small class="muted exttot">${sv ? `A mitges · ${Math.round(sv.i / tot * 100)} % · <a href="#" onclick="mpForget('${g}');render();return false">De nou</a>` : g === 'pack' ? 'Core · Cames · Braços · Estiraments' : `${homeMin(name)} min`}</small></span>${full ? `<button class="small hmdone" aria-label="Desfer l'última" onclick="homeUndo('${name}')">${ic('check')}</button>` : `<button class="small primary" style="flex:none" onclick="startMultipack('${g}')">${ic('play')}${sv ? 'Continuar' : 'Començar'}</button>`}</li>`;
    }
    return `<li class="hmrow"><span class="hmdots" aria-label="${t.length} de ${homeMax(name)}">${dots}</span>
      <span style="flex:1;min-width:0"><b>${exLabel(name)}</b>${wait > 0 ? `<small class="muted exttot">2a d'aquí ${fmtWait(wait)}</small>` : EX_PRESETS[name] ? `<small class="muted exttot">${itvPresetLabel(EX_PRESETS[name])}</small>` : ''}</span>${act}</li>`;
  }).join('');
  return `<div class="card" id="homecard"><div class="cardhead"><h2>A casa</h2>${list.includes(HANGBOARD_EX) ? `<span class="tag">${ic('home')}Hangboard 2 cops</span>` : ''}</div><ul class="list">${rows}</ul></div>`;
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
  x.fillStyle = '#c8402a'; x.beginPath(); x.arc(W / 2, 195, 62, 0, 7); x.fill();   // sol
  x.strokeStyle = '#c8402a'; x.lineWidth = 10; x.lineCap = 'round'; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; x.beginPath(); x.moveTo(W / 2 + Math.cos(t) * 80, 195 + Math.sin(t) * 80); x.lineTo(W / 2 + Math.cos(t) * 102, 195 + Math.sin(t) * 102); x.stroke(); }
  const s = Math.floor(560 / (n + 8)), S_ = s * (n + 8), ox = Math.round((W - S_) / 2), oy = 330;
  x.fillStyle = '#fff'; x.fillRect(ox, oy, S_, S_); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(ox + (k + 4) * s, oy + (r + 4) * s, s, s);
  x.fillStyle = '#100f0e'; x.font = '800 54px system-ui,sans-serif'; x.fillText('CLIMB', W / 2, 1000);
  x.fillStyle = '#c8402a'; x.font = '600 34px system-ui,sans-serif'; x.fillText('Hangboard', W / 2, 1060);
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
function almSet(k, key, v) { const x = alm().list[k]; x[key] = key === 'on' ? !!v : (v || x.time); if (key === 'time') { const d = alm().done; d.k = d.k.filter(i => i !== k); } save(); }
function openAlarm() {
  const a = alm(); save();
  almS = { mode: 'set' };
  // Activades: les hores queden bloquejades; per canviar-les o desactivar-les cal escanejar la targeta
  const lock = !!a.armed;
  almBox(`<div class="almc"><div class="almh"><h2>${ic('home')}Alarmes</h2><button aria-label="Tancar" onclick="almClose()">${ic('x')}</button></div>
    ${a.list.map((x, k) => `<div class="almrow"><label class="almsw"><input type="checkbox" aria-label="Activar l'alarma ${k + 1}" ${x.on ? 'checked' : ''} ${lock ? 'disabled' : ''} onchange="almSet(${k},'on',this.checked)"><i></i></label>
      <span>${k ? '2a' : '1a'}</span><input type="time" aria-label="Hora de l'alarma ${k + 1}" value="${x.time}" ${lock ? 'disabled' : ''} onchange="almSet(${k},'time',this.value)"></div>`).join('')}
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
  almBox(`<div class="almr"><span class="almk" aria-hidden="true">${ic('sun')}</span><b id="almclk"></b>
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
    if (!almS || almS.mode !== 'scan') return st.getTracks().forEach(t => t.stop());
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
  S.active = { id: Date.now(), date: d, past: true, dur: 90, start: Date.now(), type: 'escalada', fin: true, climbs: [], exercises: [], warmup: null, pick: { color, level: 'fàcil', style: 'bloc', result: 'flash' } };
  finParts(S.active); pastAsk = false; calOpen = null; save(); go('session');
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
  if (planOff[i]) planOff[i] = planOff[i].filter(x => x !== name);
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
function clearPlan() { S.plan = {}; planOff = {}; planClearAsk = false; planAdd = -1; save(); render(); }

// ---------- M'he lesionat: el que portaves el dia de la lesió queda com a tope, i avisa quan t'hi tornes a acostar ----------
// S.hurt = [{ id, z: zona, date, cop: 1 si va ser un accident, t: nota, end: dia que ja estaves bé }]. Els valors surten sempre de l'historial.
const HZ = { dits: ['Dits', 'els dits', ['dits']], canells: ['Canells', 'els canells', ['dits']], colzes: ['Colzes', 'els colzes', ['bracos', 'dits']], espatlles: ['Espatlles', 'les espatlles', ['espatlles']],
  esquena: ['Esquena', 'l\'esquena', ['esquena']], genolls: ['Genolls', 'els genolls', ['cames']], turmells: ['Turmells', 'els turmells', ['cames']], altres: ['Una altra', 'el cos', null] };
const hurts = () => (Array.isArray(S.hurt) ? S.hurt : []).filter(h => h && HZ[h.z] && /^\d{4}-\d\d-\d\d$/.test(h.date));
const hurtOn = () => hurts().filter(h => !h.end);
const hurtLoad = (l, z) => l.reduce((t, a) => t + (HZ[z][2] ? HZ[z][2].reduce((x, k) => x + (a.m[k] || 0), 0) : a.load), 0);
const hNum = (v, d = 1) => v.toFixed(d).replace('.', ',');
// Com estaves fa `g` dies: esforç de la zona en 7 dies, pujada respecte de les 4 setmanes d'abans, dies seguits, son i pols
function hurtVals(z, g) {
  const sum = (a, b) => hurtLoad(acts(g + a, g + b), z), dates = trainedDates(), day = n => ymd(dayBack(n)), W = well(), v = { m7: sum(0, 7) };
  const p = sum(7, 35) / 4; v.r = p && Math.max(-1, ...[...dates].map(ago)) >= g + 21 ? v.m7 / p : 0;
  let i = dates.has(day(g)) ? g : g + 1; v.dr = 0; while (dates.has(day(i))) { v.dr++; i++; }
  const sl = [0, 1, 2].map(n => (W[day(g + n)] || {}).sl).filter(Boolean); v.sl = sl.length > 1 ? avg(sl) : 0;
  const h = (W[day(g)] || {}).rhr || (W[day(g + 1)] || {}).rhr, b = [...Array(28)].map((_, n) => (W[day(g + 2 + n)] || {}).rhr).filter(Boolean); v.rhr = h && b.length > 4 ? h - avg(b) : 0;
  return v;
}
// Què era fora del normal el dia de la lesió: això són els topes. Un accident no en posa cap.
const HF = { m7: ['Esforç', v => Math.round(v), (v, a) => v > 0 && (!a.r || a.r >= .9)], r: ['Pujada', v => `×${hNum(v)}`, v => v >= 1.3], dr: ['Dies seguits', v => v, v => v >= 3], sl: ['Son', v => `${hNum(v)} h`, v => v > 0 && v < 6.5], rhr: ['Pols en repòs', v => `${v < 0 ? '−' : '+'}${Math.abs(Math.round(v))}`, v => v >= 4] };
function hurtCaps(h) {
  if (h.cop) return [];
  const a = hurtVals(h.z, Math.max(0, ago(h.date))), n = hurtVals(h.z, 0);
  return Object.keys(HF).filter(k => HF[k][2](a[k], a)).map(k => ({ k, cap: a[k], now: n[k], q: k === 'sl' ? n.sl ? a.sl / n.sl : 0 : Math.max(0, n[k] / a[k]) }));
}
// 0 lluny · 1 a prop · 2 al tope. Mana l'esforç; la resta compta si torna a coincidir
function hurtLevel(c) {
  const m = c.find(x => x.k === 'm7'), o = c.filter(x => x.k !== 'm7' && x.q >= 1).length;
  if (!m) return o > 1 ? 1 : 0;
  return m.q >= 1 || (m.q >= .85 && o) ? 2 : m.q >= .85 || (m.q >= .6 && o) ? 1 : 0;
}
function hurtWarn() {
  const by = {}, on = hurtOn().map(h => h.z);
  hurts().filter(h => h.end && !on.includes(h.z)).forEach(h => { const c = hurtCaps(h), l = hurtLevel(c); if (l && (!by[h.z] || l > by[h.z].l)) by[h.z] = { h, c, l }; });
  return Object.values(by).map(({ h, c, l }) => `<div class="card hwarn l${l}"><h2>${warnI()}${l > 1 ? 'Para' : 'Compte'} amb ${HZ[h.z][1]}</h2><p>Com quan et vas lesionar (${chDay(h.date)})</p>${hurtRows(c.filter(x => x.k === 'm7' || x.q >= 1))}</div>`).join('');
}
const hurtRows = c => `<div class="mbars hrows">${c.map(x => `<div class="chrow chh" style="--mc:${x.q >= 1 ? 'var(--bad)' : x.q >= .85 ? '#f2c14e' : '#3fd1a4'}"><b>${HF[x.k][0]}</b><span><u style="width:${Math.min(100, x.q * 100).toFixed(0)}%"></u></span><em>${x.k !== 'm7' && !x.now ? '—' : HF[x.k][1](x.now)}<small> / ${HF[x.k][1](x.cap)}</small></em></div>`).join('')}</div>`;
const hurtDay = h => Math.max(0, ago(h.date)) + 1;
const hurtHome = () => hurtOn().map(h => `<div class="card hon"><div><b>Lesió · ${HZ[h.z][0].toLowerCase().replace('una altra', 'cos')}</b><small>Dia ${hurtDay(h)}</small></div><button onclick="hurtEnd(${+h.id})">Ja estic bé</button></div>`).join('') + hurtWarn();
let hurtNew = null, hurtDel = 0;
function hurtOpen() { hurtNew = { z: '', date: today(), cop: 0, t: '' }; render(); }
function hurtSave() {
  const n = hurtNew; if (!n) return;
  if (!n.z) return toast('Tria on t\'has fet mal');
  if (!/^\d{4}-\d\d-\d\d$/.test(n.date) || n.date > today()) return toast('Revisa el dia');
  S.hurt = [...hurts(), { id: Date.now(), z: n.z, date: n.date, ...(n.cop ? { cop: 1 } : {}), ...(n.t.trim() ? { t: n.t.trim() } : {}) }]; hurtNew = null; save(); testSync(); render(); toast('Lesió apuntada');
}
function hurtEnd(id) { const h = hurts().find(x => x.id === id); if (!h) return; h.end = today(); save(); testSync(); render(); toast('M\'alegro!'); }
function hurtRm(id) { if (hurtDel !== id) { hurtDel = id; return render(); } hurtDel = 0; S.hurt = hurts().filter(x => x.id !== id); save(); testSync(); render(); }
function viewHurt() {
  const n = hurtNew, l = [...hurts()].sort((a, b) => (!!a.end - !!b.end) || (a.date < b.date ? 1 : -1));
  const form = n && `<label>On?</label><div class="chips">${Object.entries(HZ).map(([k, z]) => `<button class="chip${n.z === k ? ' on' : ''}" aria-pressed="${n.z === k}" onclick="hurtNew.z='${k}';render()">${z[0]}</button>`).join('')}</div>
    <label>Com?</label><div class="seg">${['Per esforç', 'Cop o caiguda'].map((x, i) => `<button class="${n.cop === i ? 'on' : ''}" aria-pressed="${n.cop === i}" onclick="hurtNew.cop=${i};render()">${x}</button>`).join('')}</div>
    <label for="hudate">Quin dia?</label><input id="hudate" type="date" max="${today()}" value="${esc(n.date)}" onchange="hurtNew.date=this.value">
    <label for="hunote">Què feies?</label><input id="hunote" maxlength="80" autocomplete="off" placeholder="Opcional" value="${esc(n.t)}" oninput="hurtNew.t=this.value">
    <p class="row" style="margin:14px 0 0"><button onclick="hurtNew=null;render()">Cancel·lar</button><button class="primary" onclick="hurtSave()">Desar</button></p>`;
  return `<div class="card hurtc"><h2>Lesions</h2>${form || `<button class="hbtn" onclick="hurtOpen()">${ic('warn')}M'he lesionat</button>`}
    ${l.map(h => { const c = hurtCaps(h); return `<div class="hit"><div class="cardhead"><b>${HZ[h.z][0]}</b><small>${chDay(h.date)}</small>${h.end ? '' : `<span class="tag bad">Dia ${hurtDay(h)}</span>`}</div>
      ${h.t ? `<p class="muted">${esc(h.t)}</p>` : ''}${c.length ? `<p class="hcap"><span>Ara / tope</span></p>${hurtRows(c)}` : `<p class="muted">${h.cop ? 'Cop o caiguda, sense tope' : !hurtVals(h.z, Math.max(0, ago(h.date))).m7 ? 'Sense tope: no hi ha entrenos d\'aquells dies' : 'Sense tope: no portaves res fora del normal'}</p>`}
      <div class="padd">${h.end ? '' : `<button class="primary" onclick="hurtEnd(${+h.id})">Ja estic bé</button>`}<button class="${hurtDel === h.id ? 'danger' : ''}" onclick="hurtRm(${+h.id})">${hurtDel === h.id ? 'Segur?' : 'Esborrar'}</button></div></div>`; }).join('')}</div>`;
}
// Gràfica: esforç de la zona lesionada (7 dies acumulats) dia a dia, amb el tope i el dia de cada lesió
function chHurt(B) {
  return [...new Set(hurts().map(h => h.z))].map(z => {
    const D = B.R, d = Array(D + 7).fill(0); acts(0, D + 7).forEach(a => { d[ago(a.date)] += hurtLoad([a], z); });
    const H = hurts().filter(h => h.z === z), caps = H.map(h => (hurtCaps(h).find(c => c.k === 'm7') || {}).cap).filter(Boolean), cap = caps.length ? Math.min(...caps) : 0, st = D > 100 ? 3 : 1, P = [];
    for (let g = D - 1; g >= 0; g--) if (g % st === 0) P.push([g, d.slice(g, g + 7).reduce((a, b) => a + b, 0)]);
    const mx = Math.max(1, cap, ...P.map(p => p[1])) * 1.08, X = g => 4 + (1 - g / (D - 1)) * 288, Y = v => 112 - v / mx * 104, w = 288 / P.length, now = P[P.length - 1][1], hd = g => H.some(h => ago(h.date) <= g && ago(h.date) > g - st);
    return chCard(`Esforç i lesió · ${HZ[z][0].toLowerCase().replace('una altra', 'cos')}`, `<svg class="chs" viewBox="0 0 296 118" role="img" aria-label="Esforç de 7 dies: ${Math.round(now)}${cap ? `, tope ${Math.round(cap)}` : ''}"><line x1="4" x2="292" y1="112" y2="112" class="chx"/>
      ${H.filter(h => ago(h.date) >= 0 && ago(h.date) < D).map(h => `<line x1="${X(ago(h.date)).toFixed(1)}" x2="${X(ago(h.date)).toFixed(1)}" y1="4" y2="112" stroke="var(--bad)" stroke-width="2"/>`).join('')}
      ${cap ? `<line x1="4" x2="292" y1="${Y(cap).toFixed(1)}" y2="${Y(cap).toFixed(1)}" stroke="#f2c14e" stroke-width="1.5" stroke-dasharray="5 4"/>` : ''}<polyline points="${P.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}" class="chl" stroke="var(--text)"/>
      ${P.map(([g, v]) => `<g class="chp" data-t="${chDay(dayBack(g))}: ${Math.round(v)}${hd(g) ? ' · lesió' : ''}"><rect x="${(X(g) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="118"/><line x1="${X(g).toFixed(1)}" x2="${X(g).toFixed(1)}" y1="6" y2="112"/><circle cx="${X(g).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4"/></g>`).join('')}</svg>
      <div class="wkl"><span>${chDay(dayBack(D - 1))}</span><span>ara</span></div>${chLeg([...(cap ? [['#f2c14e', 'Tope']] : []), ['var(--bad)', 'Lesió']])}`, cap ? `Ara: ${Math.round(now)} de ${Math.round(cap)}` : `Ara: ${Math.round(now)}`);
  }).join('');
}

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
const HARD_FINGER = ['Hangboard a casa', 'Megos Hang', 'Kilter board','Bloc límit', 'Campus', 'Suspensions màximes al llistó', 'Dits 5×10', 'Repeaters 7/3', 'Penjades a regleta 20 mm', '4×4'];
// Avantbraç sense càrrega de politja: no se senyala amb ⚠ encara que sigui del grup de dits
const FOREARM_OK = ['Wrist roller', 'Curl de canell invers', 'Curl de canell', 'Massilla per als dits'];
const injList = () => (S.injuries = S.injuries || []);
const injById = id => injList().find(j => j.id === id);
const injName = j => `${j.zone} · ${j.finger.toLowerCase()} ${j.hand}`;
// Exercicis del pla que poden carregar el dit lesionat (es marquen amb ⚠)
function injRisk(name) {
  const mu = hurtOn().length && !/^(Estirament|Mobilitat|Foam|Massilla)/.test(name) && muscOf(name);
  if (mu && hurtOn().some(h => (HZ[h.z][2] || []).some(k => mu[k] >= .5))) return true;   // carrega la zona lesionada
  return injList().some(j => j.phase <= 2 ? PLAN_CATALOG['Escalada'].concat(PLAN_CATALOG['Dits i antebraços'], PLAN_CATALOG['Esquena'], ['Hangboard a casa', 'Megos Hang', 'Dominades a la barra de casa']).includes(name) && !FOREARM_OK.includes(name)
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

// La setmana a dalt (cada columna és un dia i la seva alçada, l'esforç previst) i, a sota, només el dia triat
const DAY_2 = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'];
let planSel = -1, planCopy = false;
function planPick(i) { planSel = i; planAdd = -1; planCopy = false; render(); }
// Esforç previst d'un dia i músculs: una sessió d'escalada val la teva mitjana, un exercici de gym ~60 i els de casa, el que dura cada un
function planLoad(i) {
  const r = { escalada: 0, gym: 0, casa: 0 }, m = {}, l = planDay(i), cl = l.filter(isClimbEx), past = S.sessions.filter(s => s.type === 'escalada' && loadOf(s)).slice(0, 10);
  const avg = past.length ? past.reduce((a, s) => a + loadOf(s), 0) / past.length : 540;
  l.forEach(n => {
    const home = isHomeEx(n), climb = isClimbEx(n), L = climb ? avg / cl.length : home ? homeMin(n) * (HOME_RPE_BY[n] || HOME_RPE) * homeMax(n) : PLAN_CATALOG['Recuperació'].includes(n) ? 20 : 60;
    r[climb ? 'escalada' : home ? 'casa' : 'gym'] += L;
    const mu = muscOf(n);
    if (mu) Object.entries(spread([mu], L)).forEach(([k, v]) => { m[k] = (m[k] || 0) + v; });
  });
  return { r, m, tot: r.escalada + r.gym + r.casa };
}
function planCopyTo(i, k) {   // hi afegeix el que hi falta, sense esborrar res
  const to = planDay(k); planDay(i).forEach(n => { if (!to.includes(n)) to.push(n); });
  if (planOff[k]) planOff[k] = planOff[k].filter(x => !to.includes(x));
  save(); render(); toast(`Copiat a ${DAY_NAMES[k].toLowerCase()}`);
}
const exGroup = n => (Object.entries(PLAN_CATALOG).find(([, l]) => l.includes(n)) || ['Altre'])[0];
function viewPlanPicker(i) {
  const sel = planDay(i), all = Object.values(PLAN_CATALOG).flat(), custom = sel.filter(x => !all.includes(x) && !isHomeEx(x)), home = planGroup === 'A casa';
  const tabs = [...Object.keys(PLAN_CATALOG).filter(t => t !== 'A casa'), 'Altre'], g = home || tabs.includes(planGroup) ? planGroup : tabs[0];
  const cnt = t => t === 'Altre' ? custom.length : sel.filter(x => PLAN_CATALOG[t].includes(x)).length;
  const tile = (x, on, click) => `<button class="ptile${on ? ' on' : ''}" aria-pressed="${on}" ${click}>${EXIMG[x] ? `<img src="exercicis/${EXIMG[x]}" alt="" loading="lazy">` : '<i></i>'}<span>${injRisk(x) ? warnI() : ''}${esc(x)}</span>${on ? ic('check') : ''}</button>`;
  return `<div class="ppick">
    ${home ? '' : `<div class="gtabs" onscroll="planTabX=this.scrollLeft">${tabs.map(t => `<button class="gtab ${t === g ? 'on' : ''}" aria-pressed="${t === g}" onclick="setPlanGroup('${t}')">${t}${cnt(t) ? `<i>${cnt(t)}</i>` : ''}</button>`).join('')}</div>`}
    ${g === 'Altre' ? `<div class="ptiles">${custom.map(x => tile(x, true, `data-n="${esc(x)}" onclick="addPlanItem(${i},this.dataset.n)"`)).join('')}</div>
      <div class="pcustom"><input id="plancustom" aria-label="Exercici nou" placeholder="Escriu un exercici…" maxlength="60" onkeydown="if(event.key==='Enter')addCustom(${i})"><button onclick="addCustom(${i})">Afegir</button></div>`
      : `<div class="ptiles">${PLAN_CATALOG[g].map((x, k) => tile(x, sel.includes(x), `onclick="addCatalog(${i},'${g}',${k})"`)).join('')}</div>`}
    <button class="primary" style="width:100%;margin-top:14px" onclick="closePlanAdd()">Fet</button></div>`;
}
function viewPlan() {
  const todayIdx = (new Date().getDay() + 6) % 7; if (planSel < 0) planSel = todayIdx;
  const i = planSel, W = DAY_NAMES.map((_, k) => planLoad(k)), mx = Math.max(1, ...W.map(w => w.tot)), any = W.some(w => w.tot), dates = trainedDates(), mon = mondayOf(new Date());
  const cols = DAY_NAMES.map((n, k) => {
    const d = new Date(mon); d.setDate(d.getDate() + k); const done = dates.has(ymd(d)), c = planDay(k).length;
    return `<button class="pcol${k === i ? ' on' : ''}${k === todayIdx ? ' now' : ''}" aria-pressed="${k === i}" aria-label="${n}: ${c ? `${c} ${c === 1 ? 'exercici' : 'exercicis'}` : 'descans'}${done ? ', entrenat' : ''}" onclick="planPick(${k})">
      <span class="pbar">${Object.keys(TYPES).filter(t => W[k].r[t]).map(t => `<i style="height:${(W[k].r[t] / mx * 100).toFixed(1)}%;background:${ACT_COL[t]}"></i>`).join('')}</span>
      <b>${DAY_2[k]}</b><small>${done ? ic('check') : d.getDate()}</small></button>`;
  }).join('');
  const list = planDay(i), all = [...list, ...(planOff[i] || [])].map((x, k) => ({ x, k })), pati = all.filter(o => !isHomeEx(o.x)), casa = all.filter(o => isHomeEx(o.x));
  const row = ({ x, k }) => { const on = k < list.length; return `<li class="${on ? '' : 'off'}">${EXIMG[x] ? `<img src="exercicis/${EXIMG[x]}" alt="">` : '<i class="noimg"></i>'}<span><b>${injRisk(x) ? warnI() : ''}${esc(x)}</b><small>${isHomeEx(x) ? (homeMax(x) > 1 ? `${homeMax(x)} cops · ` : '') + `${homeMin(x)} min` : exGroup(x)}</small></span><button aria-label="${on ? 'Treure' : 'Tornar a posar'} ${esc(x)}" onclick="togglePlanChip(${i},${k})">${on ? ic('x') : '+'}</button></li>`; };
  const sect = (t, icon, l) => l.length ? `<p class="psect">${ic(icon)}${t}</p><ul class="plist">${l.map(row).join('')}</ul>` : '';
  const m = {}; W.forEach(w => Object.entries(w.m).forEach(([k, v]) => { m[k] = (m[k] || 0) + v; }));
  const day = `<div class="card pday"><div class="cardhead"><h3><span class="wd" aria-hidden="true">${['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'][i]}</span>${DAY_NAMES[i]}</h3>${i === todayIdx ? '<span class="tag warn">Avui</span>' : ''}</div>
    ${planAdd === i ? viewPlanPicker(i) : `${all.length ? sect('El pati', 'pati', pati) + sect('A casa', 'home', casa) : '<p class="prest">Descans</p>'}
    <div class="padd"><button onclick="openPlanAdd(${i})">${ic('pati')}+ El pati</button><button onclick="openPlanAdd(${i},'A casa')">${ic('home')}+ A casa</button></div>
    ${!list.length ? '' : planCopy ? `<p class="psect">Copiar a</p><div class="pcopy">${DAY_NAMES.map((n, k) => k === i ? '' : `<button aria-label="Copiar a ${n}" onclick="planCopyTo(${i},${k})">${DAY_2[k]}</button>`).join('')}</div>` : `<button class="plink" onclick="planCopy=true;render()">Copiar aquest dia a un altre</button>`}`}</div>`;
  return `${viewRehab()}
  <div class="card pweek"><div class="cardhead"><h2>La teva setmana</h2>${deloadOn() ? '<span class="tag ok">Descàrrega</span>' : ''}</div><div class="pcols">${cols}</div>${any ? chLeg(Object.keys(TYPES).filter(t => W.some(w => w.r[t])).map(t => [ACT_COL[t], TYPES[t]])) : ''}</div>
  ${day}
  ${any ? `<div class="card"><h2>Músculs de la setmana</h2>${muscBars(m)}</div>` : ''}
  ${!any ? '' : planClearAsk
    ? `<div class="card"><p>Esborrar tot el pla?</p><div class="row"><button onclick="askClearPlan(false)">Cancel·lar</button><button class="primary" style="background:var(--bad)" onclick="clearPlan()">Esborrar tot</button></div></div>`
    : `<p><button class="danger" onclick="askClearPlan(true)">Esborrar tot el pla</button></p>`}`;
}

// ---------- Perfil ----------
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
  if (testOpen) return viewTest();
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
  const row = (k, v) => v.includes('—') ? '' : `<div class="pf-row"><span>${k}</span><b>${v}</b></div>`;   // les dades buides no ocupen lloc
  const goal = { bloc: 'Bloc', via: 'Via', mix: 'Mixt' }[p.goal] || '';
  const dots = `<span class="pf-days" aria-label="${p.days} dies">${[...Array(7)].map((_, i) => `<i class="${i < p.days ? 'on' : ''}"></i>`).join('')}</span>`;
  const sd = p.start ? p.start.split('-').reverse().join('/') : '—';
  return `
  <div class="card pf">
    <div class="cardhead"><h2>El meu perfil</h2><button class="cog" aria-label="Ajustos del perfil" title="Ajustos" onclick="profEditOpen()">${COG}</button></div>
    ${p.name ? '' :`<p class="muted pf-hint">Toca la roda d'ajustos ${COG.replace('<svg', '<svg class="inl"')} per posar-hi el teu nom.</p>`}
    ${row('Nom', p.name ? esc(p.name) : '<em>—</em>')}
    <div class="pf-row"><span>Esfera</span><b>${gName() ? `${orbHtml(gs().eq, 28, 'live')}${esc(gName())}` : ''}<button class="small" aria-label="Triar esfera" onclick="gachaColl()">${ic('right')}</button></b></div>
    <div class="pf-row"><span>Alarma</span><b>${almLabel() ? esc(almLabel()) : ''}<button class="small" aria-label="Alarma del matí" onclick="openAlarm()">${ic('right')}</button></b></div>
    ${row('Nivell', `<i class="pf-dot" style="--c:${COLORS[col] || '#888'}"></i>${esc(p.maxGrade)}`)}
    ${row('Objectiu', `${ic(p.goal)}${goal}`)}
    ${row('Dies per setmana', `${dots}${p.days}`)}
    ${row('Escalo des de', p.since ? `${esc(p.since)}${n > 0 ? ` <small>(${n} ${n === 1 ? 'any' : 'anys'})</small>` : ''}` : '<em>—</em>')}
    ${row('El meu roco', p.gym ? esc(p.gym) : '<em>—</em>')}
    ${row('Inici del cicle', sd)}
  </div>
  ${viewHurt()}
  ${viewTestCard()}
  ${viewGarmin()}
  ${viewFoodSet()}
  ${PROFILE_EXTRA ? viewInjuries() + viewFingers() + viewWeight() + viewRecovery() + viewRemind() : ''}
  ${viewInstall()}
  <div class="card">
    <h2>Dades</h2>
    <p class="muted">Es desa només al mòbil · ${S.lastExport ? `última còpia ${ago(S.lastExport) === 0 ? 'avui' : ago(S.lastExport) === 1 ? 'ahir' : `fa ${ago(S.lastExport)} dies`}` : 'encara sense còpia'}</p>
    ${S.sessions.length && (!S.lastExport || ago(S.lastExport) > 30) ? `<p><span class="tag warn">Et convé exportar una còpia</span></p>` : ''}
    <div class="row"><button onclick="exportData()">Exportar</button>
      <button onclick="$('imp').click()">Importar</button></div>
    ${readData(KEY_PRE) ? `<button class="small" style="width:100%;margin-top:10px" onclick="undoImport()">Desfer la importació</button>` : ''}
    <input id="imp" type="file" accept=".json" style="display:none" onchange="importData(this.files[0])">
  </div>`;
}
// ---------- Test mensual: penjada, dominades i flexions màximes. Es fa cada mes, en una finestra de 3 dies ----------
const TESTS = [{ k: 'hang', n: 'Penjada màxima', s: 'Regleta 20 mm', u: 's', img: 'penjades-regleta-20.png', c: '#ef5a3c' },
  { k: 'pull', n: 'Dominades màximes', s: 'Seguides', u: 'reps', img: 'dominades.png', c: '#f2c14e' }, { k: 'push', n: 'Flexions màximes', s: 'Seguides', u: 'reps', img: 'flexions.png', c: '#5aa9ff' }];
const tests = () => (S.tests = Array.isArray(S.tests) ? S.tests : []);
let testOpen = null, tsw = null;   // valors del test en curs i cronòmetre { t0 }
// Finestra d'aquest mes (o la del mes que ve, si ja ha passat)
function testWin() {
  const n = new Date(), D = S.testDay || 1, mk = m => ({ from: ymd(new Date(n.getFullYear(), m, D)), to: ymd(new Date(n.getFullYear(), m, D + 2)) });
  let w = mk(n.getMonth()); if (today() > w.to || testDone(w)) w = mk(n.getMonth() + 1);
  return w;
}
const testDone = w => tests().some(t => ago(t.date) - ago(w.from) <= 7 && t.date <= w.to);   // fet durant la finestra o la setmana d'abans
const testDue = () => { const w = testWin(); return today() >= w.from && today() <= w.to; };
// Si la finestra ha passat sense fer-lo, queda pendent (a l'inici i al perfil) fins que el facis
const testLate = () => {
  if (testDue()) return false; const [y, m, d] = testWin().from.split('-').map(Number), p = ymd(new Date(y, m - 2, d));
  return p < today() && !tests().some(t => ago(t.date) - ago(p) <= 7);
};
const testLeft = () => { if (!testDue()) return 'Pendent'; const n = -ago(testWin().to) + 1; return n === 1 ? 'Últim dia' : `Queden ${n} dies`; };
function openTest() { testOpen = testOpen || {}; go('profile'); scrollTo(0, 0); }
function closeTest() { tswOff(); testOpen = null; render(); scrollTo(0, 0); }
function testSet(k, v) { testOpen[k] = Math.max(0, Math.min(999, Math.round(+v || 0))); render(); }
const testPrev = k => { const l = tests().filter(t => t[k]).sort(byDate); return l.length ? l[l.length - 1][k] : 0; };
function testSave() {
  tswOff(); const v = TESTS.filter(t => testOpen[t.k] > 0); if (!v.length) return toast('Apunta almenys una prova');
  const up = v.filter(t => testPrev(t.k) && testOpen[t.k] > Math.max(...tests().map(x => x[t.k] || 0))).length, r = tests().find(t => t.date === today()) || {};
  if (!r.date) { r.date = today(); tests().push(r); }
  v.forEach(t => { r[t.k] = testOpen[t.k]; }); testOpen = null; save(); testSync(); render(); scrollTo(0, 0);
  toast(up ? `Test desat · ${up} ${up === 1 ? 'rècord' : 'rècords'}!` : 'Test desat');
}
// Cronòmetre de la penjada: 5 s per col·locar-te i compta fins que el pares
function tswOff() { if (tsw) clearInterval(tsw.id); tsw = null; wakeSync(); }
function tswTap() {
  audioOn();
  if (tsw) { const s = Math.floor((Date.now() - tsw.t0) / 1000); tswOff(); if (s > 0) { beep(1320, 120); testOpen.hang = s; } return render(); }
  tsw = { t0: Date.now() + 5000, last: 6 }; tsw.id = setInterval(tswTick, 100); wakeSync(); render();
}
function tswTick() {
  const el = $('tsw'); if (!tsw || !el) return tswOff();
  const ms = Date.now() - tsw.t0, left = Math.ceil(-ms / 1000);
  if (ms < 0) { if (left !== tsw.last) { tsw.last = left; if (left <= 3) sndCount(); } el.textContent = left; }
  else { if (tsw.last) { tsw.last = 0; sndEnd(); } el.textContent = Math.floor(ms / 1000); }
  el.classList.toggle('pre', ms < 0);
}
function viewTest() {
  const o = testOpen, row = t => { const v = o[t.k] || 0, p = testPrev(t.k);
    return `<div class="card tst"><div class="tsth"><img src="exercicis/${t.img}" alt=""><span><b>${t.n}</b><small>${t.s}${p ? ` · últim ${p} ${t.u}` : ''}</small></span></div>
      ${t.k === 'hang' && tsw ? '<div class="tsw pre" id="tsw">5</div>' : `<div class="tstv"><button aria-label="Menys" onclick="testSet('${t.k}',${v - 1})">−</button><label><input type="number" inputmode="numeric" min="0" aria-label="${t.n}" value="${v || ''}" placeholder="0" onchange="testSet('${t.k}',this.value)"><small>${t.u}</small></label><button aria-label="Més" onclick="testSet('${t.k}',${v + 1})">+</button></div>`}
      ${t.k === 'hang' ? `<button class="${tsw ? 'primary' : ''}" style="width:100%" onclick="tswTap()">${tsw ? 'Parar' : ic('play') + 'Cronòmetre'}</button>` : ''}</div>`; };
  return `<div class="tsttop"><button class="small" onclick="closeTest()">${ic('left')}Tornar</button><span>Escalfa abans</span></div>${TESTS.map(row).join('')}
    <button class="primary" style="width:100%" ${tsw ? 'disabled' : ''} onclick="testSave()">Desar el test</button>`;
}
const testRows = () => { const l = tests().slice().sort(byDate).slice(-12);
  return TESTS.map(t => { const p = l.filter(x => x[t.k]), v = p.map(x => x[t.k]); if (!v.length) return ''; const n = v.length, d = n > 1 ? v[n - 1] - v[n - 2] : 0;
    return `<div class="chrow" style="--mc:${t.c}"><b>${t.n.replace(/ màxim.*/, '')}</b><span class="chmini tall">${v.map((x, i) => `<i data-t="${t.n}, ${chDay(p[i].date)}: ${x} ${t.u}"><u style="height:${Math.max(6, x / Math.max(...v) * 100).toFixed(0)}%"></u></i>`).join('')}</span><em>${v[n - 1]} ${t.u}${d ? `<small class="tr ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</small>` : ''}</em></div>`; }).join(''); };
const chTests = () => tests().length ? chCard('Test mensual', testRows(), `Últim: ${chDay(tests().slice().sort(byDate).pop().date)}`) : '';
function viewTestCard() {
  const w = testWin(), due = testDue() || testLate(), ok = notifSupported() && Notification.permission === 'granted' && S.testNotif;
  return `<div class="card chc tcard${due ? ' due' : ''}"><div class="cardhead"><h2>Test mensual</h2>${due ? `<span class="tag warn">${testLeft()}</span>` : ''}</div>
    ${tests().length ? `<p class="chr">${due ? 'Ja toca' : `Pròxim: del ${chDay(w.from)} al ${chDay(w.to)}`}</p>${testRows()}` : `<ul class="plist">${TESTS.map(t => `<li><img src="exercicis/${t.img}" alt=""><span><b>${t.n}</b><small>${t.s}</small></span></li>`).join('')}</ul>${due ? '' : `<p class="muted">Pròxim: del ${chDay(w.from)} al ${chDay(w.to)}</p>`}`}
    <button class="${due ? 'primary' : ''}" style="width:100%;margin-top:12px" onclick="openTest()">Fer el test</button>
    <div class="tset"><label for="tday">Comença el dia</label><select id="tday" onchange="S.testDay=+this.value;save();testSync();render()">${[...Array(26)].map((_, i) => `<option ${i + 1 === S.testDay ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div>
    <div class="padd"><button aria-pressed="${ok}" onclick="testNotifTog()">${ok ? ic('check') + 'Avís activat' : 'Avisa\'m'}</button><button onclick="testIcs()">Al calendari</button></div></div>`;
}
const testHome = () => !hurtOn().length && !hurtWarn().includes('hwarn l2') && (testDue() || testLate()) ? `<div class="card thome"><b>Test mensual</b><p>${testLeft()}</p><div class="thi" aria-hidden="true">${TESTS.map(t => `<img src="exercicis/${t.img}" alt="">`).join('')}</div><button onclick="openTest()">Fer el test ${ic('next')}</button></div>` : '';
// Avisos: amb l'app oberta, un per dia; amb l'app tancada, el navegador desperta sw.js de tant en tant (només Android amb l'app instal·lada)
async function testNotifTog() {
  if (S.testNotif && notifSupported() && Notification.permission === 'granted') { S.testNotif = false; save(); testSync(); return render(); }
  if (!notifSupported()) return toast('Aquest navegador no té avisos: fes servir el calendari');
  if (await Notification.requestPermission() !== 'granted') return toast('Els avisos estan bloquejats al navegador');
  S.testNotif = true; save(); render(); testSync();
  try { await (await navigator.serviceWorker.ready).periodicSync.register('test', { minInterval: 12 * 36e5 }); toast('Avís activat'); } catch { toast('Activat amb l\'app oberta: afegeix-lo també al calendari'); }
}
async function testSync() {   // deixa la finestra on sw.js la pugui llegir
  try { const w = testWin(); await (await caches.open('climb-img-1')).put('./_avis.json', new Response(JSON.stringify({ on: !!S.testNotif && !hurtOn().length, from: w.from, to: w.to, last: S.testNote || '' }))); } catch {}
}
function testRemind() {
  if (!S.testNotif || hurtOn().length || !testDue() || S.testNote === today() || new Date().getHours() < 9) return;
  if (notifyNow('Test mensual', testLeft())) { S.testNote = today(); save(); testSync(); }
}
function testIcs() {
  const d = testWin().from.replace(/-/g, ''), e = ymd(new Date(new Date(testWin().to + 'T00:00:00').getTime() + 36 * 36e5)).replace(/-/g, ''), al = t => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Test mensual', `TRIGGER:${t}`, 'END:VALARM'];
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Climb//CA', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:climb-test-mensual@climb.local', `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${e}`, 'RRULE:FREQ=MONTHLY', 'SUMMARY:Climb · test mensual', 'DESCRIPTION:https://xenonmorph0-glitch.github.io/climb/', ...al('PT10H'), ...al('P1DT10H'), ...al('P2DT10H'), 'END:VEVENT', 'END:VCALENDAR'];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' })); a.download = 'climb-test.ics'; a.click();
}

// ---------- Setmana de descàrrega: compta les setmanes fortes seguides, però mana com et notes ----------
// Fatiga sentida (1-10) dels últims 10 dies: fatiga i sensació de cada sessió i, amb la meitat de pes, el son. null = sense dades
function feltFatigue() {
  let s = 0, w = 0; const add = (v, p) => { s += v * p; w += p; }, inD = d => { const g = ago(d); return g >= 0 && g < 10; };
  S.sessions.filter(x => inD(x.date)).forEach(x => { if (x.fatigue) add(x.fatigue, 1); if (x.feel) add((6 - x.feel) * 2, .5); if (Object.values(x.pain || {}).some(v => v >= 6)) add(9, .5); });
  recs().filter(r => inD(r.date) && r.sleep).forEach(r => add((6 - r.sleep) * 2, .5));
  return w ? s / w : null;
}
function hardWeeks() {
  const L = [...Array(12)].map((_, i) => actSum(acts(i * 7, i * 7 + 7)).load), nz = L.filter(Boolean), base = nz.length ? nz.reduce((a, b) => a + b, 0) / nz.length : 0, end = S.deload ? ago(S.deload.start) - 7 : 1e9;
  const run = k => { let n = 0; while (k < 12 && L[k] && L[k] >= base * .6 && k * 7 + 7 <= end) { n++; k++; } return n; };
  return run(0) || (feltFatigue() >= 7.5 ? run(1) : 0);   // si encara et notes molt cansat, una última setmana suau no esborra les d'abans
}
const deloadOn = () => S.deload && ago(S.deload.start) >= 0 && ago(S.deload.start) < 7;
function deloadAsk() {
  if (deloadOn() || (S.deloadNo && ago(S.deloadNo) < 5)) return null;
  const w = hardWeeks(), f = feltFatigue();
  return (f === null ? w >= 6 : f >= 7.5 ? w >= 2 : f >= 6 ? w >= 3 : f >= 4.5 ? w >= 5 : w >= 8) ? { w, f } : null;
}
function deloadStart() { S.deload = { start: today(), cap: Math.max(50, Math.round(actSum(acts(1, 29)).load / 4 / 2)) }; save(); render(); toast('Setmana de descàrrega'); }
function deloadStop() { const d = new Date(); d.setDate(d.getDate() - 7); S.deload.start = ymd(d); save(); render(); }
function viewDeload() {
  if (deloadOn()) {
    const day = ago(S.deload.start), v = Math.round(actSum(acts(0, day + 1)).load), cap = S.deload.cap;
    return `<div class="card dload on"><div class="cardhead"><h2>Setmana de descàrrega</h2><span class="tag ok">Dia ${day + 1} de 7</span></div>
      <div class="phases">${[...Array(7)].map((_, k) => `<i class="${k <= day ? 'on' : ''}"></i>`).join('')}</div>
      <p class="dlt">${v >= cap ? 'Ja n\'hi ha prou: descansa' : 'La meitat de sèries, sense arribar al límit'}</p>
      <div class="dlb${v >= cap ? ' full' : ''}"><u style="width:${Math.min(100, v / cap * 100).toFixed(0)}%"></u></div><p class="muted">Esforç: ${v} de ${cap}</p>
      <button class="plink" onclick="deloadStop()">Acabar-la abans</button></div>`;
  }
  const a = deloadAsk(); if (!a) return '';
  return `<div class="card dload"><h2>Et toca descarregar</h2><p class="dlt">${a.w} setmanes fortes seguides${a.f === null ? '' : `<br>Fatiga: ${a.f.toFixed(1).replace('.', ',')} de 10`}</p>
    <div class="padd"><button onclick="S.deloadNo=today();save();render()">Ara no</button><button class="primary" onclick="deloadStart()">Començar</button></div></div>`;
}

// ---------- Resum setmanal: surt sol el primer cop que entres cada setmana (la de dilluns a diumenge passada) ----------
function weekData(k) {
  const m = mondayOf(new Date()); m.setDate(m.getDate() - 7 * k); const s = new Date(m); s.setDate(s.getDate() + 6);
  return { m, s, l: acts(ago(ymd(s)), ago(ymd(m)) + 1) };
}
function weekSummary() {
  const { m, s, l } = weekData(1), p = weekData(2).l, c = actSum(l), q = actSum(p), days = [...Array(7)].map((_, i) => { const d = new Date(m); d.setDate(d.getDate() + i); return ymd(d); });
  const D = days.map(d => { const r = {}; l.filter(a => a.date === d).forEach(a => { r[a.type] = (r[a.type] || 0) + a.load; }); return r; }), tot = r => Object.values(r).reduce((a, b) => a + b, 0), mx = Math.max(1, ...D.map(tot)), nd = D.filter(tot).length;
  const inW = x => x.date >= days[0] && x.date <= days[6], ss = S.sessions.filter(inW), av = (a, k) => { const v = a.map(x => x[k]).filter(Boolean); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0; };
  const best = [...Array(Math.max(0, Math.floor((Math.max(0, ...[...trainedDates()].map(ago))) / 7) + 1))].map((_, i) => i + 2).slice(0, 104).reduce((a, k) => Math.max(a, actSum(weekData(k).l).load), 0);
  const good = [best && c.load > best ? 'La teva setmana més forta' : '', streakStats().streak > 1 ? `${streakStats().streak} setmanes seguides` : '', tests().some(inW) ? 'Test mensual fet' : ''].filter(Boolean);
  const feel = av(ss, 'feel'), fat = av(ss, 'fatigue'), sl = av(recs().filter(inW), 'sleep'), st = (v, n) => v ? `<div class="stat"><b>${v}</b><span>${n}</span></div>` : '';
  gSheet(`<div class="wsum"><p class="wsd">${chDay(m)} – ${chDay(s)}</p><h2>La teva setmana</h2>
    <div class="wsh"><b>${Math.round(c.load)}</b><span>esforç</span>${trend(c.load, q.load)}</div>
    ${good.map(g => `<p class="wsg">${ic('star')}${g}</p>`).join('')}
    <div class="pcols">${D.map((r, i) => `<div class="pcol"><span class="pbar">${Object.keys(TYPES).filter(t => r[t]).map(t => `<i style="height:${(r[t] / mx * 100).toFixed(1)}%;background:${ACT_COL[t]}"></i>`).join('')}</span><b>${DAY_2[i]}</b></div>`).join('')}</div>
    ${chLeg(chTypes(l).map(t => [ACT_COL[t], TYPES[t]]))}
    <div class="stats">${st(`${nd}<small>/7</small>`, 'dies')}${st(fmtMin(Math.round(c.min)), 'temps')}${st(c.rpe.toFixed(1), 'intensitat')}${st(feel && `${feel.toFixed(1)}<small>/5</small>`, 'sensació')}${st(fat && `${fat.toFixed(1)}<small>/10</small>`, 'fatiga')}${st(sl && `${sl.toFixed(1)}<small>/5</small>`, 'son')}</div>
    ${bodyMap(l)}
    <button class="primary" onclick="gClose()">Som-hi</button></div>`, 'wsheet');
}
function sumCheck() {
  const wk = ymd(mondayOf(new Date()));
  if (S.active || almS || itvRun || mp || wz || document.body.classList.contains('gopen')) return;
  if (S.sumSeen === wk) return yearCheck();   // de resums, un per visita: primer la setmana i després l'any
  S.sumSeen = wk; save(); if (weekData(1).l.length) weekSummary(); else yearCheck();
}

// ---------- Mapa del cos: davant i darrere, múscul per múscul, més encès com més l'has treballat ----------
// Músculs concrets. Cada grup (dits, esquena...) es reparteix entre els seus segons l'exercici: FM_DEF si no es diu res, FM_EX si l'exercici en carrega uns de concrets
const FM = { flex: 'Flexors dels dits', ext: 'Extensors dels dits', brr: 'Braquioradial', ma: 'Mans', bic: 'Bíceps', braq: 'Braquial', tri: 'Tríceps', da: 'Deltoide anterior', dm: 'Deltoide lateral', dp: 'Deltoide posterior', inf: 'Manegot rotador', ser: 'Serrat',
  ts: 'Trapezi superior', tm: 'Trapezi mitjà i romboides', dor: 'Dorsal ample', rod: 'Rodó major', pec: 'Pectoral', abd: 'Recte abdominal', obl: 'Oblics', lum: 'Lumbars',
  gm: 'Gluti major', gmi: 'Gluti mitjà', qua: 'Quàdriceps', add: 'Adductors', isq: 'Isquiotibials', bes: 'Bessons', sol: 'Soli', tib: 'Tibial anterior', per: 'Peronis', sar: 'Sartori', tfl: 'Tensor de la fàscia lata' };
const FM_DEF = { dits: { flex: 1, ma: .5, brr: .4, ext: .35 }, esquena: { dor: 1, rod: .6, tm: .6, ts: .25 }, bracos: { bic: 1, braq: .9, tri: .3 }, core: { abd: 1, obl: .8, lum: .5 },
  cames: { qua: 1, gm: .7, isq: .6, bes: .6, sol: .4, add: .4, gmi: .4, tib: .2, per: .2, sar: .2, tfl: .2 }, espatlles: { inf: 1, dp: .8, dm: .6, da: .5, ser: .5 }, antag: { pec: 1, tri: .6, da: .4 } };
const FM_EX = (() => {
  const row = { esquena: { dor: 1, tm: 1, rod: .6, ts: .3 } }, biceps = { bracos: { bic: 1, braq: .5, brr: .2 } }, tri = { bracos: { tri: 1 } }, ext = { dits: { ext: 1, brr: .4 }, antag: { ext: 1, brr: .5 }, espatlles: { ext: 1 } },
    sq = { cames: { qua: 1, gm: .8, add: .5, isq: .4, gmi: .3, sol: .2 } }, one = { cames: { qua: 1, gm: .8, gmi: .7, add: .4, isq: .4, sol: .3, per: .3, sar: .3, tfl: .3 } }, calf = { cames: { bes: 1, sol: .7 } }, walk = { cames: { qua: .7, isq: .7, bes: 1, sol: .8, gm: .6, gmi: .5, tib: .5, per: .4, sar: .3, tfl: .4 } },
    push = { antag: { pec: 1, tri: .7, da: .5 }, bracos: { tri: .7, pec: 1 }, espatlles: { da: 1, ser: .6 }, core: { abd: 1, obl: .4 } }, dip = { bracos: { tri: 1, pec: .4 }, antag: { pec: 1, tri: 1 }, espatlles: { da: 1 } }, press = { antag: { da: 1, dm: .8, tri: .7, ts: .3 }, espatlles: { dm: 1, da: 1 } },
    legr = { core: { abd: 1, obl: .4 } }, side = { core: { obl: 1, lum: .4, abd: .4 }, espatlles: { dm: 1, inf: .5 } }, plank = { core: { abd: 1, obl: .6, lum: .5 }, espatlles: { da: 1, ser: 1 } };
  return { 'Remada amb manuelles': row, 'Remada invertida': row, 'Curl de bíceps amb manuelles': biceps, 'Curl amb goma': biceps, 'Curl martell': { bracos: { braq: 1, brr: .9, bic: .6 } }, 'Fons de tríceps al banc': dip, 'Fons a la cadira': dip, 'Fons (dips)': dip, 'Extensions de tríceps amb goma': tri,
    'Curl de canell invers': ext, 'Extensions de canell amb manuelles': ext, 'Obrir els dits contra una goma': ext, 'Pronació i supinació amb martell': { antag: { brr: 1, ext: .5, flex: .5 }, espatlles: { brr: 1 } }, 'Curl de canell': { dits: { flex: 1 } }, 'Pinça amb disc': { dits: { ma: 1, flex: .8 } }, 'Massilla per als dits': { dits: { ma: 1, flex: .8 } },
    'Abdominals': legr, 'Hollow body': legr, 'Elevacions de cames penjat': legr, 'Elevacions de cames estirat': legr, 'Toes to bar': legr, 'L-sit': { ...legr, bracos: { tri: 1 }, espatlles: { ser: 1, da: .6 } }, 'Planxa': plank, 'Planxa lateral': side,
    'Esquats': sq, 'Esquats a casa': sq, 'Deep squats': sq, 'Pistol squats': one, 'Zancades': one, 'Davant i darrere': one, 'Passos alts a l\'esglaó': one, 'Pont de glutis': { cames: { gm: 1, isq: .5, gmi: .3 } }, 'Elevacions de bessons': calf, 'Bessons pujant': calf, 'Correr': walk, 'Passejar 30 min': walk, 'Mobilitat de malucs': { cames: { add: 1, gmi: .8, gm: .5 } },
    'Rotació externa amb goma': { espatlles: { inf: 1, dp: .4 } }, 'Rotació interna amb goma': { espatlles: { inf: 1, da: .4 } }, 'Face pull amb goma': { espatlles: { dp: 1, tm: .8, inf: .8 } }, 'Y-T-W amb manuelles': { espatlles: { tm: 1, dp: .9, inf: .6 } }, 'Flexions escapulars': { espatlles: { ser: 1, tm: .3 } }, 'Push-up plus': { espatlles: { ser: 1, da: .4 } },
    'Flexions': push, 'Flexions o fons': push, 'Flexions a casa': push, 'Press banca': push, 'Press d\'espatlles amb manuelles': press, 'Flexions en pica': press,
    'Avantbraços': { dits: { flex: 1, ext: .6 } }, 'Gat': { core: { lum: 1, abd: .4 } }, 'Quàdriceps': { cames: { qua: 1 } }, 'Papallona': { cames: { add: 1 } }, 'Obrir cames': { cames: { add: 1, isq: .6 } }, 'Isquios': { cames: { isq: 1 } } };
})();
// Reparteix la càrrega de cada grup (m) entre els seus músculs, segons l'exercici
function fine(m, name, r = {}) {
  Object.entries(m).forEach(([g, v]) => { const d = (FM_EX[name] || {})[g] || FM_DEF[g]; if (!d) return; const t = Object.values(d).reduce((a, b) => a + b, 0); Object.entries(d).forEach(([k, w]) => { r[k] = (r[k] || 0) + v * w / t; }); });
  return r;
}
const mpFine = {};   // repartiment de cada pack sencer (suma 1), calculat dels seus exercicis
function fineMp(g = 'pack') {
  if (mpFine[g]) return mpFine[g];
  const r = {}; MP_G[g].ex.forEach(e => fine(spread([MP_MUSC[e.n] || {}], (e.seg ? .25 : 1) * e.s * (e.sd ? 2 : 1)), e.n, r));
  const t = Object.values(r).reduce((a, b) => a + b, 0) || 1; Object.keys(r).forEach(k => { r[k] /= t; }); return mpFine[g] = r;
}
// ---------- Mapa del cos ----------
// art/cos.png: la làmina d'anatomia, de davant i d'esquena. A cada píxel, R / 4 = múscul (índex de COS), G = línies del dibuix (colors plans, sense ombres), B = transparència
const COS = ',flex,ext,brr,ma,bic,braq,tri,da,dm,dp,inf,ser,ts,tm,dor,rod,pec,abd,obl,lum,gm,gmi,qua,add,isq,bes,sol,tib,per,sar,tfl'.split(',');   // '' = os, pell o tendó
// Color segons la intensitat, de menys a més respecte del múscul més treballat, amb els tons del mig barrejats
const COS_C = [[140, 190, 238], [150, 218, 165], [250, 228, 130], [250, 176, 120], [246, 112, 108]], COS_AT = [4, 22, 46, 70, 100];
const cosCol = v => { let i = 0; while (i < 3 && v > COS_AT[i + 1]) i++; const t = Math.max(0, Math.min(1, (v - COS_AT[i]) / (COS_AT[i + 1] - COS_AT[i]))); return COS_C[i].map((x, n) => x + (COS_C[i + 1][n] - x) * t); };
let cosI = null, cosQ = 0;
async function cosLoad() {
  cosI = 1;
  try { const i = new Image(); i.src = 'art/cos.png'; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); cosI = x.getImageData(0, 0, i.width, i.height); cosSoon(); }
  catch { cosI = null; }   // sense connexió el primer cop: es torna a provar en repintar
}
// Gris = sense treballar; blau, verd, groc, taronja i vermell = cada cop més treballat. Si n'hi ha un de triat, la resta s'apaga
function cosDraw(el) {
  const sel = el.closest('.bmap').dataset.s || '', key = el.dataset.f + '|' + sel; if (el._k === key) return; el._k = key;
  const f = Object.fromEntries(el.dataset.f.split(',').map(x => x.split(':'))), { width: W, height: H, data: S } = cosI, O = new ImageData(W, H), D = O.data;
  const T = COS.map(k => (!k ? [238, 234, 206] : f[k] ? cosCol(+f[k]) : [168, 163, 156]).map(x => x * (sel && sel !== k ? .35 : 1) / 255));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, al = S[i + 2]; if (!al) continue;
    const g = S[i + 1], a = T[S[i] >> 2], b = T[S[i + 4] >> 2] || a, c = T[S[i + W * 4] >> 2] || a, e = T[S[i + W * 4 + 4] >> 2] || a;   // mitjana amb els veïns: la vora entre dos músculs queda suau
    for (let n = 0; n < 3; n++) D[i + n] = g * (a[n] + b[n] + c[n] + e[n]) / 4; D[i + 3] = al;
  }
  el.getContext('2d').putImageData(O, 0, 0);
}
// Pinta tots els cossos que hi hagi a la pantalla (el primer cop, quan s'ha carregat la imatge)
function cosSoon() {
  if (cosQ || !document.querySelector('canvas.cos')) return;
  if (!cosI || cosI === 1) { if (!cosI) cosLoad(); return; }
  cosQ = 1; requestAnimationFrame(() => { cosQ = 0; document.querySelectorAll('canvas.cos').forEach(cosDraw); });
}
// En tocar un múscul es ressalta i surt el seu nom; en tornar-lo a tocar, o fora, es treu
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('canvas.cos'); if (!el || !cosI || cosI === 1) return;
  const r = el.getBoundingClientRect(), b = el.closest('.bmap'), k = COS[cosI.data[(Math.floor((e.clientY - r.top) / r.height * cosI.height) * cosI.width + Math.floor((e.clientX - r.left) / r.width * cosI.width)) * 4] >> 2] || '';
  b.dataset.s = k === b.dataset.s ? '' : k; const s = b.dataset.s;
  b.querySelector('.bmr').textContent = s ? `${FM[s]}: ${JSON.parse(b.dataset.p)[s] || 'sense treballar'}` : ''; cosDraw(el);
});
function bodyMap(list) {
  const f = {}; list.forEach(a => Object.entries(a.x || {}).forEach(([k, v]) => { f[k] = (f[k] || 0) + v; }));
  const mx = Math.max(1, ...Object.values(f)), tot = Object.values(f).reduce((a, b) => a + b, 0) || 1, pc = k => { const v = f[k] / tot * 100; return v < 1 ? '<1 %' : Math.round(v) + ' %'; };
  const L = Object.keys(FM).filter(k => f[k]).sort((a, b) => f[b] - f[a]); if (!L.length) return '';
  return `<div class="bmap" data-p="${esc(JSON.stringify(Object.fromEntries(L.map(k => [k, pc(k)]))))}"><p class="bmr" aria-live="polite"></p><canvas class="cos" width="1267" height="1838" data-f="${L.map(k => `${k}:${Math.round(f[k] / mx * 100)}`)}" role="img" aria-label="${L.map(k => `${FM[k]} ${pc(k)}`).join(', ')}"></canvas><p class="cosl" aria-hidden="true">Menys<i style="background:linear-gradient(90deg,${COS_C.map((c, i) => `rgb(${c}) ${i * 25}%`)})"></i>Més</p></div>`;
}

// ---------- Resum de l'any: surt sol un cop entre el 28 de desembre i el 31 de gener, i sempre es pot obrir des de Gràfiques ----------
const yearActs = y => acts(ago(`${y}-12-31`), ago(`${y}-01-01`) + 1);
const yearNow = () => { const d = new Date(), y = d.getFullYear(); return d.getMonth() === 0 && d.getDate() < 32 && yearActs(y - 1).length ? y - 1 : y; };   // al gener, encara el de l'any passat
function yearSummary(y = yearNow()) {
  const l = yearActs(y); if (!l.length) return toast(`Encara no hi ha entrenos del ${y}`);
  const p = yearActs(y - 1), c = actSum(l), days = [...new Set(l.map(a => a.date))].sort(), ms = muscSum(l);
  const top = k => { const r = {}; l.forEach(a => { const x = k(a); r[x] = (r[x] || 0) + a.load; }); return Object.entries(r).sort((a, b) => b[1] - a[1])[0]; };
  const M = [...Array(12)].map((_, i) => l.filter(a => +a.date.slice(5, 7) === i + 1)), L = M.map(x => actSum(x).load), mx = Math.max(1, ...L), bm = L.indexOf(Math.max(...L));
  const wk = top(a => ymd(mondayOf(new Date(a.date + 'T00:00:00')))), dy = top(a => a.date), lg = l.reduce((a, b) => b.min > a.min ? b : a);
  const ws = [...new Set(days.map(d => ymd(mondayOf(new Date(d + 'T00:00:00')))))].map(ago); let run = 0, best = 0; ws.forEach((w, i) => { run = i && ws[i - 1] - w === 7 ? run + 1 : 1; best = Math.max(best, run); });
  const mt = Object.entries(ms).sort((a, b) => b[1] - a[1])[0], T = tests().filter(t => t.date.slice(0, 4) === String(y)).sort(byDate);
  const row = (k, v, s) => `<div class="pf-row"><span>${k}</span><b>${v}${s ? ` <small>${s}</small>` : ''}</b></div>`;
  const tst = TESTS.map(t => { const v = T.filter(x => x[t.k]).map(x => x[t.k]); return v.length > 1 ? row(t.n.replace(/ màxim.*/, ''), `${v[0]} → ${v[v.length - 1]}`, t.u) : ''; }).join('');
  const act = Object.keys(TYPES).filter(t => l.some(a => a.type === t));
  const gd = guided().filter(x => x.date.slice(0, 4) === String(y)), hs = gd.reduce((a, x) => a + hangSec(x.name), 0), sm = gd.filter(x => isStretch(x.name)).reduce((a, x) => a + x.min, 0);
  gSheet(`<div class="wsum ysum"><h2>El teu ${y}</h2>
    <div class="wsh"><b>${gFmt(Math.round(c.load))}</b><span>esforç</span>${trend(c.load, actSum(p).load)}</div>
    <div class="stats"><div class="stat"><b>${days.length}</b><span>dies</span></div><div class="stat"><b>${Math.round(c.min / 60)}<small> h</small></b><span>temps</span></div><div class="stat"><b>${c.n}</b><span>entrenos</span></div></div>
    <div class="chc"><h3>Mes a mes</h3><p class="chr" aria-live="polite">Millor mes: ${MONTHS[bm].toLowerCase()} (${gFmt(Math.round(L[bm]))})</p>
      <div class="chbars cols ymon" style="--n:12">${M.map((x, i) => { const t = `${MONTHS[i]}: ${L[i] ? `${gFmt(Math.round(L[i]))} · ${chMin(actSum(x).min)}` : '—'}`;
        return `<button class="chb" data-t="${t}" aria-label="${t}"><span>${act.map(k => { const v = actSum(x.filter(a => a.type === k)).load; return v ? `<i style="height:${(v / mx * 100).toFixed(1)}%;background:${ACT_COL[k]}"></i>` : ''; }).join('')}</span><small>${MONTHS[i][0]}</small></button>`; }).join('')}</div>${chLeg(act.map(t => [ACT_COL[t], TYPES[t]]))}</div>
    ${mt ? `<h3>El teu cos</h3>${bodyMap(l)}` : ''}
    <h3>Rècords</h3>
    ${mt ? row('Múscul més treballat', MUSC.find(m => m[0] === mt[0])[1]) : ''}${row('Setmana més forta', gFmt(Math.round(wk[1])), chDay(wk[0]))}${row('Dia més fort', gFmt(Math.round(dy[1])), chDay(dy[0]))}${row('Entreno més llarg', chMin(lg.min), chDay(lg.date))}${row('Setmanes seguides', best)}${hs ? row('Temps penjat', chDur(hs)) : ''}${sm ? row('Estiraments', chMin(sm)) : ''}
    ${tst ? `<h3>Test mensual</h3>${tst}` : ''}
    <button class="primary" onclick="gClose()">Som-hi</button></div>`, 'wsheet');
}
const chYear = () => { const y = yearNow(); return yearActs(y).length ? `<button class="ybtn" onclick="yearSummary()"><span>El teu ${y}</span>${ic('right')}</button>` : ''; };
// Comprova si toca ensenyar-lo sol
function yearCheck() {
  const d = new Date(), m = d.getMonth(), y = m === 11 && d.getDate() >= 28 ? d.getFullYear() : m === 0 ? d.getFullYear() - 1 : 0;
  if (!y || S.yearSeen === y) return;
  S.yearSeen = y; save(); if (yearActs(y).length) yearSummary(y);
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
const gDayDone = (g, day, k) => !!g.days[day] && (g.days[day] === 3 ? true : (g.days[day] === 2 || (S.plan && S.plan[k] && S.plan[k].length) ? (S.sessions.some(s => s.date === day) || homeLog().some(h => h.date === day)) : true));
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
  const need = planDay((new Date().getDay() + 6) % 7).length ? 2 : 3;   // has entrat avui (2: hi havia entreno al pla, 3: descans)
  if (g.days[today()] !== need) { g.days[today()] = need; gSaveQ = 1; }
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
  const ti = gTi(e), h1 = oHue(e), h2 = (h1 + 35 + (e % 5) * 28) % 360;
  f = document.createElement('div'); f.id = 'pfx'; f.dataset.k = e; f.className = 'pfx t' + ti; f.setAttribute('aria-hidden', 'true'); f.style.cssText = `--h1:${h1};--h2:${h2}`;
  f.innerHTML = '<i class="pf-glow"></i><i class="pf-rays"></i>' + (ti >= 7 ? '<i class="pf-neb"></i><i class="pf-stars"></i>' : '') + (ti >= 8 ? '<i class="pf-wave"></i><i class="pf-wave w2"></i>' : '');
  document.body.appendChild(f); document.body.classList.add('pfx-on');
}
// ---- Esferes dibuixades amb WebGL ----
// Cada esfera té una escena pròpia dins del vidre (ORB_L: escena, tonalitat, segona tonalitat, saturació, llum). Un sol context de
// WebGL les pinta totes: a les llistes, una vegada i prou (imatge fixa); a la revelació, a cada fotograma. Sense WebGL queden les de CSS.
const ORB_L = ('clay,26,16,45,38|clay,220,30,6,46|clay,14,28,58,46|cat,158,185,60,58|swirl,72,95,55,38|cat,42,20,92,54|swirl,14,34,68,42|swirl,44,30,40,78|cat,346,10,84,48|cat,262,300,58,66|cat,212,190,86,52|swirl,8,340,82,60|swirl,36,48,90,48|swirl,40,24,46,66|cat,96,60,58,44|swirl,134,90,52,30|cat,206,230,18,70|swirl,122,160,20,58|cat,22,48,86,46|swirl,150,120,58,44|swirl,250,40,8,16|'
  + 'swirl,34,18,96,46|swirl,176,196,72,50|gem,350,20,84,38|gem,46,28,92,56|gem,84,60,74,48|gem,262,290,26,20|gem,200,320,22,76|swirl,222,44,82,36|gem,54,36,94,58|gem,148,170,82,38|gem,222,200,88,46|gem,354,330,92,44|gem,278,320,70,54|swirl,330,190,30,82|aurora,152,280,84,52|ecl,34,16,92,56|storm,218,260,46,54|lava,18,40,92,46|ice,196,220,56,72|lava,6,28,96,48|'
  + 'water,190,160,82,50|star,48,30,96,58|storm,52,220,92,56|neb,290,200,80,56|aurora,186,230,76,56|swirl,196,240,52,64|water,170,200,72,58|land,18,280,86,56|moon,226,250,58,56|flame,150,190,86,50|ice,210,270,66,66|flor,304,46,76,62|cat,172,90,52,66|water,206,190,28,66|water,276,170,70,56|com,200,40,84,60|met,226,300,72,60|frac,44,28,92,54|flame,14,46,98,52|'
  + 'eye,16,46,96,50|eye,186,280,86,46|star,316,190,82,70|eye,112,60,82,44|land,42,16,90,54|water,226,160,82,34|lava,32,8,88,40|gal,214,320,62,68|frac,338,30,82,54|eye,68,130,90,46|flame,8,300,96,50|eye,358,28,96,46|plan,26,200,72,48|frac,22,350,76,42|'
  + 'plan,206,34,74,54|ecl,4,28,98,52|temp,42,12,90,54|temp,208,46,80,60|moon,160,280,62,54|temp,178,210,82,48|land,336,44,80,62|frac,48,36,98,54|tree,132,50,78,52|'
  + 'star,336,30,84,68|flor,322,48,86,64|star,46,210,94,64|frac,318,46,88,64|eye,268,48,88,54|star,270,190,86,64|flor,44,14,94,60|land,350,44,90,64|'
  + 'nova,204,22,92,56|puls,186,280,92,58|quas,216,26,92,58|gal,226,30,84,62|hole,24,214,94,56|nova,46,290,98,60|frac,292,140,96,56|orig,44,200,92,64|tot,200,320,96,62').split('|').map(x => { const p = x.split(','); return [p[0], ...p.slice(1).map(Number)]; });
const oHue = i => ORB_L[i][1];
const oRgb = (h, s, l) => { s = Math.min(100, s) / 100; l = Math.min(100, l) / 100; const f = n => { const k = (n + (h + 360) / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const oCol = i => { const [, a, b, s, l] = ORB_L[i]; return [oRgb(a, s, l), oRgb(a + 14, s, Math.min(94, l + 28)), oRgb(b, Math.min(100, s + 6), Math.min(82, l + 14)), oRgb(b, s * .8, Math.max(5, l * .22))]; };
const O_EXT = [1.1, 1.1, 1.14, 1.5, 1.8, 1.9, 2, 2.1, 2.2, 2.3];   // fins on arriba l'efecte de fora, en radis
const O_LIB = `precision highp float;
uniform vec2 R;uniform float T,E,X,G,K;uniform vec3 A,B,C,D;
#define TAU 6.2831853
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
float fb2(vec3 p){return ns(p)*.65+ns(p*2.1+3.)*.35;}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 rb(float h){return .55+.45*cos(TAU*(h+vec3(0.,.33,.67)));}
float strs(vec2 p,float d){vec2 i=floor(p*d),f=fract(p*d)-.5;float h=h2(i+X);vec2 o=(vec2(h2(i+3.1),h2(i+7.7))-.5)*.6;float r=length(f-o);return step(.62,h)*smoothstep(.16*h,.0,r)*(.6+.4*sin(T*2.+h*40.));}
float st7(vec2 p,float R1,float R2){float a=atan(p.x,p.y),n=TAU/7.;a=abs(mod(a+n*.5,n)-n*.5);vec2 q=length(p)*vec2(sin(a),cos(a)),u=vec2(0.,R1),v=R2*vec2(sin(n*.5),cos(n*.5)),e=v-u,w=q-u;float s=e.x*w.y-e.y*w.x;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))*sign(s);}
`;
const O_SC = {   // vec3 scene(p = pla, n = punt d'entrada, d = raig refractat, L = recorregut dins l'esfera)
  clay: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 q=n*2.2+X;q.xz*=rt(.4);float f=fbm(q+fbm(q*1.6)),cr=smoothstep(.05,.0,abs(fbm(n*1.7+X*2.)-.5));vec3 m=normalize(n+.55*(vec3(fb2(n*9.+X),fb2(n*9.+X+9.),0.)-.5));
 float l=max(0.,dot(m,normalize(vec3(-.5,.65,.65))));return mix(D*2.2,mix(A,B,smoothstep(.35,.75,f)),.35+.65*f)*(.16+1.05*l)*(1.-.55*cr);}`,
  cat: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 c=D*.5+A*.12;float N=2.+floor(h1(X)*3.),a=1.;for(int i=0;i<18;i++){float s=(float(i)+.5)/18.;vec3 q=n+d*L*s;q.yz*=rt(.5+X);q.xy*=rt(h1(X+2.)*3.);float l=length(q.xz),g=atan(q.z,q.x)+q.y*(1.6+h1(X+5.));
 float b=pow(abs(cos(g*N*.5)),16.)*smoothstep(.72,.25,l)*smoothstep(.98,.7,length(q));vec3 k=mix(A,B,.5+.5*sin(g*2.+q.y*5.));k=mix(k,C,smoothstep(.15,.6,l)*.6);c+=a*k*b*.5*(1.2-s*.6);a*=1.-b*.32;}
 c+=B*.8*smoothstep(.02,.0,abs(length(p-vec2(.3,-.35))-.035));return c;}`,
  swirl: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 q=(n+d*L*.25)*1.5;q.xy*=rt(X*3.);vec3 w=vec3(fbm(q+X),fbm(q+X+5.2),fbm(q+X+9.7));float f=fbm(q+3.2*w+T*.03),v=smoothstep(.07,.0,abs(f-.5));
 vec3 c=mix(D*1.6,A,smoothstep(.25,.6,f));c=mix(c,C,smoothstep(.5,.85,w.x+.15)*.75);c=mix(c,B*1.15,v*.85);return c*(.5+.75*max(0.,dot(n,normalize(vec3(-.45,.6,.65)))));}`,
  gem: `vec3 pn(float i){float y=1.-(i+.5)/9.,r=sqrt(1.-y*y),a=i*2.39996+X;vec3 v=vec3(cos(a)*r,y,sin(a)*r);v.xy*=rt(.35+X);v.xz*=rt(T*.22);return v;}
vec4 hit(vec3 o,vec3 d,float e){float a=-9.,b=9.;vec3 u=vec3(0.),v=vec3(0.);for(int i=0;i<18;i++){vec3 m=pn(float(i));float k=.60+.1*h1(float(i)+X),s=dot(d,m),t=(k-dot(o,m))/s;if(s<0.){if(t>a){a=t;u=m;}}else if(t<b){b=t;v=m;}}if(a>b)return vec4(0.,0.,0.,-1.);return e>.5?vec4(v,b):vec4(u,a);}
float env(vec3 d){return pow(max(0.,dot(d,normalize(vec3(-.5,.7,.5)))),6.)*2.2+pow(max(0.,dot(d,normalize(vec3(.7,.1,.6)))),14.)*1.6+pow(max(0.,dot(d,normalize(vec3(.1,-.8,.4)))),5.)*.8+.02;}
vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 c=D*(.5+.5*n.y)+A*.10*(1.-n.y);vec4 h=hit(n,d,0.);if(h.w<0.)return c+B*strs(p,9.)*.5;vec3 o=n+d*h.w,f=h.xyz,r=refract(d,f,.62);float w=0.;vec3 e=vec3(0.);
 for(int i=0;i<3;i++){vec4 g=hit(o+r*.01,r,1.);w+=g.w;o+=r*g.w;vec3 t=refract(r,-g.xyz,1.5);if(dot(t,t)>0.)e+=mix(vec3(1.),C,.35)*env(t)*exp(-w*.35)*.75;r=reflect(r,-g.xyz);float y=h1(floor(dot(g.xyz,vec3(7.,13.,5.))*9.));e+=mix(D*.3,mix(A,B,y),y*y)*.70*exp(-w*.4);}
 float l=max(0.,dot(f,normalize(vec3(-.4,.6,.7))));c=e*mix(A*1.5,vec3(1.),.24)+B*pow(l,18.)*1.5+A*pow(l,3.)*.30;
#ifdef ICE
 float q=smoothstep(.48,.62,fbm(o*4.+X));c=mix(c,vec3(.86,.95,1.)*(.35+.6*l),q*.55);c+=vec3(.7,.9,1.)*smoothstep(.03,.0,abs(fbm(n*3.+X)-.5))*.5;
#endif
 return c;}`,
  lava: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 q=n;q.xz*=rt(T*.12+X);q.xy*=rt(.3);vec3 w=q*2.3+X;w+=.9*vec3(fb2(w*1.4),fb2(w*1.4+4.),fb2(w*1.4+8.));float a=abs(ns(w*1.3)-.5),b=abs(ns(w*2.9+3.)-.5),f=min(a,b*1.5+.03),h=.7+.5*sin(T*1.2+fbm(q*3.)*9.);
 float l=max(0.,dot(normalize(n+.7*(fbm(q*7.)-.5)),normalize(vec3(-.5,.65,.6))));vec3 c=vec3(.10,.07,.065)*(.3+1.5*l)*(.5+fbm(q*8.));float g=exp(-f*20.);c+=A*1.6*g*h+C*2.*exp(-f*46.)+vec3(1.,.9,.6)*1.5*exp(-f*130.);c+=A*.45*exp(-f*7.);return c;}`,
  neb: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 c=D*.35;float a=1.;for(int i=0;i<13;i++){float s=(float(i)+.5)/13.;vec3 q=n+d*L*s;q.xz*=rt(T*.09+X);q.xy*=rt(.5+q.z*.8);float f=fbm(q*2.3+X+vec3(0.,T*.05,0.)),m=smoothstep(.46,.8,f)*smoothstep(1.,.55,length(q));vec3 k=mix(C,A,smoothstep(.45,.62,f));k=mix(k,B,smoothstep(.6,.78,f));c+=a*k*m*.62;a*=1.-m*.35;}
 c+=vec3(1.)*(strs(p*1.+d.xy*.4,8.)+strs(p*1.3+4.,13.)*.7);c+=B*.25*exp(-dot(p,p)*9.);return c;}`,
  aurora: `float ridge(float x,float s){return ns(vec3(x*2.2+s,s,0.))*.34+ns(vec3(x*6.+s,s,3.))*.12+ns(vec3(x*17.,s,5.))*.035;}
vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*(1.05-.25*n.z);vec3 c=mix(D*1.1,D*.2,q.y*.5+.5)+vec3(1.)*strs(q,10.)*smoothstep(-.1,.4,q.y);
 for(int i=0;i<4;i++){float k=float(i),x=q.x*1.3+k*.37+X;float y=-.12+k*.13+.24*sin(x*2.6+T*.35+k)+.1*sin(x*6.-T*.5),h=q.y-y,v=.55+.45*ns(vec3(x*16.,T*.6,k));c+=mix(A,C,clamp(h*1.5,0.,1.))*step(0.,h)*smoothstep(0.,.05,h)*exp(-h*3.4)*v*(1.05-.16*k);c+=B*.5*exp(-abs(h)*30.)*v;}
 float r1=-.42+ridge(q.x,X+2.),r2=-.62+ridge(q.x*1.3,X+7.);c=mix(c,A*.10+D*.35,smoothstep(.012,-.012,q.y-r1));c+=B*.30*smoothstep(.03,.0,abs(q.y-r1))*step(q.y,r1);c=mix(c,vec3(.012,.014,.022),smoothstep(.012,-.012,q.y-r2));return c;}`,
  land: `float ridge(float x,float s){return ns(vec3(x*2.+s,s,0.))*.42+ns(vec3(x*5.5+s,s,3.))*.14+ns(vec3(x*15.,s,5.))*.04;}
vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*(1.05-.25*n.z);vec2 s=vec2(.12*sin(X),
#ifdef MOON
 .32
#else
 .02
#endif
 );float r=length(q-s);vec3 c;
#ifdef MOON
 c=mix(A*.5,D*.4,q.y*.6+.45)+strs(q,11.)*.9;float m=smoothstep(.31,.29,r);c+=B*.55*exp(-r*4.);c=mix(c,vec3(.95,.95,.9)*(.62+.45*fbm(vec3(q*5.,X))),m);
#else
 c=mix(A*1.1,C*.28+D*.7,smoothstep(-.25,.85,q.y));c+=C*.8*exp(-abs(q.y+.05)*5.);float a=atan(q.y-s.y,q.x-s.x);c+=B*(.35+.25*sin(a*14.+T*.3)*sin(a*9.-T*.2))*exp(-r*2.6);c=mix(c,vec3(1.,.95,.8)*1.4,smoothstep(.25,.235,r));
#endif
 float f=fbm(vec3(q.x*2.4+T*.05,q.y*8.,X));c=mix(c,B*.95,smoothstep(.5,.75,f)*.55*smoothstep(.5,.0,abs(q.y-.12)));
#ifdef TEMPLE
 vec2 t=q-vec2(0.,.05);t.y*=1.05;float b=step(abs(t.x),.46)*step(abs(t.y+.28),.05);b=max(b,step(abs(t.x),.40)*step(abs(t.y+.0),.23)*step(.5,fract(t.x*6.6+.25)));b=max(b,step(abs(t.x),.46)*step(abs(t.y-.25),.035));b=max(b,step(.285,t.y)*step(t.y,.285+.19*(1.-abs(t.x)/.48)));vec3 w=mix(D*.4,A*.5+B*.5,clamp(.75-t.x*.8+t.y*.4,0.,1.));
 c+=B*.6*exp(-length(t*vec2(1.,.8))*3.2);c=mix(c,w,b);
#endif
 for(int i=0;i<3;i++){float k=float(i),y=-.36-.17*k+ridge(q.x*(1.+.2*k),X+k*5.);vec3 m=mix(A*.55+D*.4,D*.22,k*.5);c=mix(c,m,smoothstep(.012,-.012,q.y-y));c+=B*.4*(1.-k*.3)*smoothstep(.028,.0,y-q.y)*step(q.y,y);}return c;}`,
  storm: `float bolt(vec2 q,float s){float y=q.y*3.;float x=q.x+.30*(ns(vec3(y,s,1.))-.5)+.16*(ns(vec3(y*3.,s,2.))-.5)+.06*(ns(vec3(y*9.,s,3.))-.5);return .011/(abs(x)+.004);}
vec3 scene(vec2 p,vec3 n,vec3 d,float L){float t=T*.9+X,s=floor(t),f=fract(t),fl=exp(-f*4.)*(.7+.3*sin(f*60.));if(G<0.)fl=1.;fl=max(fl,.34);vec3 c=D*.5;float a=1.;for(int i=0;i<9;i++){float k=(float(i)+.5)/9.;vec3 q=n+d*L*k;q.xz*=rt(T*.15);float g=fbm(q*2.6+X+vec3(T*.08,0.,0.)),m=smoothstep(.42,.72,g);c+=a*mix(D*.9,mix(A*.5,B*.75,g),.25+.8*fl*exp(-length(q.xy-vec2(0.,.2))*1.6)+.25*q.y)*m*.5;a*=1.-m*.3;}
 vec2 q=p;q.x-=.18*sin(s*3.);float b=bolt(q,s)*smoothstep(-.95,-.5,q.y)*smoothstep(.95,.4,q.y);vec2 u=(q-vec2(.0,.05))*rt(.75);b+=.55*bolt(u,s+5.)*step(u.y,0.)*smoothstep(-.7,-.1,u.y);u=(q+vec2(0.,.2))*rt(-.8);b+=.45*bolt(u,s+9.)*step(u.y,0.)*smoothstep(-.6,-.1,u.y);c+=(B+.35)*min(b,2.6)*fl*1.25;return c;}`,
  ecl: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){float r=length(p),a=atan(p.y,p.x);vec3 c=D*.25+vec3(1.)*strs(p,10.)*.6;float f=.55+.9*fbm(vec3(cos(a)*2.4,sin(a)*2.4,r*1.6-T*.12+X)),e=max(0.,r-.45);c+=(A*1.5*exp(-e*6.)+C*.9*exp(-e*3.))*f+vec3(1.,.95,.85)*exp(-e*28.)*1.3;c*=smoothstep(.435,.452,r);vec2 q=p-.45*vec2(.72,.69);float l=length(q);c+=vec3(1.,.97,.9)*(.022/(l+.008)+.0035/(abs(q.x*.7-q.y*.7)+.01)*exp(-l*7.)+.0035/(abs(q.x*.7+q.y*.7)+.01)*exp(-l*7.))*smoothstep(.40,.47,r+.05);return c;}`,
  water: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*(1.05-.2*n.z);float w=.10+.09*sin(q.x*4.+T*1.1+X)+.045*sin(q.x*9.-T*1.7)+.02*sin(q.x*19.+T*2.3);vec3 c=mix(A*.55,D*.35,clamp(q.y*1.2,0.,1.))+strs(q,11.)*.8;float m=length(q-vec2(.3,.5));c+=B*(smoothstep(.13,.12,m)+.35*exp(-m*5.));
 float k=0.;for(int i=0;i<3;i++){float j=float(i);float y=w-.0-.17*j+.05*sin(q.x*(5.+j*2.)+T*(.9+.3*j)+j*2.);float h=y-q.y;if(h>0.){float dp=clamp(h*1.1,0.,1.);vec3 u=mix(mix(A,C,.3)*1.15,D*.6,dp*.8+.08*j);vec2 g=q*vec2(4.5,6.)+vec2(T*.2,-T*.15+j);float ca=abs(ns(vec3(g,T*.5+j))-.5);u+=B*.6*exp(-ca*22.)*exp(-h*1.6);c=mix(c,u,.8);c+=mix(B,vec3(1.),.4)*.42*exp(-h*60.);}}
 for(int i=0;i<7;i++){float j=float(i),t=fract(T*.11*(1.+h1(j))+h1(j+X));vec2 b=vec2((h1(j*3.+X)-.5)*1.1+.04*sin(T*2.+j),-.95+t*.95);float r=.025+.03*h1(j+8.),l=length(q-b);c+=B*(smoothstep(.014,.0,abs(l-r))*.7+smoothstep(.012,.0,length(q-b-vec2(-r,r)*.4)))*step(b.y,w-.1);}return c;}`,
  flame: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p;q.y+=.62;vec3 c=D*.3;for(int i=0;i<3;i++){float k=float(i);vec2 u=q*(1.+.18*k);u.x+=.05*k*sin(X+k*9.)*4.*.3;float t=T*(1.+.25*k);float w=(fbm(vec3(u.x*2.6,u.y*2.-t*1.3,X+k*4.))-.5)*(.25+u.y*.9);float x=u.x+w,h=u.y/1.28;float s=.40*sqrt(max(0.,h))*(1.-h)*2.1;float e=(s-abs(x))*step(0.,h);float f=smoothstep(-.02,.22,e);vec3 g=mix(A*.9,C*1.3,smoothstep(.15,.6,f));g=mix(g,vec3(1.,.96,.84)*1.4,smoothstep(.7,1.05,f*(1.25-h*.6)));c=mix(c,g,smoothstep(.0,.35,f)*.75);}
 c+=A*.55*exp(-length(p+vec2(0.,.25))*2.2);for(int i=0;i<9;i++){float j=float(i),t=fract(T*.28*(1.+.6*h1(j))+h1(j*5.+X));vec2 b=vec2((h1(j+2.)-.5)*.9+.12*sin(t*9.+j),-.5+t*1.4);c+=C*1.6*smoothstep(.022,.0,length(p-b))*(1.-t);}return c;}`,
  flor: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*(1.08-.18*n.z);vec3 c=D*.45+A*.25*exp(-dot(q,q)*2.)+B*strs(q,9.)*.5;for(int i=0;i<5;i++){float k=float(i),s=.92-.17*k,a=atan(q.y,q.x)+k*TAU/14.+T*.04+X,m=TAU/7.;float g=mod(a,m)-m*.5,r=length(q)/s;float w=.62*sin(clamp(r,0.,1.)*3.1)*(1.-.35*r);float e=w-abs(g)*r*1.1;float f=smoothstep(0.,.025/s,e)*step(r,1.);float v=.6+.4*cos(g*26.);vec3 u=mix(mix(C,A,.6)*.45,mix(A*1.15,B,r*r*.8),.15+.85*r)*(.7+.3*v);u=mix(u,B*1.2,smoothstep(.05,.0,e)*.7);u*=.65+.12*k;c=mix(c,u,f);}
 float r=length(q);c+=C*1.6*exp(-r*15.);for(int i=0;i<9;i++){float a=float(i)*.698+T*.2;c+=(C+.3)*smoothstep(.02,.004,length(q-.12*vec2(cos(a),sin(a))));}return c;}`,
  com: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 c=D*.5+A*.22*fbm(vec3(p*2.,X))+vec3(1.)*(strs(p+T*.012,8.)+strs(p*1.2+T*.02,15.)*.7);
#ifdef MET
 for(int i=0;i<7;i++){float j=float(i),t=fract(T*.22+h1(j+X));vec2 u=(p-vec2((h1(j*7.)-.3)*1.5,1.15-0.*j))*rt(.62);u.y+=t*2.6;float y=u.y;float b=step(0.,y)*exp(-y*3.4)*smoothstep(.022*(1.-y*.6)+.004,.0,abs(u.x))*smoothstep(0.,.15,t);c+=mix(B,C,clamp(y,0.,1.))*b*1.6+vec3(1.)*.012/(length(u)+.012)*smoothstep(0.,.15,t);}
#else
 vec2 u=(p-vec2(-.24+.03*sin(T*.6),-.22))*rt(.86);float y=u.y,w=.035+.23*max(0.,y);float f=fbm(vec3(u.x*7./(.4+y),y*2.6-T*.7,X));float t=step(0.,y)*exp(-y*1.25)*smoothstep(w,.0,abs(u.x));c+=mix(B*1.3,C,clamp(y*1.1,0.,1.))*t*(.35+1.4*f);float w2=u.x-.22*y*y*2.;c+=A*.9*step(0.,y)*exp(-y*1.5)*smoothstep(.05+.1*y,0.,abs(w2-.12*y));float l=length(u);c+=B*.05/(l*l*9.+.03)+vec3(1.)*smoothstep(.09,.05,l)*1.5;
#endif
 return c;}`,
  plan: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 c=D*.4+C*.16*fbm(vec3(p*2.4,X))+vec3(1.)*(strs(p,9.)+strs(p*1.2+5.,15.)*.6);vec2 q=p*rt(-.42+.1*sin(X));float s=.40,r=length(q);vec2 e=vec2(q.x,q.y/.24);float g=length(e),b=.5+.5*ns(vec3(g*30.,1.,X)),rg=smoothstep(.50,.53,g)*smoothstep(.90,.86,g)*(b*.9+.1)*(1.-.85*smoothstep(.03,.0,abs(g-.71)));vec3 k=mix(C,B,b)*1.05;
 float bk=step(0.,q.y);if(bk>.5||r>s)c=mix(c,k,rg*bk);if(r<s){vec3 m=vec3(q,sqrt(s*s-r*r))/s;vec3 u=m;u.xz*=rt(T*.25);float f=fbm(vec3(u.x*1.4,m.y*6.+.9*fbm(u*2.6+X),u.z*1.4));float l=max(0.,dot(m,normalize(vec3(-.6,.5,.62))));vec3 w=mix(A,B,smoothstep(.3,.65,f));w=mix(w,C*.8,smoothstep(.55,.75,fbm(u*vec3(2.,9.,2.)+4.))*.6);w*=.05+1.25*l;w+=B*pow(1.-m.z,3.)*.7*l;w*=1.-.6*smoothstep(.05,.0,abs(q.y-.05))*step(0.,q.y);c=mix(c,w,smoothstep(s,s-.012,r));}
 if(bk<.5)c=mix(c,k,rg);c+=A*.25*exp(-max(0.,r-s)*9.)*step(s,r);vec2 mo=q-vec2(.62*cos(T*.4),.30*sin(T*.4)+.2);float z=length(mo);c=mix(c,B*(.3+1.*clamp(.5-mo.x*9.+mo.y*6.,0.,1.)),smoothstep(.07,.06,z));return c;}`,
  star: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*(1.05-.2*n.z);float r=length(q),a=atan(q.x,q.y);vec3 c=D*.5+A*.3*exp(-r*2.)+vec3(1.)*strs(q,10.)*.7;float ry=pow(.5+.5*cos(a*7.),10.)*.9+.4*pow(.5+.5*cos(a*21.+T*.6),6.);c+=mix(A,C,r)*ry*exp(-r*1.7)*.95;c+=A*.35*smoothstep(.45,.75,fbm(vec3(q*2.4,T*.1+X)));
 c+=B*.5*smoothstep(.012,.0,abs(r-.80))+C*.5*smoothstep(.010,.0,abs(r-.74))*step(.3,fract(a*7./TAU*3.+T*.1));vec2 u=q*rt(.12*sin(T*.4));float s=st7(u,.66,.27);float h=mod(atan(u.x,u.y)*7./TAU,1.);vec3 w=mix(A*.85,B*1.15,h>.5?1.:.38)*(1.15-r*.4);c=mix(c,w,smoothstep(.008,-.008,s));c+=B*.55*exp(-abs(s)*26.);float s2=st7(u*rt(TAU/14.),.36,.17);c=mix(c,mix(C,vec3(1.),h>.5?.15:.6),smoothstep(.008,-.008,s2)*.85);c+=vec3(1.)*.05/(r*r*16.+.05);return c;}`,
  gal: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*rt(.45+.2*sin(X));vec3 c=D*.35+vec3(1.)*(strs(p,10.)+strs(p*1.2+5.,17.)*.7);vec2 u=vec2(q.x,q.y/.50);float r=length(u),a=atan(u.y,u.x),s=a*2.-log(r+.04)*4.6+T*.35;float f=fbm(vec3(u*rt(T*.09-log(r+.05)*1.4)*4.,X)),m=pow(.5+.5*cos(s),2.2)*exp(-r*1.9)*(.35+1.5*f);c+=mix(B,A,smoothstep(.05,.5,r))*m*2.3;c+=C*pow(.5+.5*cos(s-.7),7.)*exp(-r*2.3)*1.1*smoothstep(.4,.65,f);c+=A*.35*exp(-r*2.4);c+=vec3(1.)*strs(u*1.5*rt(T*.09),13.)*exp(-r*1.2)*1.1;c*=1.-.35*smoothstep(.45,.7,fbm(vec3(u*6.,X+3.)))*smoothstep(.1,.4,r)*smoothstep(1.,.5,r);c+=(B*.5+vec3(.6,.55,.45))*exp(-dot(vec2(q.x,q.y*1.5),vec2(q.x,q.y*1.5))*38.)*1.7;return c;}`,
  hole: `vec3 dsk(float r,float a){float f=fbm(vec3(cos(a+T*.9/(r+.15))*r*5.,sin(a+T*.9/(r+.15))*r*5.,r*9.+X));float m=smoothstep(.36,.42,r)*smoothstep(1.02,.5,r);return mix(A*1.1,mix(C,vec3(1.,.95,.85),.55)*1.7,smoothstep(.75,.38,r))*m*(.3+1.5*f);}
vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*rt(-.3);float r=length(q);vec2 b=q*(1.-.11/(r*r+.02));vec3 c=D*.25+vec3(1.)*(strs(b,8.)+strs(b*1.3+4.,14.)*.7)*smoothstep(.28,.4,r);
 float up=length(vec2(q.x*1.,q.y));c+=dsk(up*1.18+.02,atan(q.y,q.x))*.62*smoothstep(-.12,.2,abs(q.y))*exp(-max(0.,up-.34)*7.);c*=smoothstep(.27,.292,r);c+=vec3(1.,.93,.82)*1.5*smoothstep(.016,.0,abs(r-.30));c+=A*.5*exp(-abs(r-.30)*13.)*step(.28,r);vec2 e=vec2(q.x,q.y/.17);float g=length(e);float dp=1.-.45*q.x;c=mix(c,dsk(g,atan(e.y,e.x))*dp,step(q.y,0.)*smoothstep(.36,.42,g)*smoothstep(1.02,.8,g)*.93)+step(0.,q.y)*step(.3,r)*dsk(g,atan(e.y,e.x))*dp;
#ifdef JET
 float j=exp(-abs(q.x)*(26.-14.*abs(q.y)))*smoothstep(.16,.34,abs(q.y))*(.6+.7*fbm(vec3(q.x*9.,abs(q.y)*5.-T*2.2,X)));c+=(mix(vec3(1.),A,.45))*j*1.7;
#endif
 return c;}`,
  puls: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){float r=length(p);vec3 c=D*.35+A*.3*fbm(vec3(p*2.6,X+T*.1))*exp(-r)+vec3(1.)*(strs(p,9.)+strs(p*1.2+5.,15.)*.6);vec2 q=p*rt(.55+.22*sin(T*1.3));float w=abs(q.x)/(.018+abs(q.y)*.19);c+=mix(vec3(1.),A,smoothstep(0.,.7,abs(q.y)))*exp(-w*w*1.3)*(1.25-.7*abs(q.y))*(.8+.25*sin(T*8.-abs(q.y)*16.));
 for(int i=0;i<4;i++){float k=float(i);vec2 e=vec2(abs(q.x)-(.16+.115*k),q.y/(1.15+.12*k));float z=abs(length(e)-(.16+.115*k));c+=mix(C,A,k*.3)*.012/(z+.012)*(.8-.12*k);}float t=fract(T*.5);c+=B*.6*smoothstep(.03,.0,abs(r-t))*(1.-t);c+=vec3(1.)*.03/(r*r*5.+.012)*.55+vec3(1.)*smoothstep(.11,.09,r);return c;}`,
  nova: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){float r=length(p),a=atan(p.y,p.x);vec3 c=D*.3+vec3(1.)*strs(p,10.)*.7,u=vec3(p/(r+.001),0.);float t=T*.12;for(int i=0;i<3;i++){float k=float(i);float w=fbm(vec3(u.xy*(2.+k),r*1.8-t*2.+k*3.+X)),e=.38+.21*k+.26*(w-.5)+.02*sin(T*.9+k);float s=exp(-abs(r-e)*(17.-3.*k));float f=pow(fbm(vec3(u.xy*(7.+4.*k),r*3.-t*3.+k)),2.)*4.;c+=mix(mix(vec3(1.,.95,.85),A,.45+.3*k),C,k*.42)*s*f*.62;}
 float fl=pow(fbm(vec3(u.xy*9.,X-T*.15)),3.)*6.;c+=A*fl*.55*exp(-r*2.7);c+=A*.4*exp(-r*2.6);c+=vec3(1.,.97,.9)*(.045/(r*r*7.+.02));c+=vec3(1.)*(.006/(abs(p.x)+.012)*exp(-abs(p.y)*3.6)+.006/(abs(p.y)+.012)*exp(-abs(p.x)*3.6));return c;}`,
  frac: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 c=D*.6+A*.18*exp(-dot(p,p)*2.)+vec3(1.)*strs(p,12.)*.4;float N=5.+floor(h1(X+1.)*4.);for(int k=0;k<3;k++){float j=float(k);vec2 q=p*(1.12-.16*j-.14*n.z)*rt(T*.07*(j-1.)+j*.5);float r=length(q),a=atan(q.y,q.x),m=TAU/N;a=abs(mod(a,m)-m*.5);q=r*vec2(cos(a),sin(a));float w=1.,e=9.,o=9.;for(int i=0;i<3;i++){q=abs(q)-vec2(.37+.06*sin(X*3.),.20+.05*sin(X*5.+j));q*=rt(.62+.35*sin(X*2.+j)+.12*sin(T*.35+j));q*=1.42;w*=1.42;e=min(e,abs(q.x)/w);o=min(o,length(q)/w);}
 vec3 h=mix(mix(B,A,smoothstep(.05,.5,r)),C,smoothstep(.35,.9,r+.15*j));c=mix(c,h*h*.5*smoothstep(.30,.0,o),.40);c+=h*(.0035/(e+.0035)*1.2+.10*exp(-e*28.))*(1.05-.3*j)+B*.00035/(o*o+.0006);}return c+(B+.4)*.035/(dot(p,p)*9.+.04);}`,
  tree: `float sg(vec2 p,vec2 b,float w){float h=clamp(dot(p,b)/dot(b,b),0.,1.);return length(p-b*h)-w*(1.-.35*h);}
vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 q=p*(1.05-.2*n.z);vec3 c=mix(A*.35,D*.4,clamp(length(q-vec2(0.,.2))*1.3,0.,1.))+B*.45*exp(-length(q-vec2(0.,.22))*2.6)+vec3(1.)*strs(q,10.)*.6;vec2 u=q+vec2(0.,.62);float m=9.,lf=0.,w=.075,l=.44;for(int i=0;i<8;i++){m=min(m,sg(u,vec2(0.,l),w));if(i>2)lf+=exp(-length(u-vec2(0.,l))*(30.+float(i)*7.));u.y-=l;u.x=abs(u.x);u*=rt(.50+.05*sin(T*.7+float(i))+.05*h1(X+float(i)));l*=.74;w*=.66;}
 vec2 g=q+vec2(0.,.62);g.y=-g.y;float l2=.2,w2=.055;for(int i=0;i<5;i++){m=min(m,sg(g,vec2(0.,l2),w2));g.y-=l2;g.x=abs(g.x);g*=rt(.72);l2*=.78;w2*=.68;}c=mix(c,mix(D*.5,C*.9,.35+.5*q.y),smoothstep(.008,-.008,m));c+=C*.6*exp(-max(m,0.)*24.);c+=mix(A,B,.5)*min(lf,2.)*1.1;c+=B*.5*smoothstep(.010,.0,abs(length(q)-.84));
 for(int i=0;i<8;i++){float j=float(i),t=fract(T*.09+h1(j+X));vec2 b=vec2((h1(j*3.)-.5)*1.3+.08*sin(T+j),.7-t*1.4);c+=B*1.3*smoothstep(.024,.0,length(q-b))*sin(t*3.14);}return c;}`,
  eye: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec2 g=.09*vec2(sin(T*.5+X)+.4*sin(T*1.3),.5*sin(T*.37));vec2 q=p*(1.02-.24*n.z)-g;float r=length(q),a=atan(q.y,q.x);float s=.62;vec3 v=n*6.+X;vec2 h=p*vec2(5.,5.5);h.x+=.5*mod(floor(h.y),2.);vec2 f=fract(h)-.5;float sc=length(f*vec2(1.,1.1)+vec2(0.,.12));vec3 c=mix(D*1.3+A*.12,D*.25,smoothstep(.2,.55,sc))*(.5+.9*n.y*.5+.4);c+=A*.22*smoothstep(.1,.0,abs(sc-.45))*(.5+.5*n.y);
 float fb=fbm(vec3(cos(a)*5.,sin(a)*5.,r*3.2+X)),fi=pow(abs(sin(a*26.+fb*9.)),.7);vec3 i=mix(C*1.25,A,smoothstep(.12,.55,r));i=mix(i*.45,i*1.5,fi*.6+fb*.6);i=mix(i,B*1.3,smoothstep(.09,.0,abs(r-.27-.05*fb))*.7);i*=smoothstep(s+.03,s-.16,r)*1.05+.05;c=mix(c,i,smoothstep(s,s-.02,r));c*=1.-.8*smoothstep(.05,.0,abs(r-s));c+=A*.55*exp(-max(0.,r-s)*9.)*step(s,r)*.7;
 float o=.085+.03*sin(T*.9);float e=abs(q.x)/max(.001,o*sqrt(max(0.,1.-pow(abs(q.y)/.50,2.))));float u=smoothstep(1.12,.92,e)*step(abs(q.y),.5);c=mix(c,vec3(.01),u);c+=C*.8*smoothstep(.35,.0,abs(e-1.15))*step(abs(q.y),.47);return c;}`,
  orig: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){float r=length(p),a=atan(p.y,p.x);vec3 c=D*.25;for(int i=0;i<13;i++){float s=(float(i)+.5)/13.;vec3 q=n+d*L*s;float l=length(q);q.xz*=rt(T*.13);q.xy*=rt(T*.05+l*2.);float f=fbm(q*2.8-vec3(0.,0.,T*.15)),m=smoothstep(.45,.75,f)*smoothstep(1.,.5,l);c+=mix(mix(vec3(1.,.95,.8),A,smoothstep(.0,.5,l)),C,smoothstep(.45,.95,l))*m*.30;}
 for(int k=0;k<3;k++){float j=float(k);vec2 q=p*rt(j*1.047+T*.12*(j-1.));q.y/=.34;float z=abs(length(q)-.74);c+=mix(B,C,j*.4)*.010/(z+.008);vec2 e=.74*vec2(cos(T*1.1+j*2.),sin(T*1.1+j*2.));c+=vec3(1.)*.010/(length((q-e)*vec2(1.,.34))+.006);}c+=vec3(1.,.97,.88)*(.05/(r*r*8.+.03))+B*pow(.5+.5*cos(a*7.+T*.3),8.)*exp(-r*2.7)*.8;c+=vec3(1.)*strs(p,11.)*.8;return c;}`,
  tot: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){float r=length(p),a=atan(p.y,p.x);vec3 c=vec3(.01,.008,.03);for(int i=0;i<9;i++){float s=(float(i)+.5)/9.;vec3 q=n+d*L*s;float l=length(q);q.xz*=rt(T*.12);q.xy*=rt(l*2.6-T*.16);float f=fbm(q*2.5+1.),m=smoothstep(.45,.74,f)*smoothstep(1.,.6,l);c+=rb(l*.8+q.z*.25+T*.05)*m*.70;}
 vec2 u=vec2(p.x,p.y/.42)*rt(.0);u=p*rt(.4);u.y/=.40;float g=length(u),sp=atan(u.y,u.x)*2.-log(g+.04)*4.4+T*.5;c+=mix(vec3(1.),rb(g+T*.08),.55)*pow(.5+.5*cos(sp),3.)*exp(-g*2.)*1.0;vec2 w=p*rt(T*.10);float s7=st7(w,.60,.235);c+=mix(vec3(1.),rb(a/TAU+T*.07),.45)*(1.1*smoothstep(.014,.0,abs(s7))+.28*exp(-abs(s7)*20.));float s8=st7(w*rt(TAU/14.),.60,.235);c+=rb(a/TAU-T*.07+.5)*(.6*smoothstep(.012,.0,abs(s8)));c+=vec3(1.)*(smoothstep(.010,.0,abs(r-.64))*.7+smoothstep(.008,.0,abs(r-.86))*.45*step(.25,fract(a*14./TAU+T*.12)));
 c+=vec3(1.)*(.05/(r*r*7.+.022))+vec3(1.)*(strs(p,11.)+strs(p*1.3+3.,17.));c+=vec3(1.)*pow(.5+.5*cos(a*7.-T*.35),14.)*exp(-r*2.)*.7;return c;}`,
  shell: `vec3 scene(vec2 p,vec3 n,vec3 d,float L){vec3 q=n;q.xz*=rt(T*.28);q.xy*=rt(.3);vec3 g=q*2.5+X,b=floor(g),f=fract(g);float f1=9.,f2=9.;vec3 id=b;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 o=vec3(float(i),float(j),float(k)),c=b+o;vec3 h=o+vec3(h3(c),h3(c+17.),h3(c+41.))-f;float e=dot(h,h);if(e<f1){f2=f1;f1=e;id=c;}else if(e<f2)f2=e;}
 float e=sqrt(f2)-sqrt(f1)+.05*(fb2(q*11.)-.5),h=h3(id+3.),o=smoothstep(.0,.35,K*1.45-.45*fb2(q*2.+3.)-.12);vec3 m=normalize(n+.5*(h-.5)*vec3(h3(id)-.5,h3(id+1.)-.5,0.)+.12*(fb2(q*9.)-.5));float l=max(0.,dot(m,normalize(vec3(-.5,.65,.6))));
 vec3 c=vec3(.055,.05,.06)*(.5+h)+vec3(.30,.29,.33)*pow(l,3.)*(.5+.5*h)+vec3(.8)*pow(l,40.)*.6;float w=.015+.10*K*K;c+=o*(A*1.5*exp(-max(0.,e-w)*17.)*(.4+K)+mix(A,vec3(1.),.75)*2.2*smoothstep(w+.03,w*.3,e));c+=A*.6*pow(1.-n.z,2.5)*(.35+K);return c;}`
};
const O_DEF = { ice: ['gem', 'ICE'], moon: ['land', 'MOON'], temp: ['land', 'TEMPLE'], met: ['com', 'MET'], quas: ['hole', 'JET'] };
// Vidre, vora, llum i tot el que hi ha al voltant: aura (3+), òrbites (4+), raigs i cristalls (6+), corona (7+), estrella de set puntes (9)
const O_MAIN = `
float orb1(vec2 p,float a,float t,float R1,float px,out float fr,out float an){vec2 q=p*rt(a);q.y/=t;fr=step(q.y,0.);an=atan(q.y,q.x);float l=length(q)-R1;float g=length(vec2(q.x,q.y/t))/(length(q)+.001);return abs(l)/max(g,.3);}
void main(){vec2 p=(gl_FragCoord.xy-.5*R)/(.5*R.y)*E;float px=2.*E/R.y,r=length(p),a=atan(p.y,p.x);vec3 c=vec3(0.),f=vec3(0.);float g=abs(G),o=max(0.,r-1.),fd=smoothstep(E,E*.72,r);
 vec3 W=g>8.5?rb(a/TAU+T*.08):A;
 if(g>2.5&&r>.9){c+=mix(W,C,.35)*(.28+.05*g)*exp(-o*(7.5-.45*g));c+=B*.55*exp(-o*26.);}
#ifdef SHELL
 c+=A*K*K*1.6*pow(fbm(vec3(cos(a)*4.,sin(a)*4.,T*.7)),3.)*7.*exp(-o*2.6);
#else
 if(g>5.5){float s=pow(.5+.5*cos(a*7.+T*.15),5.)+.55*pow(.5+.5*cos(a*7.+3.14+T*.15),14.)+.4*pow(ns(vec3(cos(a)*6.,sin(a)*6.,T*.4)),3.);c+=W*s*.62*exp(-o*2.4);}
 if(g>6.5){float s=fbm(vec3(cos(a)*3.,sin(a)*3.,o*2.2-T*.55));c+=mix(W,C,.5)*pow(s,2.)*4.2*exp(-o*(g>7.5?3.6:5.));}
 if(g>7.5){float t=fract(T*.28);c+=B*.7*smoothstep(.022,.0,abs(r-1.-t*1.1))*(1.-t)*(1.-t);}
 if(g>8.5){float s=st7(p*rt(-T*.1),1.98,1.22);c+=W*(smoothstep(px*2.,0.,abs(s))*.9+.16*exp(-abs(s)*11.));c+=vec3(1.)*smoothstep(px*1.5,0.,abs(r-1.98))*.4;}
 if(g>3.5){for(int i=0;i<3;i++){float k=float(i);if(k>g-3.6&&k>0.)break;float fr,an;float w=orb1(p,-.42+k*1.15+X,.24+.06*k,1.36+.17*k,px,fr,an);float u=fract(an/TAU+T*(.10+.03*k)+k*.3),tl=pow(u,3.);vec3 z=mix(C,B,tl)*(.22+1.25*tl)*smoothstep(max(.012,px*.9)+px,.0,w)+C*.20*(.3+tl)*exp(-w*30.);float dt=an-(1.-fract(T*(.10+.03*k)+k*.3))*TAU;f+=z*fr;c+=z*(1.-fr);}}
 if(g>5.5){for(int i=0;i<12;i++){float k=float(i),N=g>8.5?12.:g>7.5?10.:g>6.5?8.:5.;if(k>=N)break;float b=k*TAU/N+T*.32,z=sin(b);vec2 h=vec2(cos(b)*1.62,z*.46+.06*sin(T*1.3+k*2.))*rt(.20)-p;h*=rt(.35*sin(T*.5+k));float s=(.052+.028*h1(k+X))*(1.-.35*z);float e=abs(h.x)*2.1+abs(h.y)*.72-s;vec3 u=(h.x>0.?mix(W,vec3(1.),.62):mix(W,D,.35))*(h.y>0.?.8:1.2);u=u*smoothstep(px,-px,e)*1.15+W*.22*exp(-max(e,0.)*24.);if(z<0.)f+=u;else c+=u*.7;}}
#endif
 c*=fd;f*=fd;float ga=clamp(max(c.r,max(c.g,c.b)),0.,1.),al=ga;
 if(r<1.){float z=sqrt(1.-r*r);vec3 n=vec3(p,z),d=refract(vec3(0.,0.,-1.),n,.74);float L=-2.*dot(n,d);vec3 s=scene(p,n,d,L);s=max(s,0.);
#ifndef SHELL
  s=1.-exp(-s*1.45);s=max(vec3(0.),mix(vec3(dot(s,vec3(.3,.55,.15))),s,1.32));
#endif
  float fr=pow(1.-z,3.);
#ifdef CLAY
  s+=vec3(1.)*.05*pow(max(0.,dot(n,normalize(vec3(-.45,.6,.66)))),9.);s*=.45+.55*smoothstep(0.,.5,z);
#else
  s*=.34+.66*smoothstep(0.,.62,z);
  vec3 rm=mix(B,C,.5+.5*n.y);if(g>6.5)rm=mix(rm,rb(a/TAU*2.+z+T*.05),g>8.5?.9:.5);
  s+=rm*fr*(.55+.07*g)*(.55+.45*dot(n.xy,normalize(vec2(.6,-.7)))+.3);
  float cu=smoothstep(.5,1.,dot(p,normalize(vec2(.55,-.75))))*smoothstep(.98,.80,r)*smoothstep(.6,.8,r);s+=mix(C,vec3(1.),.35)*cu*.42;
  vec2 h=(p-vec2(-.40,.52))*rt(-.68);h.y+=h.x*h.x*.55;float sp=smoothstep(.0,.10,.30-abs(h.x))*smoothstep(.0,.07,.10-abs(h.y));s+=vec3(1.)*sp*(.42+.35*smoothstep(-.1,.1,h.y))*(g<1.5?.75:1.);s+=vec3(1.)*.9*smoothstep(.052,.022,length(p-vec2(-.66,.17)));
  s+=vec3(1.)*.22*smoothstep(.02,.0,abs(r-.965))*smoothstep(-.1,.9,dot(p,normalize(vec2(-.6,.8))));
  if(g>2.5){float sw=dot(p,normalize(vec2(.8,-.5)))-(fract(T*.17)*5.-2.5);s+=vec3(1.)*.13*exp(-sw*sw*26.);}
#endif
  float m=smoothstep(1.,1.-px*1.6,r);c=mix(c,s,m);al=mix(ga,1.,m);}
 c+=f;al=max(al,clamp(max(f.r,max(f.g,f.b)),0.,1.));gl_FragColor=vec4(min(c,vec3(1.)),al);}`;
// Cel de la cinemàtica: remolí de nebulosa amb raigs. K = intensitat, G = 1 si és de tots els colors, X = avanç del remolí
const O_SKY = `void main(){vec2 p=(gl_FragCoord.xy-.5*R)/R.x;p.y-=E;float r=length(p)+.001,a=atan(p.y,p.x);vec2 q=p*rt(X*.55-.42/(r+.22));float l=log(r+.06);
 vec3 u=vec3(q*2.6/(r*1.4+.45),l*1.3-X*1.4);float f=fbm(u+1.3*fb2(u*1.3+T*.05)),h=fb2(vec3(q*5./(r+.5),l*2.-X*2.+5.));vec3 c1=G>.5?rb(a/TAU+r*.35-T*.07):A,c2=G>.5?rb(a/TAU+.35-T*.05):C;
 vec3 c=mix(vec3(.010,.010,.022),c1*.62,smoothstep(.42,.86,f)*K);c+=c2*.34*smoothstep(.55,.9,h*f*1.75)*K;float ry=pow(ns(vec3(cos(a)*5.,sin(a)*5.,T*.22)),3.)*1.4;c+=c1*ry*K*.5*exp(-r*1.5);c+=c1*.34*K*exp(-r*3.4)+mix(c1,vec3(1.),.4)*.4*K*K*exp(-r*r*26.);c*=1.-.55*smoothstep(.45,1.25,r);
 c+=(h2(gl_FragCoord.xy+fract(T)*61.)-.5)*.014;gl_FragColor=vec4(max(c,0.),1.);}`;
const O_MAX = 880;
let oGL = null;   // { gl, cv, pr } · false = no hi ha WebGL
function oInit() {
  if (oGL !== null) return oGL;
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = O_MAX;
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
    if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision) return oGL = false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.SCISSOR_TEST);
    cv.addEventListener('webglcontextlost', () => { oGL = null; });   // el mòbil l'ha tancat: se'n farà un de nou quan calgui
    return oGL = { gl, cv, pr: {}, par: gl.getExtension('KHR_parallel_shader_compile') };
  } catch { return oGL = false; }
}
// Els programes es preparen en segon pla (si el mòbil en sap): oProg torna undefined mentre no està a punt; amb wait, s'espera
function oProg(sc, wait) {
  const { gl, pr, par } = oGL; let o = pr[sc]; if (o === null || o && o.u) return o;
  if (!o) {
    const [b, d] = O_DEF[sc] || [sc, sc === 'shell' ? 'SHELL' : sc === 'clay' ? 'CLAY' : ''], src = sc === 'sky' ? O_LIB + O_SKY : O_LIB + (d ? `#define ${d}\n` : '') + O_SC[b] + O_MAIN;
    const p = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; };
    sh(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'); const fs = sh(gl.FRAGMENT_SHADER, src); gl.bindAttribLocation(p, 0, 'v'); gl.linkProgram(p); o = pr[sc] = { p, fs };
  }
  if (!wait && par && !gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) return undefined;
  if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('Esfera', sc, gl.getShaderInfoLog(o.fs)); return pr[sc] = null; }
  const u = {}; 'R,T,E,X,G,K,A,B,C,D'.split(',').forEach(k => { u[k] = gl.getUniformLocation(o.p, k); }); o.u = u; return o;
}
const oWarm = l => { if (oInit()) l.forEach(s => oProg(s)); };
// Pinta una escena al racó del llenç compartit; després es copia on toqui amb drawImage
function oDraw(sc, w, h, v, wait) {
  if (!oInit()) return null; const { gl, cv } = oGL, P = oProg(sc, wait); if (!P || gl.isContextLost()) return P === undefined ? undefined : null;
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.useProgram(P.p); const u = P.u;
  gl.uniform2f(u.R, w, h); ['T', 'E', 'X', 'G', 'K'].forEach(k => gl.uniform1f(u[k], v[k] || 0)); ['A', 'B', 'C', 'D'].forEach(k => v[k] && gl.uniform3fv(u[k], v[k]));
  gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
}
function oPaint(ctx, i, px, t, wait) {
  const c = oCol(i), T = gTi(i), cv = oDraw(ORB_L[i][0], px, px, { T: t, E: O_EXT[T], X: (i * 1.618) % 6.28, G: T, A: c[0], B: c[1], C: c[2], D: c[3] }, wait); if (!cv) return cv;
  ctx.clearRect(0, 0, px, px); ctx.drawImage(cv, 0, O_MAX - px, px, px, 0, 0, px, px); return true;
}
// Imatges fixes ja pintades (una per esfera i mida)
const oStills = new Map();
function oStill(i, px) {
  const k = i + '|' + px; let c = oStills.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = px; const ok = oPaint(c.getContext('2d'), i, px, 4 + i * .37); if (!ok) return ok;
  if (oStills.size > 240) oStills.delete(oStills.keys().next().value); oStills.set(k, c); return c;
}
const oDpr = () => Math.min(2, Math.max(1, devicePixelRatio || 1));
let oQ = 0;
function orbSoon() { if (!oQ) oQ = requestAnimationFrame(oFill); }
const oWait = () => { if (!oQ) oQ = setTimeout(oFill, 60); };
// Pinta les que falten, les visibles primer; si n'hi ha moltes, a trossos perquè no s'encalli
function oFill() {
  oQ = 0; let pend = 0; const t0 = performance.now(), l = [...document.querySelectorAll('canvas.oc:not([data-ok])')]; if (!l.length) return;
  const H = innerHeight, near = c => { const r = c.getBoundingClientRect(); return r.width && r.bottom > -200 && r.top < H + 200 ? 0 : 1; };
  for (const c of l.length > 14 ? l.map(c => [near(c), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : l) {
    if (performance.now() - t0 > 12) return void orbSoon();
    const i = +c.dataset.i, px = c.width, s = oStill(i, px); if (s === undefined) { pend = 1; continue; } c.dataset.ok = 1;
    if (s) c.getContext('2d').drawImage(s, 0, 0); else { const o = c.closest('.orb'); if (o) o.outerHTML = orbCss(i, parseFloat(o.dataset.z), o.dataset.m); }
  }
  if (pend) oWait();
}
// Una esfera. mode 'live' = animada (només si és gran: la de la revelació); 'still' = fixa; 'locked' = silueta d'una que encara no tens.
function orbHtml(i, size = 64, mode = 'still') {
  if (mode === 'locked' || !oInit()) return orbCss(i, size, mode);
  const t = gTi(i), big = mode === 'live' && size >= 100, e = O_EXT[t], px = Math.min(O_MAX, Math.round(size * e * oDpr() / 4) * 4);
  if (!big) orbSoon();
  return `<span class="orb gl t${t}" style="--s:${size}px;--e:${e}" data-z="${size}" data-m="${mode}" aria-hidden="true"><canvas class="${big ? 'ol' : 'oc'}" data-i="${i}" width="${px}" height="${px}"></canvas></span>`;
}
const ORB_GLYPHS ='✦✧✶❖◈◆☽✷△✺✵◇✹⬡✸▽◉';   // símbol gravat dins de les esferes (a partir de "rar")
// Una esfera: color propi (tonalitat segons el número) i capes d'efectes que s'acumulen amb la raresa.
// mode 'live' = animada; 'still' = fixa (llistes). 'locked' = silueta d'una esfera que encara no tens.
function orbCss(i, size = 64, mode = 'still') {   // sense WebGL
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
  setTimeout(() => oWarm(['sky', 'shell']), 1200);   // la cinemàtica, a punt abans de tirar
  const n = gOwned(), dev = gDev(), pct = Math.round(n / GORBS.length * 100);
  return `<div class="card gacha">
    <i class="gglow" aria-hidden="true"></i>
    <div class="cardhead"><h2>Gacha d'esferes</h2><span class="gkan" aria-hidden="true">${ic('star')}</span></div>
    <div class="gside">
      <div class="gcover"><img src="art/gacha.png" alt="" loading="lazy">${GORBS.map((_, i) => i).filter(i => gs().own[i]).slice(-3).reverse().map((i, k) => `<span class="gfl">${orbHtml(i, [44, 32, 26][k], 'still')}</span>`).join('')}</div>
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
  cosSoon();
  return s;
}
function gTimersOff() { if (gW && gW.timers) gW.timers.forEach(clearTimeout); }
function gClose() { gTimersOff(); fxStop(); const s = document.getElementById('gsheet'); if (s) s.hidden = true; document.body.classList.remove('gopen', 'gwishing'); clearTimeout(gT); if (tab === 'profile') render(); }
let gT;
// ---- Efectes a pantalla completa ----
// Un sol llenç (.gfx) i un sol bucle: el cel (WebGL, a mitja resolució perquè és suau) i a sobre, nítid, tot el que és fi: línies de velocitat,
// cercle de set puntes, planetes, meteors, la closca que s'esquerda i els trossos quan es trenca. El mateix llenç continua darrere de l'esfera.
// El bucle s'atura sol quan es tanca el full o el llenç surt de la pantalla.
const gCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fHex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255), fCss = (c, a = 1) => `rgba(${c.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255))},${a})`;
const fMix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t), fSm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const T_COL = G_TIERS.map(t => fHex(t[2])), fHue = h => oRgb(((h % 360) + 360) % 360, 95, 68);
const fGlows = new Map();   // taques de llum ja pintades, una per color
function fGlow(x, col, px, py, r, a) {
  const c = col.map(v => Math.round(v * 12) / 12), k = c.join(); let g = fGlows.get(k);
  if (!g) { g = document.createElement('canvas'); g.width = g.height = 64; const y = g.getContext('2d'), d = y.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, fCss(fMix(c, [1, 1, 1], .75))); d.addColorStop(.18, fCss(c, .75)); d.addColorStop(.5, fCss(c, .2)); d.addColorStop(1, fCss(c, 0)); y.fillStyle = d; y.fillRect(0, 0, 64, 64); if (fGlows.size > 160) fGlows.clear(); fGlows.set(k, g); }
  x.globalAlpha = Math.max(0, Math.min(1, a)); x.drawImage(g, px - r, py - r, r * 2, r * 2); x.globalAlpha = 1;
}
const h1_ = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
let FX = null, fxQ = 0;
function fxNew(best, T, items) {
  const cv = document.createElement('canvas'), W = innerWidth, H = innerHeight; cv.className = 'gfx'; cv.setAttribute('aria-hidden', 'true');
  FX = { cv, x: cv.getContext('2d', { alpha: false }), W, H, cx: W / 2, cy: H * .46, best, T, items, t: 0, last: 0, boom: -1, col: T_COL[0].slice(), lvl: 0, k: 0, warp: 0, sh: 0, rings: [], bits: [], parts: [], planets: [], sky: .5, dpr: 0, slow: 0, n: 0, fade: 1,
    st: [...Array(190)].map(() => ({ x: (gRand() - .5) * 2.4, y: (gRand() - .5) * 2.4, z: .08 + gRand(), c: gRand() })), seed: gRand() * 6 };
  fxSize(oDpr());
  // Planetes: esferes de debò, petites i lluny. N'hi ha més com més rara és la millor
  const nP = best < 3 ? 0 : best < 5 ? 1 : best < 7 ? 2 : best < 9 ? 3 : 4, ids = [72, 74, 44, 94, 45, 31, 51].sort(() => gRand() - .5), at = [[-.37, -.33], [.36, -.27], [-.36, .33], [.37, .29]];
  FX.planets = at.slice(0, nP).map(([x, y], k) => ({ x, y, i: ids[k], s: W * (.13 + gRand() * .07), d: .3 + .1 * k, p: gRand() * 6 }));
  return FX;
}
function fxSize(d) { const f = FX; f.dpr = d; f.cv.width = Math.round(f.W * d); f.cv.height = Math.round(f.H * d); }
function fxGo() { if (!fxQ) fxQ = requestAnimationFrame(fxLoop); }
function fxStop() { cancelAnimationFrame(fxQ); fxQ = 0; FX = null; }
function fxLoop(now) {
  fxQ = 0; const sh = document.getElementById('gsheet'); if (!sh || sh.hidden) { FX = null; return; }
  const live = [...sh.querySelectorAll('canvas.ol')], f = FX && FX.cv.isConnected ? FX : null; if (!f) FX = null;
  if (!f && !live.length) return; let pend = 0;
  if (f) {
    const raw = f.last ? (now - f.last) / 1000 : .016; f.last = now; f.t += Math.min(.05, raw);
    // Si el mòbil no hi arriba, baixa una mica la resolució (mai per sota d'1,25)
    if (raw < .2) { f.slow = f.slow * .92 + raw * .08; if (++f.n > 25 && f.slow > .024 && f.dpr > 1.25) { f.n = 0; f.slow = .016; fxSize(Math.max(1.25, f.dpr - .35)); } }
    if (f.fade > 0) fxDraw(f, Math.min(.05, raw));
  }
  for (const c of live) {   // l'esfera de la revelació
    const s = c._s || (c._s = { t0: now, last: now, slow: .016, n: 0 }), raw = (now - s.last) / 1000; s.last = now; if (raw < .2) s.slow = s.slow * .92 + raw * .08;
    if (++s.n > 30 && s.slow > .024 && c.width > c.clientWidth * 1.3) { s.n = 0; s.slow = .016; c.width = c.height = Math.round(c.width * .84 / 4) * 4; }
    const ok = oPaint(c.getContext('2d'), +c.dataset.i, c.width, 4 + c.dataset.i * .37 + (now - s.t0) / 1000); if (ok === undefined) { pend = 1; continue; }   // encara es prepara
    if (!ok) { const o = c.closest('.orb'); if (o) o.outerHTML = orbCss(+c.dataset.i, parseFloat(o.dataset.z), 'live'); }
  }
  if (pend || !gCalm()) fxGo();
}
const fRing = (f, col, v = 1, w = 3, r = 0) => f.rings.push({ t: 0, col, v, w, r });
function fSpark(f, n, col, v, life = 1) { for (let k = 0; k < n; k++) { const a = gRand() * 6.283, s = v * (.25 + gRand()); f.bits.push({ x: 0, y: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: life * (.5 + gRand() * .7), t: 0, col, w: .8 + gRand() * 1.6 }); } }
// Els trossos de la closca: triangles irregulars que surten disparats
function fShatter(f) {
  const R = f.R, N = 11, cs = [0, .42, .74, 1.02], pt = (a, r) => [Math.cos(a) * r * R, Math.sin(a) * r * R], jit = [...Array(4)].map(() => [...Array(N)].map(() => (gRand() - .5) * .34));
  for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) { const g = (r, q) => pt((q % N + jit[r][q % N]) * 6.283 / N, cs[r] * (1 + jit[r][q % N] * .3)), q = [g(j, k), g(j + 1, k), g(j + 1, k + 1), g(j, k + 1)], cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4, l = Math.hypot(cx, cy) || 1, v = f.W * (1 + gRand() * 1.5) * (1.25 - j * .2);
    f.parts.push({ q: q.map(p => [p[0] - cx, p[1] - cy]), x: cx, y: cy, vx: cx / l * v, vy: cy / l * v, z: 1, vz: gRand() * 2.6, a: 0, va: (gRand() - .5) * 12, f: gRand() * 6, vf: 4 + gRand() * 9, t: 0, l: .8 + gRand() * .7, s: gRand() }); }
}
// El moment de trencar-se. Com més rara, més ones, més espurnes i més sacsejada
function fxBoom() {
  const f = FX; if (!f || f.boom >= 0) return; f.boom = f.t; f.lvl = f.best; const b = f.best, c = T_COL[b];
  if (f.R) fShatter(f); fRing(f, [1, 1, 1], 2.6, 5); for (let k = 0; k < Math.floor(b / 2); k++) fRing(f, b === 9 ? fHue(k * 80) : c, 2 - k * .3, 4, -k * .09); fSpark(f, 40 + b * 16, c, f.W * (1 + b * .12), .8 + b * .07); f.sh = [2, 3, 4, 7, 9, 11, 14, 17, 20, 24][b];
  f.last = 0; fxGo();
}
function fPoly(x, n, st, R, a) { x.beginPath(); for (let k = 0; k <= n; k++) { const t = a + (k * st % n) * 6.2832 / n - 1.5708; x[k ? 'lineTo' : 'moveTo'](Math.cos(t) * R, Math.sin(t) * R); } x.closePath(); }
function fxDraw(f, dt) {
  const { x, W, H, cx, cy, best } = f, t = f.t, pre = f.boom < 0, u = Math.min(1, t / f.T), ts = pre ? 0 : t - f.boom, rb = best === 9 && (f.lvl === 9);
  const target = rb ? fMix(fHue(t * 70), [1, 1, 1], .25) : T_COL[f.lvl], ez = 1 - Math.exp(-dt * 6); f.col = fMix(f.col, target, ez); const col = f.col;
  // Ritme: avança cada cop més, contenció just abans de trencar-se, esclat i calma
  const hush = pre ? fSm(f.T - (best >= 6 ? .75 : .45), f.T - .08, t) : 0, v = pre ? .12 + 1.25 * fSm(.05, .9, u) ** 1.6 * (.55 + best * .06) - hush * 1.6 : .05 + 2.6 * Math.exp(-ts * 3.2);
  f.k += (((pre ? .3 + .7 * (best ? Math.max(f.lvl / best, u * .8) : u) : 1)) - f.k) * (1 - Math.exp(-dt * 5)); f.warp += v * dt; f.sh *= Math.exp(-dt * 4.2);
  const calm = [0, 0, .12, .34, .42, .5, .62, .74, .86, 1][best], I = pre ? (.62 + .38 * fSm(0, .7, u)) * (1 - .82 * hush) : calm + (1.25 - calm) * Math.exp(-ts * 1.9);
  f.sky += (I - f.sky) * (1 - Math.exp(-dt * 10));
  if (!pre && best < 3 && ts > 2.6) f.fade = 0;   // les corrents no gasten bateria: el fons es queda quiet
  x.setTransform(f.dpr, 0, 0, f.dpr, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  const qx = (gRand() - .5) * f.sh, qy = (gRand() - .5) * f.sh, z = .3 + .05 * f.dpr, w = Math.min(O_MAX, Math.round(W * z)), h = Math.min(O_MAX, Math.round(H * z));   // el cel és suau: amb pocs píxels n'hi ha prou
  const sk = oDraw('sky', w, h, { T: t + f.seed, E: (.5 - cy / H) * H / W, X: f.warp + f.seed, G: rb ? 1 : 0, K: f.sky, A: col, C: fMix(col, oRgb((best * 47 + 210) % 360, 80, 60), .55) });
  if (sk) { x.imageSmoothingQuality = 'high'; x.drawImage(sk, 0, O_MAX - h, w, h, -14 + qx * .5, -14 + qy * .5, W + 28, H + 28); }
  else { const g = x.createRadialGradient(cx, cy, 0, cx, cy, H * .6); g.addColorStop(0, fCss(fMix([.02, .02, .05], col, .5 * f.sky))); g.addColorStop(1, '#05060d'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.translate(cx + qx, cy + qy); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  // Estels i línies de velocitat, en tres passades segons la distància
  const F = W * .62, L = .02 + Math.abs(v) * .075; [[0, .34, 1.9, .95], [.34, .67, 1.25, .7], [.67, 1.1, .8, .45]].forEach(([a, b, lw, al], j) => {
    x.beginPath(); for (const s of f.st) { if (j === 0) { s.z -= v * dt * .62; if (s.z < .05) { s.z += 1; } else if (s.z > 1.07) s.z -= 1; } if (s.z < a || s.z >= b) continue; const X = s.x * F / s.z, Y = s.y * F / s.z; if (Math.abs(X) > W || Math.abs(Y) > H) continue; const z2 = s.z + L * Math.max(.25, s.z); x.moveTo(X, Y); x.lineTo(s.x * F / z2 + .1, s.y * F / z2); }
    x.lineWidth = lw; x.strokeStyle = fCss(j === 1 ? fMix(col, [1, 1, 1], .35) : [1, 1, 1], al * (pre ? .5 + .5 * u : .3 + .7 * Math.exp(-ts * 2)) * (1 - hush * .5)); x.stroke(); });
  // Planetes
  if (f.planets.length) { x.globalCompositeOperation = 'source-over'; f.planets.forEach((p, k) => { const a = pre ? fSm(p.d, p.d + .2, u) * (1 - hush * .6) : best >= 7 ? 1 : Math.max(0, 1 - ts * 1.4); if (a <= 0) return; const s = oStill(p.i, 192); if (!s) return; const e = O_EXT[gTi(p.i)], z = p.s * e * (.8 + .2 * a) * (pre ? 1 : 1 + .25 * (1 - Math.exp(-ts * 2))), m = pre ? 1 : 1 + .16 * (1 - Math.exp(-ts * 2)); x.globalAlpha = a * .9; x.drawImage(s, p.x * W * m + Math.sin(t * .4 + p.p) * 6 - z / 2, p.y * H * m + Math.cos(t * .33 + p.p) * 6 - z / 2, z, z); }); x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; }
  const R0 = Math.min(W, H) * .185, br = 1 + .018 * Math.sin(t * 5) * (1 + u); f.R = R0 * br * (pre ? 1 - .2 * hush : 1);
  // Cercle amb l'estrella de set puntes: es dibuixa sol, gira i es tanca abans de l'esclat
  if (pre || best >= 6) {
    const d = pre ? fSm(.01, .3, u) : 1, o = pre ? (.16 + .6 * d) * (1 - hush * .3) : (.5 + .3 * Math.sin(t)) * (best - 4) / 6 * Math.min(1, ts), S = W * .41 * (pre ? (1.12 - .12 * d) * (1 - .42 * hush) : 1.02 + .5 * Math.exp(-ts * 3)), lc = fMix(col, [1, 1, 1], .25);
    x.save(); x.strokeStyle = fCss(lc, o); x.lineWidth = 1.3; x.rotate(t * .12); x.beginPath(); x.arc(0, 0, S, -1.57, -1.57 + 6.2832 * d); x.stroke(); x.lineWidth = 4; x.setLineDash([1.2, S * 6.2832 / 84 - 1.2]); x.lineCap = 'butt'; x.beginPath(); x.arc(0, 0, S * 1.045, 0, 6.2832 * d); x.stroke(); x.setLineDash([]);
    x.rotate(-t * .3); x.lineWidth = 1.5; const P = S * .985, len = 7 * 2 * P * Math.sin(3 * Math.PI / 7); x.setLineDash([len * d, len]); fPoly(x, 7, 3, P, 0); x.stroke(); x.setLineDash([]); x.lineWidth = 1; x.beginPath(); x.arc(0, 0, S * .69, 0, 6.2832 * d); x.stroke();
    for (let k = 0; k < 7; k++) { const a = k * 6.2832 / 7 - 1.5708; if (k / 7 < d) fGlow(x, lc, Math.cos(a) * P, Math.sin(a) * P, 9 + 3 * Math.sin(t * 3 + k), o * 1.1); } x.restore();
  }
  if (pre) {
    // Energia que hi entra: es veu més ràpida com més a prop del final
    for (let k = 0; k < 26; k++) { const p = (t * (.35 + u * .75) + k * .618) % 1, a = h1_(k + Math.floor(t * (.35 + u * .75) + k * .618) * 7.3) * 6.283 + p * 1.7, r = W * .62 * (1 - p) ** 1.5 + R0 * .8, q = Math.min(1, p * 4) * (1 - hush); fGlow(x, col, Math.cos(a) * r, Math.sin(a) * r, 3 + 5 * p, q * .8); }
    // Una llum per tirada: arriba com un meteor i queda girant al voltant
    if (f.items.length > 1) f.items.forEach((it, k) => { const q = (t - it.at) / .55; if (q < 0) return; const lastOne = k === f.items.length - 1, c = lastOne ? col : T_COL[it.ti], a = k * 6.2832 / f.items.length + t * .55 + hush * 3, S = W * .305 * (1 - hush * .55), tx = Math.cos(a) * S, ty = Math.sin(a) * S;
      if (q < 1) { const e = 1 - (1 - q) ** 3, X = it.x + (tx - it.x) * e, Y = it.y + (ty - it.y) * e, b = Math.max(0, e - .22), X2 = it.x + (tx - it.x) * b, Y2 = it.y + (ty - it.y) * b, g = x.createLinearGradient(X2, Y2, X, Y); g.addColorStop(0, fCss(c, 0)); g.addColorStop(1, fCss(fMix(c, [1, 1, 1], .5), .95)); x.strokeStyle = g; x.lineWidth = 3.2; x.beginPath(); x.moveTo(X2, Y2); x.lineTo(X, Y); x.stroke(); fGlow(x, c, X, Y, 17, 1); }
      else { if (!it.hit) { it.hit = 1; fRing(f, c, .7, 2); fSpark(f, 8, c, W * .5, .5); f.sh = Math.max(f.sh, 1.5 + it.ti * .7); } x.strokeStyle = fCss(c, .45); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, S, a - .3, a); x.stroke(); fGlow(x, c, tx, ty, 13, 1); } });
    // La closca
    fGlow(x, col, 0, 0, f.R * (2.1 + f.k * 1.1), (.35 + .4 * f.k) * (1 - hush * .4));
    const e = 1.75, px = Math.min(620, Math.round(R0 * 2 * e * f.dpr)), born = fSm(0, .1, u), s = oDraw('shell', px, px, { T: t * 1.2, E: e, X: f.seed, G: 0, K: Math.min(1, f.k * (.62 + .38 * u) + hush * .3), A: col, B: fMix(col, [1, 1, 1], .4), C: col, D: fMix(col, [0, 0, 0], .8) }), z = f.R * 2 * e * (.75 + .25 * born), jx = (gRand() - .5) * u * u * (2 + best * .55), jy = (gRand() - .5) * u * u * (2 + best * .55);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = born; if (s) x.drawImage(s, 0, O_MAX - px, px, px, jx - z / 2, jy - z / 2, z, z); else { x.fillStyle = '#17151a'; x.beginPath(); x.arc(jx, jy, f.R, 0, 6.2832); x.fill(); x.strokeStyle = fCss(col); x.lineWidth = 2; x.stroke(); } x.globalAlpha = 1; x.globalCompositeOperation = 'lighter';
    if (hush > 0 && best >= 3) { const a = Math.sin(Math.PI * Math.min(1, hush * 1.02)); x.fillStyle = fCss(fMix(col, [1, 1, 1], .6), a * .9); x.beginPath(); x.ellipse(0, 0, W * .62 * hush, 1.6 + best * .22, 0, 0, 6.2832); x.fill(); if (best >= 7) { x.beginPath(); x.ellipse(0, 0, 1.6 + best * .2, H * .55 * hush, 0, 0, 6.2832); x.fill(); } }
  } else fxAfter(f, x, ts, dt, col);
  // Ones, trossos i espurnes
  f.rings = f.rings.filter(r => (r.t += dt) + r.r < 1.15); f.rings.forEach(r => { const q = r.t + r.r; if (q < 0) return; const e = 1 - Math.exp(-q * 3.4 * Math.max(.7, r.v * .6)), a = (1 - q / 1.15) ** 2; x.strokeStyle = fCss(r.col, a); x.lineWidth = r.w * (1 - e) + .8; x.beginPath(); x.arc(0, 0, R0 + W * .55 * r.v * e, 0, 6.2832); x.stroke(); x.strokeStyle = fCss(r.col, a * .18); x.lineWidth = r.w * 7 * (1 - e * .5); x.stroke(); });
  f.bits = f.bits.filter(b => (b.t += dt) < b.l); f.bits.forEach(b => { const d = Math.exp(-dt * 2.6); b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt; const a = 1 - b.t / b.l; x.strokeStyle = fCss(fMix(b.col, [1, 1, 1], a * .7), a); x.lineWidth = b.w; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx * .035 - .1, b.y - b.vy * .035); x.stroke(); });
  if (f.parts.length) { x.globalCompositeOperation = 'source-over'; f.parts = f.parts.filter(p => (p.t += dt) < p.l); f.parts.forEach(p => { const d = Math.exp(-dt * 1.5); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.f += p.vf * dt; const fl = Math.cos(p.f), a = Math.min(1, (1 - p.t / p.l) * 2.2), hot = Math.exp(-p.t * 3);
    x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(p.z, p.z * (.2 + .8 * Math.abs(fl))); x.globalAlpha = a; x.beginPath(); p.q.forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); const s = .07 + .22 * Math.max(0, fl) * p.s; x.fillStyle = fCss(fMix([s, s, s * 1.12], col, hot * .5)); x.fill(); x.lineWidth = 1.4; x.strokeStyle = fCss(fMix(col, [1, 1, 1], .5), .35 + .6 * hot); x.stroke(); x.restore(); }); x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; }
  if (!pre && ts < .7) { x.setTransform(f.dpr, 0, 0, f.dpr, 0, 0); x.fillStyle = fCss(fMix([1, 1, 1], T_COL[best], Math.min(1, ts * 3)), (1 - ts / .7) ** 2.4 * (best < 3 ? .55 : best < 6 ? .8 : 1)); x.fillRect(0, 0, W, H); }
}
// Després de l'esclat, cada categoria té la seva posada en escena
function fxAfter(f, x, ts, dt, col) {
  const { W, H, best: b } = f, oy = f.oy || 0, t = f.t, inn = Math.min(1, ts * 1.4), wh = [1, 1, 1]; if (b < 3) return;
  x.save(); x.translate(0, oy * fSm(0, 1, (ts - (f.hold || 0)) / .8));
  const beam = (a, w, l, al, c) => { const g = x.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); g.addColorStop(0, fCss(c, al)); g.addColorStop(1, fCss(c, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * l, Math.sin(a - w) * l); x.lineTo(Math.cos(a + w) * l, Math.sin(a + w) * l); x.fill(); };
  const nb = b >= 6 ? 14 : 7; for (let k = 0; k < nb; k++) beam(k * 6.2832 / nb + t * .07 * (k % 2 ? 1 : -1) + k * k, .05 + .03 * Math.sin(t * .8 + k), H * .62, (.05 + b * .018) * inn * (.6 + .4 * Math.sin(t * .9 + k * 2)), b === 9 ? fHue(k * 26 + t * 40) : col);
  if (b >= 6) { const a = inn * (.12 + .03 * b) * (.85 + .15 * Math.sin(t * 2)), w = W * (.10 + .02 * b), g = x.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, fCss(col, 0)); g.addColorStop(.5, fCss(fMix(col, wh, .5), a)); g.addColorStop(1, fCss(col, 0)); x.fillStyle = g; x.fillRect(-w, -H, w * 2, H * 2); }
  if (b >= 7) for (let k = 0; k < 3; k++) { x.save(); x.rotate(-.35 + k * .5 + t * .03); x.scale(1, .3); x.strokeStyle = fCss(b === 9 ? fHue(k * 120 + t * 50) : fMix(col, wh, .3), .3 * inn); x.lineWidth = 1.4; const r = W * (.5 + k * .1); x.beginPath(); x.arc(0, 0, r, 0, 6.2832); x.stroke(); const a = t * (.7 - k * .12) + k * 2; x.restore(); const c = Math.cos(a) * r, s = Math.sin(a) * r * .3, q = -.35 + k * .5 + t * .03; fGlow(x, col, c * Math.cos(q) - s * Math.sin(q), c * Math.sin(q) + s * Math.cos(q), 12, inn); }
  x.restore();
  // Partícules: brases que pugen (3, 5), pluja d'or (4), pètals de llum (6), pols d'estels (7+)
  const up = b === 3 || b === 5, n = [0, 0, 0, 16, 34, 34, 30, 36, 44, 56][b]; for (let k = 0; k < n; k++) { const r = (k * .618) % 1, s = .05 + .07 * ((k * .37) % 1), p = (t * s + r) % 1, X = (((k * .7548) % 1) - .5) * W * 1.05 + Math.sin(t * .8 + k) * 14, Y = up ? H * (.6 - p * 1.15) : H * (p * 1.15 - .6), a = Math.sin(p * 3.14) * inn, c = b === 9 ? fHue(k * 37 + t * 30) : k % 3 ? col : wh;
    if (b === 4 || b === 6) { x.save(); x.translate(X, Y); x.rotate(t * (1 + r) + k); x.scale(1, .25 + .75 * Math.abs(Math.sin(t * 2.2 + k))); x.fillStyle = fCss(fMix(c, wh, .25), a * .85); const z = 3 + 4 * r; x.beginPath(); x.moveTo(0, -z); x.quadraticCurveTo(z, 0, 0, z); x.quadraticCurveTo(-z * (b === 6 ? 1 : .4), 0, 0, -z); x.fill(); x.restore(); } else fGlow(x, c, X, Y, 4 + 7 * r, a * (.55 + .45 * Math.sin(t * 4 + k * 2))); }
  if (b >= 8 && Math.floor(ts / 2.2) !== f.pul) { f.pul = Math.floor(ts / 2.2); if (ts > 1) f.rings.push({ t: 0, r: 0, v: 1.5, w: 2.5, col: b === 9 ? fHue(ts * 90) : col }); }
}
let gW = null;
// Cinemàtica: una closca fosca s'esquerda i puja de color categoria a categoria, es fa el silenci i es trenca. El que dura depèn de la millor.
const W_T = [1.7, 1.8, 2.1, 2.7, 3.1, 3.5, 4.1, 4.7, 5.4, 6.2];
function gWishStart(res) {
  const n = res.length, best = Math.max(...res.map(r => gTi(r.i))), T = W_T[best] + (n > 1 ? 1 : 0);
  gW = { res: res.slice().sort((a, b) => gTi(a.i) - gTi(b.i) || a.i - b.i), k: 0, n, ready: 0, timers: [] };
  clearTimeout(gT); oWarm(['sky', 'shell', ...new Set(res.map(r => ORB_L[r.i][0]))]); if (gCalm()) return gWishCards();
  const W = innerWidth, H = innerHeight, items = gW.res.map((r, k) => { const a = gRand() * 6.283; return { ti: gTi(r.i), at: .25 + k * (T * .46) / n, x: Math.cos(a) * W * .8, y: Math.sin(a) * H * .62 }; });   // la millor arriba l'última
  fxStop(); const f = fxNew(best, T, items);
  gSheet(`<div class="gwish g2"><button class="wskip" onclick="gWishSkip()">Saltar ${ic('next')}</button></div>`, 'wish');
  document.querySelector('#gsheet .gwish').prepend(f.cv); fxGo();
  gT = setTimeout(gWishCards, T * 1000);
  // El color puja per les categories; cada graó, un batec
  for (let j = 1; j <= best; j++) gW.timers.push(setTimeout(() => { if (FX !== f) return; f.lvl = j; fRing(f, j === 9 ? [1, 1, 1] : T_COL[j], .8 + j * .12, 2 + j * .4); fSpark(f, 6 + j * 4, T_COL[j], W * (.5 + j * .06), .6); f.sh = Math.max(f.sh, 1 + j * 1.1); }, T * (.1 + .68 * j / best) * 1000));
}
function gWishSkip() { clearTimeout(gT); gTimersOff(); if (gW && gW.n > 1) gWishSummary(); else gWishCards(); }
// Després de la cinemàtica: al ×10 es veuen tots els resultats de cop; a la tirada ×1, l'esfera sola
function gWishCards() { if (!gW) return; clearTimeout(gT); gTimersOff(); gW.k = 0; if (gW.n > 1) gWishSummary(); else gCard(); }
// Passa el llenç de la cinemàtica al full nou (sense tall) i el fa esclatar
function gFxKeep() { const s = document.getElementById('gsheet'), f = FX; if (!f || !s) return null; s.prepend(f.cv); fxBoom(); return f; }
// L'esfera surt del lloc on s'ha trencat la closca i després puja al seu lloc
function gRise(el, f, hold) {
  if (!el || gCalm()) return; const r = el.getBoundingClientRect(), dy = f ? f.cy - (r.top + r.height / 2) : 0; if (f) { f.oy = -dy; f.hold = hold; }
  const T = 700 + hold * 1000, h = hold * 1000 / T; el.animate([{ transform: `translateY(${dy}px) scale(.55)`, opacity: 0, easing: 'cubic-bezier(.1,.7,.2,1)' }, { transform: `translateY(${dy}px) scale(1.04)`, opacity: 1, offset: Math.max(.25, h * .7), easing: 'ease-in-out' }, { transform: `translateY(${dy}px) scale(1.04)`, opacity: 1, offset: Math.max(.26, h), easing: 'cubic-bezier(.45,0,.15,1)' }, { transform: 'none', opacity: 1 }], { duration: T, fill: 'backwards' });
}
// Una esfera de la tirada, a pantalla completa
function gCard() {
  const r = gW.res[gW.k], i = r.i, t = gTier(i), ti = gTi(i), g = gs(), hold = [.15, .15, .25, .45, .55, .65, .9, 1.05, 1.25, 1.6][ti], sz = Math.round(Math.min(ti < 3 ? 168 : 184, innerWidth * .5)), old = FX;
  const s = gSheet(`<div class="gbox" style="--tc:${t[2]}">
      <div class="gstage g2"><div class="gorb2">${orbHtml(i, sz, 'live')}</div></div>
      <div class="gres"><span class="gtier">${t[0]}</span><h3>${esc(GORBS[i])}</h3>
        <p class="godds">1 entre ${gFmt(gOdds(i))}</p>
        <p class="gnew">${r.isNew ? 'Esfera nova!' : `Repetida · ×${g.own[i]}`}</p>
        <div class="row"><button onclick="gEquip(${i});gClose()">${ic('check')}Posar-la</button><button onclick="gClose()">Tancar</button></div>
        <div class="row" style="margin-top:8px"><button class="small" onclick="gachaPull()" ${gCan() ? '' : 'disabled'}>Tirar ×1</button><button class="small" onclick="gachaPull10()" ${gCan10() ? '' : 'disabled'}>Tirar ×10</button></div></div></div>`,
    `orbcard g2 t-${t[0].replace(' ', '')} tier${ti}`, `--gh:${oHue(i)};--ga:${old ? 0 : [0, 0, .1, .22, .3, .4, .5, .58, .66, .7][ti]};--hd:${gCalm() ? 0 : hold}s`);
  const f = gFxKeep(); gRise(s.querySelector('.gorb2'), f, hold); fxGo();
  requestAnimationFrame(() => requestAnimationFrame(() => { const s = document.getElementById('gsheet'); if (s) s.classList.add('open'); }));
}
// Resum de la tirada: la millor, gran i viva a dalt; la resta entren de menys a més rares
function gWishSummary() {
  clearTimeout(gT); if (!gW) return;
  const rs = gW.res.slice().sort((a, b) => gTi(b.i) - gTi(a.i) || b.i - a.i), [top, ...rest] = rs, best = gTi(top.i), tt = gTier(top.i), hold = [.1, .1, .2, .35, .45, .55, .75, .9, 1.1, 1.4][best];
  const s = gSheet(`<div class="gsum g2" style="--tc:${tt[2]}">
    <button class="gtop" onclick="gTapSum(${top.i})" aria-label="${esc(GORBS[top.i])}"><span class="gorb2">${orbHtml(top.i, 112, 'live')}</span><span class="gtn"><small>${tt[0]}</small><b>${esc(GORBS[top.i])}</b>${top.isNew ? '<em>NOVA</em>' : ''}</span></button>
    <div class="gsgrid">${rest.map((r, k) => { const t = gTier(r.i); return `<button class="gsc ${gTi(r.i) >= 6 ? 'hi' : ''}" style="--tc:${t[2]};--d:${(gCalm() ? 0 : hold + .35 + (rest.length - 1 - k) * .06).toFixed(2)}s" onclick="gTapSum(${r.i})" aria-label="${esc(GORBS[r.i])}">${orbHtml(r.i, 50, 'still')}<b>${esc(GORBS[r.i])}</b><small>${t[0]}</small>${r.isNew ? '<em>NOVA</em>' : ''}</button>`; }).join('')}</div>
    <div class="gsend">${gLuckBar()}
    <p class="muted gsnote">Toca una esfera per posar-la al perfil</p>
    <div class="row"><button onclick="gClose()">Tancar</button><button onclick="gachaPull()" ${gCan() ? '' : 'disabled'}>Tirar ×1</button><button class="primary" onclick="gachaPull10()" ${gCan10() ? '' : 'disabled'}>Tirar ×10</button></div></div></div>`,
    'sum g2', `--gh:${oHue(top.i)};--ga:${FX ? 0 : [0, 0, .08, .16, .22, .3, .38, .44, .5, .55][best]};--hd:${gCalm() ? 0 : hold}s`);
  const f = gFxKeep(); gRise(s.querySelector('.gtop .gorb2'), f, hold); fxGo();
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
    <button class="gpet" aria-pressed="${!g.petsOff}" onclick="petsTog()"><span>Passegen per l'app</span><i></i></button>
    ${g.eq >= 0 ? `<p class="geq">${orbHtml(g.eq, 26, 'still')}<span>Al perfil: <b>${esc(GORBS[g.eq])}</b></span> <button class="small" onclick="gEquip(${g.eq});gachaColl()">Treure</button></p>` : ''}
    <div class="glist ogrid">${groups}${gHistHtml()}</div></div>`);
}
// ---------- Bèsties: les esferes que tens passegen per l'app. Cada esfera és el cor d'un animal que camina per les vores de les targetes ----------
// La que portes al perfil et segueix de pestanya en pestanya; les altres són escampades, algunes amagades darrere d'una targeta.
// Dibuix: tot en un llenç per bèstia, amb l'origen als peus i mirant a la dreta. k: tipus de cos; la resta, trets.
const BEAST = {
  gat: { ear: 'cat', tail: 'thin' }, conill: { ear: 'long', tail: 'puff' }, guineu: { ear: 'fox', tail: 'fox' }, cabra: { ear: 'side', tail: 'puff', horn: 'curl', leg: 1.05 }, llop: { ear: 'fox', tail: 'fox', mane: 5 },
  tigre: { ear: 'round', tail: 'thin', big: 1.08, stripe: 1 }, cervol: { ear: 'side', tail: 'puff', horn: 'ant', leg: 1.25 }, lleo: { ear: 'round', tail: 'tuft', mane: 9, big: 1.12 }, toro: { ear: 'side', tail: 'tuft', horn: 'bull', big: 1.15 },
  cavall: { ear: 'cat', tail: 'flow', mane: 7, leg: 1.25 }, unicorn: { ear: 'cat', tail: 'flow', mane: 7, horn: 'uni', leg: 1.25 }, pegas: { ear: 'cat', tail: 'flow', mane: 7, wing: 1, leg: 1.25 }, kirin: { ear: 'side', tail: 'flow', mane: 8, horn: 'ant', leg: 1.2, big: 1.08 },
  grifo: { ear: 'fox', tail: 'tuft', wing: 1, beak: 1, big: 1.12 }, corb: { k: 'bird' }, fenix: { k: 'bird', plume: 1, big: 1.2 }, drac: { k: 'drac', big: 1.2 } };
const BEAST_N = { 'Fènix': 'fenix', 'Drac': 'drac', 'Kraken': 'drac', 'Unicorn': 'unicorn', 'Hidra': 'drac', 'Grifó': 'grifo', 'Leviatan': 'drac', 'Behemot': 'toro', 'Pegàs': 'pegas', 'Quimera': 'lleo', 'Basilisc': 'drac', 'Salamandra': 'drac', 'Cèrber': 'llop', 'Roc': 'fenix', 'Minotaure': 'toro', 'Colós': 'lleo', 'Arcàngel': 'pegas' };
const BEAST_T = [['gat', 'conill'], ['conill', 'gat', 'guineu'], ['guineu', 'cabra', 'gat', 'corb'], ['llop', 'cabra', 'corb', 'tigre'], ['cervol', 'tigre', 'llop', 'cavall'], ['lleo', 'unicorn', 'pegas'], ['kirin', 'grifo', 'pegas', 'fenix'], ['fenix', 'kirin', 'grifo', 'drac'], ['drac', 'fenix'], ['drac']];
const beastOf = i => { const l = BEAST_T[gTi(i)]; return BEAST[BEAST_N[GORBS[i]] || l[i % l.length]]; };
const PW = 200, PH = 140, PX = 100, PY = 116;   // mida del llenç i lloc dels peus
let pets = [], pQ = 0, pT = 0, pLast = 0;
function petCol(i) {
  const [, h, h2, s, l] = ORB_L[i], L = Math.max(54, Math.min(74, l + 12)), c = (a, b, d) => fCss(oRgb(a, b, d));
  return { a: c(h, s, L), d: c(h, s, L * .62), l: c(h + 10, s, Math.min(92, L + 18)), b: c(h2, Math.min(100, s + 12), Math.max(62, Math.min(84, L + 8))), g: oRgb(h, Math.min(100, s + 15), 66), g2: oRgb(h2, Math.min(100, s + 15), 72) };
}
// Eines de dibuix: cada forma es pinta dos cops, primer el contorn fosc de tota la bèstia i després el color
function petPen(x, line) {
  const f = (col, path) => { x.beginPath(); path(); if (line) { x.strokeStyle = '#120e0c'; x.lineWidth = 2.6; x.stroke(); } else { x.fillStyle = col; x.fill(); } };
  return { f, el: (col, cx, cy, a, b, r = 0) => f(col, () => x.ellipse(cx, cy, a, b, r, 0, 6.2832)),
    ln: (col, w, p) => { x.beginPath(); p.forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](q[0], q[1])); x.lineWidth = line ? w + 2.6 : w; x.strokeStyle = line ? '#120e0c' : col; x.stroke(); },
    tri: (col, p) => f(col, () => { p.forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); }),
    // Cinta que s'aprima seguint uns punts (cues, colls i cossos llargs)
    rib: (col, p, w) => f(col, () => { const L = [], R = []; p.forEach((q, k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, r = w(k / (p.length - 1)); L.push([q[0] - dy / n * r, q[1] + dx / n * r]); R.push([q[0] + dy / n * r, q[1] - dx / n * r]); }); L.concat(R.reverse()).forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); }) };
}
// Ala oberta (o: 0 plegada, 1 oberta) amb plomes en ventall
function petWing(n, col, tip, px, py, o, fl, z = 1) {
  for (let k = 5; k >= 0; k--) { const a = -2.75 + k * .2 * (.4 + o * .6) + (o ? fl : 0) * (1 - k * .06), len = (13 + o * 19 - k * (1 + o * 2)) * z, tx = px + Math.cos(a) * len, ty = py + Math.sin(a) * len, nx = -Math.sin(a) * 3.4 * z, ny = Math.cos(a) * 3.4 * z, mx = px + Math.cos(a) * len * .55, my = py + Math.sin(a) * len * .55;
    n.f(k % 2 ? col : tip, () => { n.x.moveTo(px, py); n.x.quadraticCurveTo(mx + nx, my + ny, tx, ty); n.x.quadraticCurveTo(mx - nx, my - ny, px, py); }); }
}
function petHead(n, B, C, hx, hy, p) {
  const { x } = n, sl = p.low > .5;
  if (B.ear === 'long') { [-3.5, .5].forEach((e, k) => n.el(k ? C.a : C.d, hx + e - 2, hy - 11 + (sl ? 4 : 0), 2.3, 8, -.28 + Math.sin(p.t * 1.3 + k) * .06 - (sl ? .7 : 0))); }
  else if (B.ear === 'round') { n.el(C.d, hx - 5, hy - 6, 3, 3); n.el(C.a, hx + 1, hy - 7, 3, 3); }
  else if (B.ear === 'side') n.el(C.d, hx - 7, hy - 3.4, 4.4, 2, .35 + Math.sin(p.t * 1.1) * .1);
  else { const h = B.ear === 'fox' ? 10 : 8; n.tri(C.d, [[hx - 6.5, hy - 2], [hx - 6, hy - 4 - h], [hx - 1, hy - 5]]); n.tri(C.a, [[hx - 2, hy - 4], [hx + 1.4, hy - 5 - h], [hx + 4, hy - 3.4]]); }
  if (B.horn === 'ant') [[-1, C.d], [2, C.b]].forEach(([o, c]) => { const q = (a, b) => [hx + o + a, hy - 5 + b]; n.ln(c, 1.9, [q(0, 0), q(-3, -7), q(-1, -13), q(-4, -19)]); n.ln(c, 1.5, [q(-3, -7), q(-8, -10), q(-9, -14)]); n.ln(c, 1.5, [q(-1, -13), q(4, -16)]); });
  if (B.horn === 'curl') n.f(C.b, () => { x.moveTo(hx, hy - 5); x.quadraticCurveTo(hx - 2, hy - 17, hx - 12, hy - 14); x.quadraticCurveTo(hx - 15, hy - 9, hx - 10, hy - 6); x.quadraticCurveTo(hx - 11, hy - 10, hx - 7, hy - 10); x.quadraticCurveTo(hx - 4, hy - 9, hx - 4, hy - 4); });
  if (B.horn === 'bull') [[-3, C.d], [2, C.l]].forEach(([o, c]) => n.f(c, () => { x.moveTo(hx + o - 2, hy - 4); x.quadraticCurveTo(hx + o + 3, hy - 8, hx + o + 5, hy - 14); x.quadraticCurveTo(hx + o + 9, hy - 6, hx + o + 2, hy - 3); }));
  if (B.horn === 'uni') n.tri(C.l, [[hx, hy - 5], [hx + 9, hy - 21], [hx + 4, hy - 4]]);
  n.el(C.a, hx, hy, 7, 6.4);
  if (B.beak) n.f('#f2c14e', () => { x.moveTo(hx + 4, hy - 4); x.quadraticCurveTo(hx + 13, hy - 3, hx + 11.5, hy + 4); x.quadraticCurveTo(hx + 9, hy + 1, hx + 4, hy + 3); });
  else { const m = B.leg > 1.1 || B.horn === 'bull' ? 6 : B.ear === 'fox' ? 5 : 3; n.el(C.a, hx + 3 + m * .7, hy + 2.2, m, 3.2, .22); if (!n.line) { n.el(C.l, hx + 3.4 + m * .7, hy + 3.3, m * .75, 1.7, .22); n.el('#120e0c', hx + 2.6 + m * 1.62, hy + 1.6, 1.3, 1.1); } }
  if (!n.line) petEye(x, C, hx + 2.6, hy - 1.2, p);
}
function petEye(x, C, ex, ey, p) {
  x.lineWidth = 1.4; x.strokeStyle = '#120e0c';
  if (p.low > .5 || p.blink > 0) { x.beginPath(); x.moveTo(ex - 2.2, ey); x.quadraticCurveTo(ex, ey + 1.6, ex + 2.2, ey); x.stroke(); return; }
  if (p.joy > 0) { x.beginPath(); x.moveTo(ex - 2.2, ey + 1); x.quadraticCurveTo(ex, ey - 2.4, ex + 2.2, ey + 1); x.stroke(); return; }
  if (p.T >= 4) fGlow(x, C.g2, ex, ey, 6, .8);
  x.fillStyle = '#120e0c'; x.beginPath(); x.ellipse(ex, ey, 2.1, 2.5, 0, 0, 6.3); x.fill(); x.fillStyle = p.T >= 4 ? fCss(fMix(C.g2, [1, 1, 1], .6)) : '#fff'; x.beginPath(); x.arc(ex + .5, ey - .6, p.T >= 4 ? 1.35 : .95, 0, 6.3); x.fill();
  if (p.T >= 3) { x.fillStyle = C.d; x.beginPath(); x.moveTo(ex - 3.6, ey - 3.6); x.lineTo(ex + 3.4, ey - 3.6); x.lineTo(ex + 3.2, ey - .5); x.lineTo(ex - 3, ey - 2.4); x.closePath(); x.fill(); }   // mirada ferotge
}
// Flama: tires que ondulen (crineres i cues de les bèsties rares)
const petFlame = (n, c, bx, by, a, len, w, t) => n.f(c, () => { const s = Math.sin(t) * .28, tx = bx + Math.cos(a + s) * len, ty = by + Math.sin(a + s) * len, nx = -Math.sin(a) * w, ny = Math.cos(a) * w; n.x.moveTo(bx + nx, by + ny); n.x.quadraticCurveTo(bx + Math.cos(a) * len * .5 + nx * 1.4, by + Math.sin(a) * len * .5 + ny * 1.4, tx, ty); n.x.quadraticCurveTo(bx + Math.cos(a) * len * .5 - nx, by + Math.sin(a) * len * .5 - ny, bx - nx, by - ny); });
function petOrb(x, p, ox, oy, r) {
  const e = O_EXT[p.T], s = oStill(p.i, 96), w = r * 2 * e; fGlow(x, p.C.g, ox, oy, r * (1.7 + p.T * .09), .3 + p.T * .05 + Math.sin(p.t * 2) * .06);
  if (s) x.drawImage(s, ox - w / 2, oy - w / 2, w, w); else { if (s === undefined) p.wait = 1; x.fillStyle = p.C.l; x.beginPath(); x.arc(ox, oy, r, 0, 6.3); x.fill(); }
}
function petQuad(x, p) {
  const B = p.B, C = p.C, t = p.t, lg = (B.leg || 1) * 13, dn = p.low * (lg - 3), g = p.gait, by = -lg - 6 + dn + Math.sin(p.ph * 2) * .8 * g + Math.sin(t * 2) * .35, up = p.rear, legs = [[-10, 0, 1], [8, .5, 1], [-13, .5, 0], [11, 0, 0]];
  for (const line of [1, 0]) {
    const n = petPen(x, line); n.x = x; n.line = line; x.lineJoin = x.lineCap = 'round';
    const leg = ([lx, o, far]) => { const a = p.ph + o * 6.2832, sw = Math.sin(a) * 6 * g, li = Math.max(0, Math.cos(a)) * 4 * g, fr = lx > 0, fy = (fr ? up * -11 : 0) - li, hy = by + 3 - (fr ? up * 7 : 0), fx = lx + sw + (fr ? up * 7 : 0) + p.low * (fr ? 7 : 4), kx = (lx + fx) / 2 + (fr ? 1.4 : -2.4), ky = (hy + fy) / 2;
      n.ln(far ? C.d : C.a, 4.6, [[lx, hy], [kx, ky]]); n.ln(far ? C.d : C.a, 3.4, [[kx, ky], [fx, fy - 1.6]]); n.ln(far ? C.d : C.b, 3.6, [[fx, fy - 1.6], [fx + 1.6, fy - 1.6]]); };
    if (B.wing) petWing(n, C.d, C.d, 0, by - 8 - up * 4, p.wing, Math.sin(p.fl) * .55 + .12);
    legs.slice(0, 2).forEach(leg);
    // Cua
    const tx = -15, ty = by - 3, q = m => [...Array(9)].map((_, k) => { const u = k / 8, w = Math.sin(t * 2.4 - u * 2.6) * 3.4 * u; return [tx - u * m * (B.tail === 'thin' || B.tail === 'tuft' ? .72 : 1), ty - Math.sin(u * 2.2) * m * (B.tail === 'flow' ? -.25 : .62) * (1 - p.low * .8) + w]; });
    if (B.tail === 'puff') n.el(C.l, tx - 1, ty - 1, 4, 3.8);
    else if (p.T >= 5 && B.tail === 'flow') for (let k = 0; k < 4; k++) petFlame(n, [C.d, C.b, C.a, C.l][k], tx + 1, ty, 2.5 + k * .16 - .1 * k * g, 25 - k * 5, 4 - k * .7, t * 3 + k);
    else if (B.tail === 'fox') { n.rib(C.a, q(22), u => 1.8 + Math.sin(Math.min(1, u * 1.08) * 3.1) * 4.6); if (!line) n.rib(C.l, q(22).slice(6), u => 3.4 * (1 - u) + .4); }
    else if (B.tail === 'flow') n.rib(C.b, q(20), u => 2 + Math.sin(u * 3) * 2.6);
    else { const l = q(23); n.rib(C.a, l, u => 1.9 - u * .5); if (B.tail === 'tuft') n.el(C.b, l[8][0], l[8][1], 4, 3); }
    // Cos, coll i crinera
    const sx = up * 2, hx = 18 + up * 1 + p.low * 3, hy = by - 13 - (B.leg > 1.1 ? 4 : 0) - up * 7 + p.low * 8 + Math.sin(t * 1.6) * .5 + Math.sin(p.ph * 2 + 1) * .7 * g;
    n.f(C.a, () => { x.moveTo(-17, by - 1); x.quadraticCurveTo(-16, by - 10, -5, by - 9 - up * 2); x.quadraticCurveTo(6, by - 12 - up * 6, 13 + sx, by - 7 - up * 6); x.quadraticCurveTo(17 + sx, by + 2 - up * 5, 10, by + 7 - up * 4); x.quadraticCurveTo(-2, by + 6, -11, by + 7); x.quadraticCurveTo(-17, by + 6, -17, by - 1); });
    if (B.mane) for (let k = 0; k < B.mane; k++) { const u = k / (B.mane - 1), mx = 5 + u * (hx - 7), my = by - 7 - up * 6 + u * (hy - by + 4); petFlame(n, k % 2 ? C.b : C.d, mx, my, -2.5 + u * .5 + (B.ear === 'round' ? 0 : -.2), (p.T >= 4 ? 13 : 9) + (k % 2) * 2, 3.2, t * 3.2 + k * .9); }
    n.rib(C.a, [[9 + sx, by - 3 - up * 6], [(9 + hx) / 2 + 1, (by + hy) / 2 - 1], [hx - 1, hy + 1]], u => 7 - u * 2);
    if (B.ear === 'round' && B.mane) for (let k = 0; k < 9; k++) petFlame(n, k % 2 ? C.b : C.d, hx - 1, hy, 1.6 + k * .42, 13, 3.4, t * 2.6 + k);
    legs.slice(2).forEach(leg);
    if (B.stripe && !line) [-13, -9, 9].forEach(k => n.ln(C.d, 2, [[k, by - 7], [k - 1.5, by - 2]]));
    if (!line) petOrb(x, p, -1, by - 1 - up * 3, 8.6);
    petHead(n, B, C, hx, hy, p);
    if (B.wing) petWing(n, C.b, C.l, 2, by - 8 - up * 4, p.wing, Math.sin(p.fl) * .6);
  }
  p.hx = 22; p.hy = by - 14;
}
function petBird(x, p) {
  const B = p.B, C = p.C, t = p.t, o = p.wing, fly = B.plume ? 7 * (1 - p.low) + Math.sin(t * 1.8) * 1.6 * (1 - p.low) : 0, by = -17 - fly + p.low * 5 - Math.abs(Math.sin(p.ph)) * p.gait * 1.4, up = p.rear, fl = Math.sin(p.fl);
  for (const line of [1, 0]) {
    const n = petPen(x, line); n.x = x; n.line = line; x.lineJoin = x.lineCap = 'round';
    petWing(n, C.d, C.d, -1, by - 5, o, fl * .62 + .3, B.plume ? 1.15 : .85);
    if (B.plume) for (let k = 0; k < 5; k++) { const l = [...Array(10)].map((_, j) => { const u = j / 9; return [-9 - u * (31 - k * 2), by + 2 + (k - 2) * u * 6.5 + Math.sin(t * 2.6 - u * 4 + k * .7) * 3.6 * u + u * u * 7]; }); n.rib([C.d, C.b, C.a, C.b, C.d][k], l, u => 2.4 * (1 - u) + .7); n.el(k % 2 ? C.l : C.b, l[9][0], l[9][1], 3, 2.4); }
    else for (let k = 0; k < 3; k++) n.ln([C.d, C.a, C.d][k], 3.4, [[-8, by + 1], [-19, by + 1 + k * 3 + Math.sin(t * 1.5) * .8]]);
    [-1, 1].forEach(s => { const a = p.ph + (s > 0 ? 3.14 : 0), fx = 1 + s * 2 + Math.sin(a) * 4 * p.gait, fy = B.plume ? by + 14 : -Math.max(0, Math.cos(a)) * 3 * p.gait; n.ln('#f2c14e', 1.8, [[s * 2, by + 6], [fx, fy - 1], [fx + 3.4, fy - 1]]); });
    n.f(C.a, () => { x.moveTo(-12, by + 1); x.quadraticCurveTo(-8, by - 11, 3, by - 11); x.quadraticCurveTo(12, by - 9, 10, by + 1); x.quadraticCurveTo(7, by + 9, -2, by + 8); x.quadraticCurveTo(-9, by + 7, -12, by + 1); });
    const hx = 11 + up * 2, hy = by - 13 - up * 5 + p.low * 5 + Math.sin(p.ph * 2) * p.gait;
    n.rib(C.a, [[5, by - 4], [9, by - 9], [hx - 1, hy]], u => 6.6 - u * 1.6);
    for (let k = 0; k < (B.plume ? 5 : 3); k++) petFlame(n, k % 2 ? C.l : C.b, hx - 2, hy - 3, -2.8 + k * .32, B.plume ? 14 : 7, 2, t * 3 + k);
    n.f('#f2c14e', () => { x.moveTo(hx + 4, hy - 3); x.quadraticCurveTo(hx + 12, hy - 2, hx + 12, hy + 3); x.quadraticCurveTo(hx + 8, hy + 2, hx + 4, hy + 3); }); n.el(C.a, hx, hy, 6.3, 5.8); if (!line) petEye(x, C, hx + 2, hy - .8, p);
    if (!line) petOrb(x, p, 0, by - 1, 8.2);
    petWing(n, C.b, C.l, -1, by - 6, o, fl * .62, B.plume ? 1.2 : .9);
  }
  p.hx = 16; p.hy = by - 14;
}
function petDrac(x, p) {
  const C = p.C, t = p.t, N = 26, fl = (12 + Math.sin(t * 1.4) * 2) * (1 - p.low), up = p.rear, hx = 24 + up * 3, hy = -27 - fl * .7 - up * 9 + p.low * 14 + Math.sin(t * 2.2) * 2;
  const S = [...Array(N)].map((_, k) => { const u = k / (N - 1), a = t * 2.6 + p.ph * .25 - u * 7.2, amp = (2 + u * 9) * (1 - p.low * .75); return [hx - 5 - u * 66, hy + 6 + Math.sin(Math.min(1, u * 2.4) * 1.57) * 8 + Math.sin(a) * amp * Math.min(1, u * 3) - u * 3]; }), W = u => 6.4 * (1 - u) ** .7 + .8, o = S[7];
  for (const line of [1, 0]) {
    const n = petPen(x, line); n.x = x; n.line = line; x.lineJoin = x.lineCap = 'round';
    for (let k = 3; k < N - 2; k += 2) petFlame(n, k % 4 === 1 ? C.b : C.l, S[k][0], S[k][1] - 2, -2.3, 13 - k * .25, 2.6, t * 3 + k * .5);
    for (let k = 0; k < 3; k++) petFlame(n, [C.d, C.b, C.l][k], S[N - 2][0], S[N - 2][1], 2.7 + k * .4, 15, 3, t * 3.4 + k);
    [5, 14].forEach((j, m) => { const q = S[j], w = Math.sin(t * 2.6 + m * 2) * 3; n.ln(C.d, 3.4, [[q[0], q[1] + 2], [q[0] - 3 + w * .4, q[1] + 9], [q[0] + 3 + w, q[1] + 13]]); [-2, 1, 4].forEach(c => n.ln('#f2e6c8', 1.3, [[q[0] + 3 + w, q[1] + 13], [q[0] + 3 + w + c, q[1] + 16.5]])); });
    n.rib(C.a, S, W); if (!line) n.rib(C.l, S.slice(0, 22).map(q => [q[0], q[1] + 2.6]), u => 2.5 * (1 - u) + .4);
    for (let k = 0; k < 7; k++) petFlame(n, k % 2 ? C.b : C.d, hx - 4, hy, 2.2 + k * .3, 15, 3.4, t * 3 + k);
    [[-2, C.d], [1, C.l]].forEach(([m, c]) => { const q = (a, b) => [hx + m + a, hy - 4 + b]; n.ln(c, 2.2, [q(0, 0), q(-5, -6), q(-7, -13), q(-13, -17)]); n.ln(c, 1.7, [q(-5, -6), q(-11, -8)]); });
    const j = p.joy > 0 ? 3.4 : 0; n.el(C.d, hx + 8, hy + 4 + j, 7, 2.4, .1 + j * .08); n.el(C.a, hx, hy, 8, 6.8); n.el(C.a, hx + 9, hy + 1, 7.6, 3.8, .08); n.el(C.l, hx + 14.5, hy - 1.4, 2.4, 1.9);
    [0, 1].forEach(k => { const l = [...Array(8)].map((_, m) => { const u = m / 7; return [hx + 14 - u * 20, hy + 3 + k * 2 + Math.sin(t * 3 - u * 4 + k) * 3 * u + u * (k ? 13 : 7)]; }); n.rib(C.b, l, u => 1 - u * .7); });
    if (!line) { n.tri(C.d, [[hx - 1, hy - 5], [hx + 8, hy - 2.6], [hx + 1, hy - 2.4]]); petEye(x, C, hx + 3.4, hy - 1.2, { ...p, joy: 0 }); petOrb(x, p, o[0], o[1], 8.8); }
  }
  p.hx = 30; p.hy = hy;
}
// Una passada de dibuix: llum, espurnes, la bèstia i l'ona del rugit
function petDraw(p, dt) {
  const cv = p.cv, x = cv.getContext('2d'), k = cv.width / PW, z = (p.B.big || 1) * (.92 + p.T * .028); p.wait = 0;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, PX * k, PY * k);
  x.save(); if (p.hid > .01) { x.beginPath(); x.rect(-PX, -PY, PW, PY); x.clip(); x.translate(0, p.hid * (-p.hy * z - 5)); }
  if (p.T >= 3) { x.globalCompositeOperation = 'lighter'; fGlow(x, p.C.g, 0, -20, 34 + p.T * 2, .1 + p.T * .025); x.globalCompositeOperation = 'source-over'; }
  x.save(); x.scale(p.dir * z, z); ({ bird: petBird, drac: petDrac }[p.B.k] || petQuad)(x, p); x.restore();
  // Espurnes: les rares en deixen anar soles
  if (!gCalm()) { p.em += dt * (p.T < 3 ? 0 : (p.T - 1) * 1.1) * (p.low > .5 ? .3 : 1); while (p.em > 1) { p.em--; p.bits.push({ x: (Math.random() - .5) * 40, y: -8 - Math.random() * 30, vx: -p.dir * 7 * p.gait + (Math.random() - .5) * 5, vy: -9 - Math.random() * 12, t: 0, l: .8 + Math.random() * .8, c: Math.random() < .5 ? p.C.g : p.C.g2, r: 2.5 + Math.random() * 2 }); } }
  x.globalCompositeOperation = 'lighter'; p.bits = p.bits.filter(b => (b.t += dt) < b.l); p.bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .985; fGlow(x, b.c, b.x, b.y, b.r * (1 - b.t / b.l * .5), 1 - b.t / b.l); }); x.globalCompositeOperation = 'source-over';
  if (p.roar > 0) { const u = 1 - p.roar; for (let j = 0; j < 1 + (p.T > 3) + (p.T > 6); j++) { const r = 14 + (u - j * .13) * 50; if (r < 14) continue; x.strokeStyle = fCss(j % 2 ? p.C.g2 : p.C.g, Math.max(0, 1 - u) * .8); x.lineWidth = 2.6 * (1 - u) + .4; x.beginPath(); x.ellipse(0, -22, Math.min(92, r), Math.min(92, r) * .8, 0, 0, 6.3); x.stroke(); } }
  x.restore();
}
// ---- On són i què fan ----
const PET_TABS = ['home', 'session', 'history', 'health', 'plan', 'profile'], pRnd = (a, b) => a + Math.random() * (b - a);
const petsOn = () => !gs().petsOff && tab !== 'timer' && !(tab === 'session' && S.active) && !testOpen && !itvRun && !mp && !almS;
// Les vores on poden caminar: el capdamunt de cada targeta, si just a sobre no hi ha cap botó que quedaria tapat
const PET_HIT = 'button, a, input, select, textarea, label, summary, [onclick]';
function petLedges() {
  const L = [...$('view').querySelectorAll('.card, .hero, .banner')].filter(e => !e.parentElement.closest('.card, .hero, .banner') && e.offsetWidth > 150 && e.offsetHeight > 56);
  const Q = [...$('view').querySelectorAll(PET_HIT)].map(b => b.getBoundingClientRect()).filter(q => q.width);
  return L.filter((e, k) => { if (!k) return true; const t = e.getBoundingClientRect().top; return !Q.some(q => q.bottom > t - 42 && q.top < t - 4); });
}
// D'on a on: a la primera vora, sense trepitjar el títol ni el logotip
function petR(el) { const r = el.getBoundingClientRect(), top = r.top + scrollY < 110; return { top: r.top, bottom: r.bottom, lo: r.left + (top ? 40 + $('title').offsetWidth : 34), hi: r.right - (top ? 74 : 34) }; }
const petIds = () => { const g = gs(), ok = i => Number.isInteger(i) && i >= 0 && i < GORBS.length, l = [...Object.keys(g.own), ...g.hist.slice(0, 4).flatMap(w => Object.keys(w.own || {}))].map(Number).filter(ok); return { eq: ok(g.eq) ? g.eq : -1, all: [...new Set(l)] }; };
function petNew(i, t) {
  return { i, tab: t, T: gTi(i), B: beastOf(i), C: petCol(i), t: Math.random() * 20, ph: 0, gait: 0, low: 0, rear: 0, wing: 0, fl: 0, joy: 0, blink: 0, roar: 0, hid: 0, dir: Math.random() < .5 ? 1 : -1, bits: [], em: 0, st: 'idle', w: pRnd(.5, 3), x: null, y: 0, hy: -34, hx: 20, k: -1, el: null, taps: 0 };
}
// La colla: la del perfil i fins a 7 més de les que tens, una mica de cada raresa
function petCast() {
  const { eq, all } = petIds(); pets = pets.filter(p => { const ok = p.i === eq || all.includes(p.i); if (!ok) petOff(p); return ok; });
  const max = eq >= 0 ? 8 : 7, miss = all.filter(i => i !== eq && !pets.some(p => p.i === i)).sort((a, b) => gTi(b) * .5 + Math.random() * 6 - gTi(a) * .5 - Math.random() * 6);
  if (eq >= 0 && !pets.some(p => p.i === eq)) { if (pets.length >= max) petOff(pets.pop()); pets.unshift(petNew(eq, tab)); }
  const T = [...PET_TABS].sort(() => Math.random() - .5); while (pets.length < max && miss.length) { const p = petNew(miss.shift(), T[pets.length % 6]); if (Math.random() < .55) { p.st = 'hide'; p.hid = 1; } pets.push(p); }
  pets.forEach(p => { p.me = p.i === eq; if (p.me) { p.tab = tab; if (p.st === 'hide') petOut(p, 0); } });
}
function petOff(p) { if (p.box) { p.box.remove(); p.box = p.cv = null; } p.el = null; p.x = null; }
function petBox(p) {
  let L = $('pets'); if (!L) { L = document.createElement('div'); L.id = 'pets'; document.body.appendChild(L); }
  const b = p.box = document.createElement('div'); b.className = 'pet'; const d = oDpr(), z = window.innerWidth < 500 ? 1 : 1.15; b.innerHTML = `<canvas width="${PW * d}" height="${PH * d}"></canvas><button tabindex="-1" aria-label="${esc(GORBS[p.i])}"></button>`; p.cv = b.firstChild;
  const bt = b.lastChild; bt.onpointerdown = e => petDown(p, e, bt); bt.oncontextmenu = e => e.preventDefault();
  bt.addEventListener('touchmove', e => { if (p.st === 'held') e.preventDefault(); }, { passive: false }); bt.onkeydown = e => { if (e.key === 'Enter') petHi(p); }; L.appendChild(b);
}
const petIn = r => r.bottom > 90 && r.top > 70 && r.top < innerHeight - 90;
// Repassa qui hi ha en aquesta pestanya (es crida a cada render)
function petsSync() {
  if (!petsOn()) { pets.forEach(petOff); return; }
  petCast(); const L = petLedges();
  pets.forEach(p => {
    if (p.tab !== tab || !L.length) return petOff(p);
    if (!p.box) petBox(p);
    if (!p.el || !p.el.isConnected || !L.includes(p.el)) {
      if (p.k < 0 || p.x === null) { const free = L.map((_, k) => k).filter(k => !pets.some(q => q !== p && q.box && q.k === k)), vis = free.filter(k => petIn(L[k].getBoundingClientRect())), F = p.me && vis.length ? vis : free.length ? free : L.map((_, k) => k); p.k = F[Math.floor(Math.random() * F.length)]; }
      p.el = L[Math.min(p.k, L.length - 1)];
    }
    if (p.x === null) { const r = petR(p.el); p.x = pRnd(r.lo, r.hi); p.y = r.top + scrollY; if (p.st !== 'hide') { p.st = 'idle'; p.w = pRnd(.4, 2); } }
  });
  petGo();
}
function petMove(t) { pets.forEach(p => { if (!p.me && Math.random() < .3 && p.tab !== t) { p.tab = PET_TABS[Math.floor(Math.random() * 6)]; p.k = -1; } if (p.tab !== t || p.me) { p.k = -1; petOff(p); } if (p.me) p.tab = t; }); }
function petGo() { if (!pQ && !pT) pQ = requestAnimationFrame(petLoop); }
function petTo(p, el, tx) { p.hop = { x: p.x, y: p.y, tx, t: 0, d: .55 + Math.min(.6, Math.abs(el.getBoundingClientRect().top + scrollY - p.y) / 700) }; p.el = el; p.k = petLedges().indexOf(el); p.dir = tx >= p.x ? 1 : -1; p.st = 'hop'; }
function petOut(p, fx = 1) { p.st = 'out'; p.w = .5; if (fx) petHi(p); }
// Què fa ara: passejar, saltar a una targeta del costat, mirar o dormir una estona
function petThink(p, r) {
  if (p.me && !petIn(r)) { const l = petLedges().filter(e => petIn(e.getBoundingClientRect())); if (l.length) { const e = l[Math.floor(Math.random() * l.length)], q = petR(e); return petTo(p, e, pRnd(q.lo, q.hi)); } }
  const u = Math.random(), h = new Date().getHours(), nit = h >= 22 || h < 7;
  if (u < (nit ? .35 : .08)) { p.st = 'sleep'; p.w = pRnd(6, 14); }
  else if (u < .28 && !gCalm()) { const L = petLedges(), k = L.indexOf(p.el), e = L[k + (Math.random() < .5 ? -1 : 1)], q = e && petR(e); if (e && Math.abs(q.top - r.top) < 420) return petTo(p, e, Math.max(q.lo, Math.min(q.hi, p.x + pRnd(-70, 70)))); p.w = 1; }
  else if (u < .82) { p.to = pRnd(r.lo, r.hi); p.st = 'walk'; }
  else { p.w = pRnd(1.5, 4); if (Math.random() < .5) p.dir *= -1; }
}
// Tocar-la: s'alça, obre les ales i fa una ona de llum del seu color
function petHi(p) {
  p.rear1 = .75; p.joy = 1.3; p.roar = 1; p.taps++; if (p.st === 'sleep') { p.st = 'idle'; p.w = 1.5; }
  if (!gCalm()) for (let k = 0; k < 12 + p.T * 4; k++) { const a = Math.random() * 6.283, v = 20 + Math.random() * (34 + p.T * 6); p.bits.push({ x: Math.cos(a) * 8, y: -22 + Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, t: 0, l: .5 + Math.random() * .7, c: k % 2 ? p.C.g : p.C.g2, r: 2.5 + Math.random() * 3 }); }
  if (p.box) { const o = p.box.querySelector('b'); if (o) o.remove(); const b = document.createElement('b'); b.textContent = GORBS[p.i]; b.style.setProperty('--sx', `${Math.max(0, 74 - p.x) - Math.max(0, p.x + 74 - document.documentElement.clientWidth)}px`); b.onanimationend = () => b.remove(); p.box.appendChild(b); }
  petGo();
}
function petDown(p, e, bt) {
  if (!e.isPrimary || e.button > 0) return; const x0 = e.clientX, y0 = e.clientY; let held = false, off = false;
  const grab = setTimeout(() => { if (off || p.st === 'hop') return; held = true; p.st = 'held'; p.hid = 0; p.x = x0 + scrollX; p.y = y0 + scrollY + 22; petGo(); }, 230);
  try { bt.setPointerCapture(e.pointerId); } catch {}
  bt.onpointermove = q => { if (held) { p.dir = q.clientX > p.x + 1 ? 1 : q.clientX < p.x - 1 ? -1 : p.dir; p.x = Math.max(30, Math.min(document.documentElement.clientWidth - 30, q.clientX)); p.y = q.clientY + scrollY + 22; } else if (Math.hypot(q.clientX - x0, q.clientY - y0) > 9) { off = true; clearTimeout(grab); } };
  const end = c => { clearTimeout(grab); bt.onpointermove = bt.onpointerup = bt.onpointercancel = null; if (held) petDrop(p); else if (!off && !c) { const u = document.elementsFromPoint(x0, y0).map(q => q.closest('#view') && q.closest(PET_HIT)).find(Boolean); if (u) { u.click(); return petFlee(p); } if (p.st === 'hide') petOut(p); else petHi(p); } };
  bt.onpointerup = () => end(0); bt.onpointercancel = () => end(1);
}
// Si tapava un botó, el toc és per al botó i la bèstia marxa a una altra vora
function petFlee(p) { if (!p.box || !p.el || !p.el.isConnected) return; const l = petLedges().filter(e => e !== p.el), e = l[Math.floor(Math.random() * l.length)]; if (e && p.st !== 'hop') { const q = petR(e); petTo(p, e, pRnd(q.lo, q.hi)); petGo(); } }
// En deixar-la anar, cau fins a la primera vora que té a sota
function petDrop(p) {
  const L = petLedges(); if (!L.length) return petOff(p); const Y = e => e.getBoundingClientRect().top + scrollY, u = L.filter(e => Y(e) >= p.y - 6).sort((a, b) => Y(a) - Y(b))[0] || L.sort((a, b) => Y(b) - Y(a))[0], r = petR(u);
  p.el = u; p.k = petLedges().indexOf(u); p.x = Math.max(r.lo, Math.min(r.hi, p.x)); p.st = 'fall'; p.vy = 0;
}
function petStep(p, dt) {
  const r = petR(p.el), gy = r.top + scrollY + 1, near = (k, v, s) => { p[k] += (v - p[k]) * (1 - Math.exp(-dt * s)); }, lo = r.lo, hi = r.hi; let run = 0;
  p.t += dt; ['joy', 'blink', 'rear1'].forEach(k => { if (p[k] > 0) p[k] -= dt; }); if (p.roar > 0) p.roar = Math.max(0, p.roar - dt * 1.3); if (p.blink <= 0 && Math.random() < dt * .3) p.blink = .13;
  if (p.st === 'held') { near('hid', 0, 9); }
  else if (p.st === 'fall') { p.vy += 1500 * dt; p.y = Math.min(gy, p.y + p.vy * dt); if (p.y >= gy) { p.st = 'idle'; p.w = 1; } if (p.y > gy) p.y = gy; }
  else if (p.st === 'hop') { const h = p.hop, u = Math.min(1, (h.t += dt) / h.d), s = u * u * (3 - 2 * u); p.x = h.x + (h.tx - h.x) * s; p.y = h.y + (gy - h.y) * s - Math.sin(u * 3.1416) * 34; if (u >= 1) { p.st = 'idle'; p.w = pRnd(.6, 2); } }
  else {
    p.y = gy;
    if (p.st === 'walk') { const d = p.to - p.x, v = 24 + p.T * 1.5; p.dir = d > 0 ? 1 : -1; run = 1; p.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); if (Math.abs(d) < 1 || p.to < lo - 4 || p.to > hi + 4) { p.st = 'idle'; p.w = pRnd(1, 3.5); } }
    else if (p.st !== 'hide' && (p.w -= dt) <= 0) { p.st = 'idle'; if (!gCalm()) petThink(p, r); else p.w = 5; }
    if (p.st !== 'walk' && p.st !== 'hop') p.x = Math.max(lo, Math.min(hi, p.x));
  }
  const air = p.st === 'hop' || p.st === 'fall' || p.st === 'held';
  near('gait', run || (air ? .7 : 0), 8); near('low', p.st === 'sleep' ? 1 : 0, 3); near('rear', p.rear1 > 0 ? 1 : 0, 9); near('hid', p.st === 'hide' ? 1 : 0, 6);
  near('wing', air || p.rear1 > 0 ? 1 : p.B.plume ? (p.low > .5 ? 0 : .85) : 0, 7); p.ph += dt * (air ? 15 : 7.5) * p.gait; p.fl += dt * (air || p.rear1 > 0 ? 13 : 5);
  p.box.style.transform = `translate3d(${(p.x - PX).toFixed(1)}px,${(p.y - PY).toFixed(1)}px,0)`; p.box.style.setProperty('--by', `${p.st === 'hide' ? PY - 30 : PY - 44 - (p.B.k === 'drac' ? 8 : 0)}px`);
  return r;
}
function petLoop(now) {
  pQ = 0; if (document.hidden || !petsOn()) { pLast = 0; if (!petsOn()) pets.forEach(petOff); return; }
  const gap = document.body.classList.contains('gopen'), live = pets.filter(p => p.box && p.el && p.el.isConnected); if (!live.length) { pLast = 0; return; }
  if (pLast && now - pLast < 30) { pQ = requestAnimationFrame(petLoop); return; }   // 30 fotogrames per segon: prou suau i gasta poc
  const dt = Math.min(.05, pLast ? (now - pLast) / 1000 : .03); pLast = now; let seen = 0;
  if (!gap) live.forEach(p => { petStep(p, dt); const y = p.y - scrollY; if (y > -40 && y < innerHeight + PH) { seen = 1; petDraw(p, dt); } });
  // Si no se'n veu cap (o hi ha un full obert), va a poc a poc
  if (gap || !seen || gCalm()) { pLast = 0; pT = setTimeout(() => { pT = 0; petGo(); }, gCalm() ? 1500 : 500); } else pQ = requestAnimationFrame(petLoop);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) petGo(); });
function petsTog() { const g = gs(); g.petsOff = !g.petsOff; save(); petsSync(); gachaColl(); }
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
  if (!items.length || r.last === ymd(n) || S.active || trainedDates().has(ymd(n))) return;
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
  return `<div class="scrw"><p class="chr" aria-live="polite">Ara: ${f(l[l.length - 1].kg)} kg</p><div class="scr"><svg viewBox="0 0 300 126" width="100%" role="img" aria-label="${aria}">
    <text x="2" y="${Y(hi) - 6}" class="axis">${f(hi)} kg</text><text x="2" y="${Y(lo) - 6}" class="axis">${f(lo)} kg</text>
    <line x1="2" x2="298" y1="${Y(hi)}" y2="${Y(hi)}" class="grid"/><line x1="2" x2="298" y1="${Y(lo)}" y2="${Y(lo)}" class="grid"/>
    <polyline points="${l.map((r, i) => `${X(i)},${Y(r.kg)}`).join(' ')}" fill="none" stroke="var(--accent-soft)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${l.map((r, i) => `<circle cx="${X(i)}" cy="${Y(r.kg)}" r="4.5" fill="var(--accent-soft)" stroke="var(--card)" stroke-width="2"/>`).join('')}
    <text x="14" y="120" text-anchor="start" class="axis">${dmy(l[0].date)}</text>
    <text x="286" y="120" text-anchor="end" class="axis">${dmy(l[l.length - 1].date)}</text></svg>${l.map((r, i) => chDot(X(i) / 300, Y(r.kg) / 126, `${chDay(r.date)}: ${f(r.kg)} kg`)).join('')}</div></div>`;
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
  if (k === 'sleep') delete r.auto;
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
  const hs = v.getUint8(0), end = Math.min(buf.byteLength - 2, hs + v.getUint32(4, true)), defs = {}, out = { sessions: [], hr: [], splits: [], sets: [], hm: null };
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
    else if (def.gnum === 312 && msg[0] === 9 && (msg[70] != null || msg[71] != null)) {   // via: grau, si s'ha completat (2 = intent), inici i segons
      const sec = msg[1] != null ? msg[1] / 1000 : msg[27] != null && msg[9] != null ? msg[27] - msg[9] : 0;
      out.splits.push({ c: msg[70] ?? -1, ok: msg[71] !== 2, t: msg[9] ?? null, sec: sec > 0 && sec < 7200 ? Math.round(sec) : 0 });
    } else if (def.gnum === 225 && (msg[5] === 1 || (msg[5] == null && msg[3]))) out.sets.push({ cat: msg[7], reps: msg[3] || 0, kg: msg[4] ? msg[4] / 16 : 0, sec: (msg[0] || 0) / 1000 });   // sèrie de gym
    else if ((def.gnum === 7 && msg[1] > 120 && msg[1] < 230) || (def.gnum === 216 && msg[11] > 120 && msg[11] < 230)) out.hm = def.gnum === 7 ? msg[1] : out.hm || msg[11];   // pols màxim posat al rellotge
    else if (def.gnum === 20 && msg[3] != null && msg[253] != null) out.hr.push([msg[253], msg[3]]);
  }
  return out;
}
// Una sessió de l'app a partir d'una sessió del FIT. Esport 31 = escalada, 28 = alpinisme; subesport 68 = escalada interior, 69 = bloc.
// Els camps de les vies (missatge 312) no són a la documentació de Garmin: surten del que ha trobat la comunitat
// Tipus d'activitat: esport 1 = córrer; 10 o subesport 20 = força (gym). La resta no compta sola
const fitType = s => isClimbFit(s) ? 'escalada' : s[5] === 1 ? 'correr' : s[5] === 10 || s[6] === 20 ? 'gym' : null;
const hrTop = () => Math.max(190, ...S.sessions.flatMap(s => [s.garmin, ...(s.parts || []).map(p => p.garmin)]).map(g => (g || {}).max || 0));
// Minuts a cada zona de pols: fins al 60 % del màxim, 60-70, 70-80, 80-90 i més de 90
function hrZones(pts, top) {
  const z = [0, 0, 0, 0, 0]; pts.forEach(([t, h], i) => { const d = i + 1 < pts.length ? Math.min(60, pts[i + 1][0] - t) : 0, p = h / top; z[p < .6 ? 0 : p < .7 ? 1 : p < .8 ? 2 : p < .9 ? 3 : 4] += Math.max(0, d) / 60; });
  return z.map(x => +x.toFixed(1));
}
// Esforç proposat (1-10): el més alt entre el pols mitjà respecte del màxim i el «Training Effect» del rellotge (0-5)
const autoRpe = g => { const v = Math.max(g.avg ? 2 + (g.avg / (g.hm || hrTop()) - .5) * 17.5 : 0, (g.te || 0) * 2, (g.ante || 0) * 2); return v ? Math.max(1, Math.min(10, Math.round(v))) : 5; };
// Les sèries seguides o repetides del mateix exercici s'ajunten: sèries × repeticions de mitjana i el pes més alt
function wgSets(sets) {
  const by = {}; sets.forEach(x => { const n = WG_EX[x.cat] || 'Sèries del rellotge'; (by[n] = by[n] || []).push(x); });
  return Object.entries(by).map(([name, l]) => { const kg = Math.max(...l.map(x => x.kg)), rp = Math.round(l.reduce((a, x) => a + x.reps, 0) / l.length); return { name, load: Math.round(kg * 2) / 2, ...(rp ? { sets: l.length, reps: rp } : {}) }; });
}
const isClimbFit = s => s[5] === 31 || s[5] === 28 || s[6] === 68 || s[6] === 69;
function fitSessions(buf) {
  const { sessions, hr, splits, sets, hm } = fitParse(buf);
  return sessions.map(s => {
    const t0 = s[2] != null ? s[2] : s[253]; if (t0 == null) return null;
    // Durada = temps de cronòmetre (sense les pauses), com la que ensenya Garmin; el total amb pauses només serveix per situar el pols
    const all = (s[7] != null ? s[7] : s[8] || 0) / 1000, secs = s[8] ? s[8] / 1000 : all, type = fitType(s), inS = t => t == null || (t >= t0 - 5 && t <= t0 + all + 5);
    const pts = hr.filter(([t]) => t >= t0 && t <= t0 + all), B = Math.min(60, pts.length), hrs = [];
    for (let i = 0; i < B; i++) { const sl = pts.slice(Math.floor(i * pts.length / B), Math.floor((i + 1) * pts.length / B)); hrs.push(Math.round(sl.reduce((a, p) => a + p[1], 0) / sl.length)); }
    const g = { avg: s[16] || null, max: s[17] || null, kcal: s[11] || null, hrs, v: 2 };
    if (s[6] === 68) g.rope = 1;   // «Climb Indoor» = autos o corda
    if (hm) g.hm = hm; if (s[24]) g.te = s[24] / 10; if (s[137]) g.ante = s[137] / 10;
    if (pts.length > 1) g.z = hrZones(pts, hm || Math.max(hrTop(), g.max || 0));
    const routes = type !== 'escalada' ? [] : splits.filter(x => inS(x.t)).map(x => { const h = x.t != null && x.sec ? pts.filter(([t]) => t >= x.t && t <= x.t + x.sec).map(p => p[1]) : []; return { ...x, c: s[6] === 68 ? x.c + 1000 : x.c, style: s[6] === 68 ? 'autos' : 'bloc', hr: h.length ? Math.max(...h) : 0 }; });
    const act = routes.reduce((a, x) => a + x.sec, 0); if (act && act <= secs) g.act = act;
    let exercises = [];
    if (type === 'gym' && sets.length) { exercises = wgSets(sets); g.sets = sets.length; g.reps = sets.reduce((a, x) => a + x.reps, 0); const kg = sets.reduce((a, x) => a + x.reps * x.kg, 0); if (kg) g.kg = Math.round(kg); const w = sets.reduce((a, x) => a + x.sec, 0); if (w && w <= secs) g.act = Math.round(w); }
    if (type === 'correr') { exercises = [{ name: 'Correr', load: 0 }]; if (s[9]) { g.km = +(s[9] / 1e5).toFixed(2); g.pace = Math.round(secs / (s[9] / 1e5)); } if (s[22]) g.up = s[22]; }
    return {
      id: Date.now() + Math.floor(Math.random() * 1e6), fitId: t0, date: ymd(new Date((t0 + FIT_EPOCH) * 1000)),
      type: type || 'gym', auto: !!type, dur0: Math.max(1, Math.round(all / 60)), routes, climbs: [], exercises, duration: Math.max(1, Math.round(secs / 60)), rpe: autoRpe(g), fatigue: 5, garmin: g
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
let impMsg = '', impQ = null;   // impQ: sessions llegides que esperen saber quin color és cada grau del rellotge
// Grau del rellotge: Garmin en desa un número intern (-1 = sense grau). S.wv recorda quin V és cada número; amb dos que quadrin, la resta es dedueix sola
const V_COL = ['Verd', 'Verd', 'Verd', 'Blau', 'Lila', 'Marró', 'Vermell', 'Blanc'];   // V0-V2 verd … V7 o més blanc
const vGrade = v => `${V_COL[Math.min(7, v)]} ${v > 7 ? 'difícil' : 'fàcil'}`;
// Els graus de corda van amb una altra escala que els de bloc: es guarden a part (número + 1000; 999 = sense grau)
const wgRope = c => +c >= 999, wgNo = c => +c === -1 || +c === 999;
const wvOff = rope => { const e = Object.entries(S.wv || {}).filter(([c]) => !wgNo(c) && wgRope(c) === rope), o = [...new Set(e.map(([c, v]) => c - v))]; return { o, sure: o.length === 1 && e.length > 1 }; };
const wvOf = c => { const m = S.wv || {}; if (m[c] != null) return m[c]; const { o, sure } = wvOff(wgRope(c)); return !wgNo(c) && sure ? Math.max(0, c - o[0]) : null; };
const wgVies = (l, c) => { if (l.length > 1) { const n = l.reduce((a, s) => a + s.routes.filter(x => x.c === c).length, 0); return `${n} ${n === 1 ? 'via' : 'vies'}${wgRope(c) ? " d'autos" : ''}`; }
  const v = []; l[0].routes.forEach((x, i) => { if (x.c === c) v.push(i + 1); }); return `${v.length === 1 ? 'Via' : 'Vies'} ${v.join(', ')}`; };
async function importFit(files) {
  let dup = 0, bad = 0; const l = [];
  for (const f of files) {
    try {
      const buf = await f.arrayBuffer(), isZip = new Uint8Array(buf, 0, 2).join() === '80,75';
      for (const b of isZip ? await unzipFit(buf) : [buf])
        for (const s of fitSessions(b)) {
          if (l.some(x => x.fitId === s.fitId) || (fitHit(s.fitId) || {}).ok) dup++; else l.push(s);
        }
    } catch { bad++; }
  }
  if (l.length) impTake(l, dup, bad); else { impMsg = [dup ? `${dup} ja hi eren` : '', bad ? `${bad} ${bad === 1 ? 'fitxer no vàlid' : 'fitxers no vàlids'}` : ''].filter(Boolean).join(' · ') || 'Cap sessió nova'; render(); }
}
// Sessions llegides d'un fitxer o d'intervals.icu: si hi ha graus nous, primer demana quin color són
function impTake(l, dup = 0, bad = 0) {
  impMsg = [dup ? `${dup} ja hi eren` : '', bad ? `${bad} ${bad === 1 ? 'fitxer no vàlid' : 'fitxers no vàlids'}` : ''].filter(Boolean).join(' · ');
  impQ = l; const codes = [...new Set(l.flatMap(s => s.routes.map(x => x.c)))].sort((x, y) => x - y), ask = codes.filter(c => wvOf(c) == null);
  if (!ask.length) return impSave();
  const bs = r => { const { o } = wvOff(r); return o.length ? o[0] : (ask.find(c => !wgNo(c) && wgRope(c) === r) ?? 2) - 2; };
  gSheet(`<div class="gbox wgb"><h2>Quin V era?</h2>${ask.map(c => { const d = Math.max(0, Math.min(12, wgNo(c) ? 2 : c - bs(wgRope(c)))); return `<label class="wgr"><b>${wgVies(l, c)}</b><select id="wg-${c}" data-c="${c}" onchange="wgShift(this)">${[...Array(13)].map((_, v) => `<option value="${v}" ${v === d ? 'selected' : ''}>V${v} · ${V_COL[Math.min(7, v)]}</option>`).join('')}</select></label>`; }).join('')}
    <button class="primary" onclick="impGrades()">Importar</button></div>`);
}
// En corregir un grau, els de sota s'ajusten igual (els números de Garmin van seguits)
function wgShift(el) { const l = [...document.querySelectorAll('.wgr select')]; if (wgNo(el.dataset.c)) return; l.slice(l.indexOf(el) + 1).filter(s => wgRope(s.dataset.c) === wgRope(el.dataset.c)).forEach(s => { s.value = Math.max(0, Math.min(12, +el.value + (s.dataset.c - el.dataset.c))); }); }
function impGrades() {
  S.wv = S.wv || {}; delete S.wg; document.querySelectorAll('.wgr select').forEach(e => S.wv[e.dataset.c] = +e.value);
  gClose(); impSave();
}
const wgStart = s => (s.fitId + FIT_EPOCH) * 1000;
// Quan s'ha obert l'app (en carregar-la i en tornar-hi): dues activitats del rellotge sense cap obertura entremig són la mateixa sessió
const OPEN_KEY = 'escalada-obertures';
const opens = () => { try { const l = JSON.parse(localStorage.getItem(OPEN_KEY)); return Array.isArray(l) ? l : []; } catch { return []; } };
function openMark() { if (document.hidden) return; const n = Date.now(), l = opens().filter(t => t > n - 15 * 864e5 && t <= n); if (l.length && n - l[l.length - 1] < 5000) return; try { localStorage.setItem(OPEN_KEY, JSON.stringify([...l, n])); } catch {} }
const openedIn = (a, b) => opens().some(t => t > a && t < b);
// Sessió del rellotge del mateix dia a la qual s'ajunta una activitat
function impJoin(s) {
  const b0 = wgStart(s), b1 = b0 + Math.max(s.dur0, s.duration) * 6e4; let best = null, bd = 1 / 0;
  S.sessions.filter(x => x.date === s.date).forEach(x => {
    const l = partsOf(x).filter(p => p.st && p.fitId); if (!l.length || x.ph) return;
    const pv = l.filter(p => p.st <= b0).sort((p, q) => q.en - p.en)[0], nx = l.filter(p => p.st > b0).sort((p, q) => p.st - q.st)[0];
    [pv && [pv.en, b0], nx && [b1, nx.st]].forEach(g => { if (g && !openedIn(g[0], g[1]) && g[1] - g[0] < bd) { bd = g[1] - g[0]; best = x; } });
  });
  return best;
}
const wgPart = s => ({ k: s.type === 'escalada' ? (s.garmin.rope ? 'autos' : 'bloc') : s.type, min: s.duration, st: wgStart(s), en: wgStart(s) + Math.max(s.dur0, s.duration) * 6e4, fitId: s.fitId, garmin: s.garmin });
const wgFree = (x, s) => partsOf(x).some(p => PT[p.k] === s.type && !p.garmin && !p.fitId);
// Una sessió ja apuntada al mòbil que coincideix en hora i tipus amb la del rellotge: s'hi afegeixen les dades en lloc de duplicar-la (ph: durada que tenia)
function wgTwin(s) {
  const b0 = wgStart(s), b1 = b0 + s.duration * 6e4;
  return S.sessions.find(x => { const du = x.ph || x.duration; return (x.ph || (!fitIds(x).length && wgFree(x, s))) && x.id > 1e12 && ymd(new Date(x.id)) === x.date && Math.min(b1, x.id + du * 6e4) - Math.max(b0, x.id) > Math.min(s.duration, du) * 3e4; });
}
// Posa una activitat del rellotge dins d'una sessió, sense tocar el que ja hi has apuntat. Torna la llista d'activitats
function impAdd(o, l, s) {
  const p = wgPart(s), own = l.find(x => !x.garmin && !x.fitId && x.k === p.k) || l.find(x => !x.garmin && !x.fitId && x.auto && PT[x.k] === PT[p.k]), tot = l.reduce((a, x) => a + x.min, 0), rope = p.k === 'autos';
  if (o.ar && o.ar === o.rpe) o.ar = o.rpe = Math.max(1, Math.min(10, Math.round((o.rpe * tot + s.rpe * s.duration) / (tot + s.duration))));
  if (own) { delete own.auto; Object.assign(own, p, l.length > 1 ? { min: own.min } : {}); } else { l.forEach(x => delete x.auto); l.push(p); }
  l.sort((x, y) => (x.st || 9e15) - (y.st || 9e15));
  if (!(o.climbs || []).some(c => c.v == null && (own || (c.style === 'autos') === rope))) o.climbs = [...(o.climbs || []), ...clone(s.climbs)];
  o.exercises = o.exercises || [];
  s.exercises.forEach(e => { const x = o.exercises.find(y => y.name === e.name); if (!x) o.exercises.push(clone(e)); else { x.load = Math.max(x.load || 0, e.load || 0); if (e.sets) { x.reps = Math.round(((x.sets || 0) * (x.reps || 0) + e.sets * e.reps) / ((x.sets || 0) + e.sets)); x.sets = (x.sets || 0) + e.sets; } } });
  return l;
}
function impSave() {
  const q = (impQ || []).sort((x, y) => x.fitId - y.fitId); impQ = null; icuSeen(q.map(s => s.icu));
  const nw = new Set(); let more = 0, live = false;
  q.forEach(s => {   // els intents fallits just abans de completar el mateix grau fan que no sigui flash
    let miss = 0, last = null, tries = 0;
    s.routes.forEach(x => { if (x.c !== last) miss = 0; last = x.c;
      if (!x.ok) { miss++; tries++; return; }
      const v = wvOf(x.c); s.climbs.push({ grade: vGrade(v ?? 0), v: v ?? 0, style: x.style, result: miss ? 'noflash' : 'flash', first: false, ...(x.sec ? { sec: x.sec } : {}), ...(x.hr ? { hr: x.hr } : {}) }); miss = 0; last = null; });
    if (tries) s.garmin.tries = tries;
  });
  const wait = q.filter(s => {   // primer les que ja hi són o les que coincideixen amb una sessió apuntada al mòbil
    const h = fitHit(s.fitId); if (!h) return true;
    if (h.ok) return false;
    const t = h.s, one = !t.parts || t.parts.length === 1, l = partsOf(t), p = l.find(x => x.fitId === s.fitId); more++;
    p.garmin = s.garmin; if (p.min === s.dur0) p.min = s.duration;
    if (t.parts) putParts(t, l); else { t.garmin = s.garmin; if (t.duration === s.dur0) t.duration = s.duration; }
    if (one && s.climbs.length && (!(t.climbs || []).length || t.climbs.length === s.climbs.length)) t.climbs = s.climbs;
    if (one && !(t.exercises || []).length) t.exercises = s.exercises;
    return false;
  });
  let left = wait, n;
  do { n = left.length; left = left.filter(s => { const t = wgTwin(s); if (!t) return true; t.ph = t.ph || t.duration; const l = partsOf(t); if (l.length > 1 && !wgFree(t, s)) l.forEach(x => delete x.auto); putParts(t, impAdd(t, l, s)); more++; return false; }); } while (left.length && left.length < n);
  left.forEach(s => {
    const x = impJoin(s), a = S.active;
    if (!x) { const o = { id: wgStart(s) + Math.floor(Math.random() * 1000), date: s.date, warmup: null, climbs: s.climbs, exercises: s.exercises, rpe: s.rpe, fatigue: s.fatigue, ar: s.rpe, pend: 1 }; S.sessions.push(putParts(o, [wgPart(s)])); nw.add(o); return; }
    if (a && a.edit === x.id) { impAdd(a, a.parts, s); a.fits.push(s.fitId); live = true; }   // l'estàs completant ara mateix: hi apareix
    putParts(x, impAdd(x, partsOf(x), s)); x.pend = 1; nw.add(x);
  });
  if (S.wv) { delete S.wv[-1]; delete S.wv[999]; }
  S.sessions.sort(bySess);
  const ids = S.sessions.filter(s => nw.has(s)).map(s => s.id).reverse(), k = ids.length;
  S.rev = [...(S.rev || []), ...ids.filter(i => !(S.rev || []).includes(i))]; save();
  if (k && !S.active) { impMsg = ''; if (reviewNext()) return; }
  impMsg = [k || !more ? `${k} ${k === 1 ? 'sessió per completar' : 'sessions per completar'}` : '', more ? `${more} ${more === 1 ? 'sessió posada' : 'sessions posades'} al dia` : '', impMsg].filter(Boolean).join(' · ');
  render(); toast(live ? 'Activitat del rellotge afegida' : impMsg);
}
// ---------- Garmin automàtic: intervals.icu rep les activitats del Garmin i Climb les hi agafa en obrir-se ----------
// La clau es guarda a part de les dades perquè no surti mai a les còpies de seguretat. { key, from: dia de connexió, seen: activitats ja mirades }
const ICU_KEY = 'climb-icu', ICU = 'https://intervals.icu/api/v1/';
let icuBusy = false, icuT = 0, icuMsg = '';
const icu = () => { try { return JSON.parse(localStorage.getItem(ICU_KEY)); } catch { return null; } };
function icuSeen(ids) { const c = icu(); ids = ids.filter(Boolean); if (!c || !ids.length) return; c.seen = [...new Set([...c.seen, ...ids])].slice(-300); localStorage.setItem(ICU_KEY, JSON.stringify(c)); }
async function icuGet(key, path) {
  const res = await fetch(ICU + path, { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + key) }, cache: 'no-store' });
  if (!res.ok) throw Object.assign(new Error('icu'), { st: res.status });
  return res;
}
const icuErr = e => e.st === 401 || e.st === 403 ? 'La clau no és vàlida' : e.st === 429 ? 'Massa peticions, torna-ho a provar més tard' : 'No s\'ha pogut connectar';
async function icuConnect() {
  const key = $('icukey').value.trim(); if (!key || icuBusy) return;
  if (!/^[\x21-\x7e]+$/.test(key)) { icuMsg = 'La clau no és vàlida'; render(); return; }
  icuBusy = true; icuMsg = 'Connectant…'; render();
  try { await icuGet(key, `athlete/0/activities?oldest=${today()}&newest=${today()}`); localStorage.setItem(ICU_KEY, JSON.stringify({ key, from: today(), seen: [], v: 2 })); icuMsg = ''; }
  catch (e) { icuMsg = icuErr(e); }
  icuBusy = false; render(); if (icu()) { icuSync(true); icuWell(true); }
}
function icuOff() { localStorage.removeItem(ICU_KEY); icuMsg = ''; render(); }
const icuFree = () => !((S.active && !S.active.edit) || almS || itvRun || mp || wz || document.body.classList.contains('gopen'));
// ---------- Salut diària del rellotge (son, pols en repòs, passes…): S.well[dia] ----------
const W_F = { sleepsecs: 'sl', sleepscore: 'sc', restinghr: 'rhr', hrv: 'hrv', steps: 'st', weight: 'kg', spo2: 'ox', respiration: 'rs', vo2max: 'vo', bodyfat: 'bf', avgsleepinghr: 'shr', bodybatterymax: 'bb', bodybatterymin: 'bbn', garminstressavg: 'str', stressavg: 'str', avgstress: 'str', stress: 'str' };
const well = () => (S.well = S.well || {});
// Nota de son (1-5) a partir de les hores i, si n'hi ha, de la puntuació del rellotge
const sleepRate = w => w.sc ? Math.max(1, Math.min(5, Math.round(w.sc / 20))) : w.sl < 5 ? 1 : w.sl < 6 ? 2 : w.sl < 7 ? 3 : w.sl < 8 ? 4 : 5;
let wellT = 0, wellBusy = false;
async function icuWell(manual) {
  const c = icu(); if (!c || wellBusy || !navigator.onLine || (!manual && Date.now() - wellT < 5 * 60e3)) return 0;
  wellBusy = true; wellT = Date.now(); let n = 0;
  try {
    const from = ymd(new Date(Date.now() - (Object.keys(well()).length && !manual ? 10 : 90) * 864e5)), l = await (await icuGet(c.key, `athlete/0/wellness?oldest=${from}&newest=${today()}`)).json(), W = well();
    for (const x of l) {
      if (!/^\d{4}-\d\d-\d\d$/.test(x.id)) continue;
      const w = {}; Object.entries(x).forEach(([k, v]) => { const f = W_F[k.toLowerCase()]; if (f && typeof v === 'number' && v > 0 && !(k === 'stress' && v <= 4)) w[f] = f === 'sl' ? +(v / 3600).toFixed(2) : +v.toFixed(1); });
      if (!Object.keys(w).length || JSON.stringify(w) === JSON.stringify(W[x.id])) continue;
      W[x.id] = w; n++;
      if (w.sl || w.sc) { let q = recs().find(y => y.date === x.id); if (!q) recs().push(q = { date: x.id }); if (!q.sleep || q.auto) { q.sleep = sleepRate(w); q.auto = true; } }
    }
    if (n) { recs().sort(byDate); save(); if (!itvRun && !mp && !wz && !almS && (tab === 'home' || tab === 'health')) render(); }
  } catch { /* sense connexió o el servei no en té: es torna a provar més tard */ }
  wellBusy = false; return n;
}
const wLast = k => { for (let i = 0; i < 2; i++) { const w = well()[ymd(new Date(Date.now() - i * 864e5))]; if (w && w[k]) return w[k]; } return null; };
// Mitjana dels 28 dies anteriors; cal un mínim de 5 dies per comparar
const wBase = k => { const v = []; for (let i = 1; i <= 28; i++) { const w = well()[ymd(new Date(Date.now() - i * 864e5))]; if (w && w[k]) v.push(w[k]); } return v.length >= 5 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const fmtH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}<small> h </small>${pad2(m % 60)}`; };
const fmtN = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
// Senyals de cansament d'avui: poc son, pols en repòs alt o variabilitat baixa
const wellBad = () => { const s = wLast('sl'), h = wLast('rhr'), v = wLast('hrv'), bh = wBase('rhr'), bv = wBase('hrv'); return [s && s < 6, h && bh && h >= bh + 5, v && bv && v < bv * .85].filter(Boolean).length; };
function viewWell() {
  const v = Object.fromEntries(['sl', 'sc', 'rhr', 'hrv', 'st', 'ox', 'rs', 'vo', 'str', 'bb', 'shr'].map(k => [k, wLast(k)])); if (!Object.values(v).some(Boolean)) return '';
  const bh = wBase('rhr'), bv = wBase('hrv'), bad = wellBad(), can = v.sl || (v.rhr && bh) || (v.hrv && bv);
  const dif = (x, b, up) => x && b && Math.abs(x - b) >= 1 ? `<em class="tr ${(x > b) === up ? 'up' : 'dn'}">${x > b ? '▲' : '▼'} ${Math.abs(Math.round(x - b))}</em>` : '';
  // El son mana (amb les 7 últimes nits); la resta, en una fila sense marcs
  const nit = [...Array(7)].map((_, i) => { const d = ymd(new Date(Date.now() - (6 - i) * 864e5)), h = (well()[d] || {}).sl || 0; return `<i class="${h ? '' : 'no'}" data-t="${chDay(d)}" data-h="${h || ''}"><u style="height:${h ? Math.max(10, Math.min(78, h / 9 * 78)) : 6}%;background:${h >= 7 ? '#3fd1a4' : h >= 6 ? '#f2c14e' : 'var(--accent-soft)'}"></u><small>${'dg dl dt dc dj dv ds'.split(' ')[new Date(d + 'T12:00').getDay()]}</small></i>`; }).join('');
  const m = [[v.rhr && Math.round(v.rhr), 'pols repòs', dif(v.rhr, bh, false)], [v.hrv && Math.round(v.hrv), 'variabilitat', dif(v.hrv, bv, true)], [v.st && fmtN(v.st), 'passes'], [v.sc && Math.round(v.sc), 'nota son'], [v.ox && `${Math.round(v.ox)}<small> %</small>`, 'oxigen'], [v.rs && String(v.rs).replace('.', ','), 'respiració'], [v.str && Math.round(v.str), 'estrès'], [v.bb && Math.round(v.bb), 'body battery'], [v.shr && Math.round(v.shr), 'pols dormint'], [v.vo && Math.round(v.vo), 'VO₂ màx']].filter(x => x[0]);
  return `<div class="card wellc"><div class="cardhead"><h2>Com estàs</h2>${can ? `<span class="tag ${bad > 1 ? 'bad' : bad ? 'warn' : 'ok'}">${bad > 1 ? 'Cansat' : bad ? 'Una mica cansat' : 'Recuperat'}</span>` : ''}</div>
    ${v.sl ? `<div class="wsl"><div><b>${fmtH(v.sl)}</b><span>son</span></div><div class="wnit" aria-hidden="true">${nit}</div></div>` : ''}
    ${m.length ? `<div class="wmt" style="--n:${m.length > 4 ? Math.min(4, Math.ceil(m.length / 2)) : m.length}">${m.map(([x, n, d = '']) => `<div><b>${x}</b><span>${n}</span>${d}</div>`).join('')}</div>` : ''}</div>`;
}
// Gràfiques de salut: una corba per dada, dins del període triat
function chLine(title, k, B, txt, col) {
  const l = Object.entries(well()).filter(([d, w]) => { const g = ago(d); return w[k] && g >= 0 && g < B.R; }).map(([d, w]) => [d, w[k]]).sort((x, y) => x[0] < y[0] ? -1 : 1); if (l.length < 2) return '';
  const v = l.map(x => x[1]), lo = Math.min(...v), hi = Math.max(...v), g0 = ago(l[0][0]), sp = Math.max(1, g0 - ago(l[l.length - 1][0])), X = d => 8 + (g0 - ago(d)) / sp * 280, Y = x => 96 - (hi > lo ? (x - lo) / (hi - lo) : .5) * 80, w = Math.max(3, Math.min(40, 280 / l.length));
  return chCard(title, `<svg class="chs" viewBox="0 0 296 108" role="img" aria-label="${title}: de ${txt(lo)} a ${txt(hi)}"><polyline points="${l.map(([d, x]) => `${X(d).toFixed(1)},${Y(x).toFixed(1)}`).join(' ')}" class="chl" stroke="${col}"/>${l.map(([d, x]) => `<g class="chp" data-t="${chDay(d)}: ${txt(x)}"><rect x="${(X(d) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="108"/><line x1="${X(d).toFixed(1)}" x2="${X(d).toFixed(1)}" y1="6" y2="102"/><circle cx="${X(d).toFixed(1)}" cy="${Y(x).toFixed(1)}" r="${l.length > 40 ? 1.5 : 3.5}" style="fill:${col}"/></g>`).join('')}</svg><div class="wkl"><span>${chDay(l[0][0])}</span><span>${chDay(l[l.length - 1][0])}</span></div>`, `Mitjana: ${txt(v.reduce((a, b) => a + b, 0) / v.length)}`);
}
// Efecte del son i del pols: compara els teus dies entre ells (cal un mínim de 3 dies per grup)
const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
function chEffect(B) {
  const W = well(), hm = h => fmtH(h).replace(/<[^>]+>/g, ''), slC = h => h >= 7 ? '#3fd1a4' : h >= 6 ? '#f2c14e' : 'var(--accent-soft)', back = i => ymd(new Date(new Date().setHours(12, 0, 0, 0) - i * 864e5));
  const L = {}; acts(0, B.R + 1).forEach(a => { L[a.date] = (L[a.date] || 0) + a.load; });
  const pct = (x, y) => { const p = Math.round((x - y) / y * 100); return `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)} %`; };
  let h = '';
  // 1. Dia a dia: el son a dalt i l'esforç a sota, amb els mateixos dies
  const D = [...Array(14)].map((_, i) => back(13 - i)), sl = D.map(d => (W[d] || {}).sl || 0), ld = D.map(d => L[d] || 0);
  if (sl.filter(Boolean).length > 1) h += chCard('Son i esforç', `<p class="efl">Son</p>${chCols(sl, D.map(() => ''), D.map((d, i) => `${chDay(d)}: ${sl[i] ? hm(sl[i]) : 'sense dades'}`), i => slC(sl[i]), 10)}<p class="efl">Esforç</p>${chCols(ld, D.map(d => +d.slice(8)), D.map((d, i) => `${chDay(d)}: ${Math.round(ld[i])} d'esforç${sl[i] ? `, ${hm(sl[i])} de son` : ''}`), () => 'var(--accent)')}`, `Mitjana de son: ${hm(avg(sl.filter(Boolean)))}`).replace('class="card chc"', 'class="card chc ef2"');
  // 2. Quant entrenes segons el que has dormit
  const tr = Object.keys(L).filter(d => L[d] > 0 && ago(d) < B.R), G = [['< 6 h', 0, 6], ['6–7 h', 6, 7], ['7–8 h', 7, 8], ['8 h o +', 8, 99]].map(([n, a, b]) => [n, tr.filter(d => W[d] && W[d].sl >= a && W[d].sl < b), a]).filter(g => g[1].length >= 3);
  const be = tr.filter(d => W[d] && W[d].sl >= 7), ma = tr.filter(d => W[d] && W[d].sl && W[d].sl < 7), m = l => avg(l.map(d => L[d]));
  if (G.length > 1) h += chCard('Efecte del son', chCols(G.map(g => m(g[1])), G.map(g => g[0]), G.map(g => `${g[0]}: ${Math.round(m(g[1]))} d'esforç, ${g[1].length} dies`), i => slC(G[i][2])), be.length > 2 && ma.length > 2 ? `Dormint 7 h o més: ${pct(m(be), m(ma))} d'esforç` : "Esforç per dia d'entreno");
  // 3. El pols de l'endemà segons què vas fer: diferència amb la teva mitjana
  const R = Object.keys(W).filter(d => W[d].rhr && ago(d) >= 0 && ago(d) < B.R), loads = tr.map(d => L[d]).sort((x, y) => x - y), md = loads[loads.length >> 1] || 0, bs = R.length ? avg(R.map(d => W[d].rhr)) : 0;
  const prev = d => L[ymd(new Date(new Date(d + 'T12:00') - 864e5))] || 0, P3 = [['Descans', x => !x], ['Suau', x => x && x < md], ['Fort', x => x && x >= md]].map(([n, f]) => [n, R.filter(d => f(prev(d)))]).filter(g => g[1].length >= 3).map(([n, l]) => [n, avg(l.map(d => W[d].rhr)) - bs, l.length]);
  if (P3.length > 1) {
    const mx = Math.max(1, ...P3.map(p => Math.abs(p[1]))), sg = v => `${v > .05 ? '+' : v < -.05 ? '−' : ''}${Math.abs(v).toFixed(1).replace('.', ',')}`;
    h += chCard("Pols l'endemà", `<div class="efd">${P3.map(([n, v]) => `<div><b>${n}</b><span><u style="${v < 0 ? 'right' : 'left'}:50%;width:${(Math.abs(v) / mx * 48).toFixed(1)}%;background:${v > 0 ? 'var(--accent-soft)' : '#3fd1a4'}"></u></span><em>${sg(v)}</em></div>`).join('')}</div>`, `Diferència amb els teus ${Math.round(bs)} ppm`);
  }
  // 4. Quant entrenes quan et lleves amb el pols més alt del normal
  const lo = tr.filter(d => W[d] && W[d].rhr && W[d].rhr <= bs), hi = tr.filter(d => W[d] && W[d].rhr > bs);
  if (lo.length > 2 && hi.length > 2) { const v = [m(lo), m(hi)], mx = Math.max(...v); h += chCard('Efecte del pols', `<div class="mbars">${['Pols baix', 'Pols alt'].map((n, i) => `<div class="chrow chh" style="--mc:${i ? 'var(--accent-soft)' : '#3fd1a4'}"><b>${n}</b><span><u style="width:${v[i] / mx * 100}%"></u></span><em>${Math.round(v[i])}</em></div>`).join('')}</div>`, `Amb el pols alt: ${pct(v[1], v[0])} d'esforç`); }
  return h;
}
function chWell(B) {
  const n = x => `${Math.round(x)}`;
  return chLine('Son', 'sl', B, x => fmtH(x).replace(/<[^>]+>/g, ''), '#3fd1a4') + chLine('Estrès', 'str', B, n, '#e8913c') + chLine('Body battery', 'bb', B, n, '#5aa9ff')
    + chLine('Nota del son', 'sc', B, x => `${Math.round(x)}`, '#3fd1a4') + chLine('Pols en repòs', 'rhr', B, x => `${Math.round(x)} ppm`, 'var(--accent-soft)') + chLine('Pols dormint', 'shr', B, x => `${Math.round(x)} ppm`, '#e8913c') + chLine('Variabilitat del pols', 'hrv', B, x => `${Math.round(x)} ms`, '#a46ad6') + chLine('Passes', 'st', B, x => fmtN(x), '#5aa9ff')
    + chLine('Oxigen en sang', 'ox', B, x => `${Math.round(x)} %`, '#5aa9ff') + chLine('Respiració', 'rs', B, x => `${x.toFixed(1)} per min`, '#3fd1a4') + chLine('VO₂ màx', 'vo', B, x => x.toFixed(1).replace('.', ','), '#f2c14e') + chLine('Pes', 'kg', B, x => `${x.toFixed(1).replace('.', ',')} kg`, '#e8913c') + chLine('Greix corporal', 'bf', B, x => `${x.toFixed(1).replace('.', ',')} %`, '#f2c14e');
}
async function icuSync(manual) {
  const c = icu(); if (!c || icuBusy || !icuFree() || (!manual && Date.now() - icuT < 5 * 60e3) || !navigator.onLine) return;
  if (c.v !== 2) { c.old = c.seen; c.seen = []; c.v = 2; localStorage.setItem(ICU_KEY, JSON.stringify(c)); }   // versió nova: es tornen a llegir per corregir durades i afegir gym i córrer
  icuBusy = true; icuT = Date.now(); if (manual) { icuMsg = 'Mirant…'; render(); }
  const l = []; let err = '';
  try {
    const old = new Date(Date.now() - 14 * 864e5), from = c.from > ymd(old) ? c.from : ymd(old);
    const acts = await (await icuGet(c.key, `athlete/0/activities?oldest=${from}&newest=${today()}`)).json();
    for (const x of acts) {
      if (!x.id || c.seen.includes(x.id)) continue;
      if (x.file_type && x.file_type !== 'fit') { icuSeen([x.id]); continue; }
      let buf; try { buf = await (await icuGet(c.key, `activity/${encodeURIComponent(x.id)}/file`)).arrayBuffer(); } catch (e) { if (e.st === 404) { icuSeen([x.id]); continue; } throw e; }
      let ss = [];
      try {
        if (new Uint8Array(buf, 0, 2).join() === '31,139') buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        ss = fitSessions(buf).filter(s => s.auto && !l.some(y => y.fitId === s.fitId));   // escalada, gym i córrer
        ss = ss.filter(s => { const o = fitHit(s.fitId); return o ? !o.ok : !(s.type === 'escalada' && (c.old || []).includes(x.id)); });   // les ja llegides amb totes les dades, o descartades, no tornen
      } catch { /* fitxer il·legible: no es torna a provar */ }
      if (ss.length) ss.forEach(s => { s.icu = x.id; l.push(s); }); else icuSeen([x.id]);
    }
  } catch (e) { err = icuErr(e); }
  icuBusy = false; icuMsg = err || (manual && !l.length ? 'Cap sessió nova' : '');
  if (l.length && icu() && icuFree()) impTake(l); else if (l.length) icuT = 0; else if (manual || tab === 'profile') render();
}
function setSessRpe(i, n) { S.sessions[i].rpe = n; save(); render(); }
function viewGarmin() {
  const on = icu();
  return `<div class="card"><h2>Rellotge Garmin</h2>
    ${on ? `<div class="pf-row"><span>Automàtic</span><b><button class="small" onclick="icuSync(true);icuWell(true)">Mira ara</button><button class="small" onclick="icuOff()">Desconnecta</button></b></div>`
      : `<label for="icukey">Clau d'intervals.icu</label><div class="icur"><input id="icukey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="primary" onclick="icuConnect()">Connecta</button></div>`}
    ${icuMsg ? `<p class="imp">${icuMsg}</p>` : ''}
    <label>A mà</label>
    <p class="muted" style="margin:0 0 8px">Garmin Connect web → activitat → ⋯ → Exportar original → tria el .zip o .fit</p>
    <button style="width:100%" onclick="$('fitfile').click()">Importar activitats</button>
    <input id="fitfile" type="file" accept=".fit,.zip" multiple style="display:none" onchange="importFit(this.files)">
    ${impMsg ? `<p class="imp">${impMsg}</p>` : ''}
  </div>`;
}
// ---------- Menjar: el xat de Claude apunta els àpats a un repositori privat de GitHub (un fitxer per dia) i Climb els hi agafa ----------
// La clau es guarda a part de les dades, com la del rellotge. S.food[dia] = { sha, l: [{ h, n, kcal, p, c, g }] }
const FD_KEY = 'climb-menjar', FD_REPO = `${/^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1] || 'xenonmorph0-glitch'}/climb-menjar`;
const FD_N = { kcal: ['kcal', 'kcal'], p: ['proteïna', 'g'], c: ['hidrats', 'g'], g: ['greix', 'g'] }, FD_F = { kcal: 'kcal', p: 'proteina', c: 'hidrats', g: 'greix' };
let fdBusy = false, fdT = 0, fdMsg = '', fdBack = 0, fdEd = null;   // fdBack: dies enrere a la targeta; fdEd: àpat que s'està corregint { d, i, v }
const fdKey = () => { try { return localStorage.getItem(FD_KEY) || ''; } catch { return ''; } };
const food = () => (S.food = S.food && typeof S.food === 'object' ? S.food : {});
const foodSum = d => { const l = (food()[d] || {}).l || []; return l.length ? l.reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, g: a.g + x.g }), { kcal: 0, p: 0, c: 0, g: 0 }) : null; };
async function fdApi(key, path, opt = {}) {
  const res = await fetch(`https://api.github.com/repos/${FD_REPO}${path}`, { ...opt, headers: { Authorization: 'Bearer ' + key, Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!res.ok) throw Object.assign(new Error('github'), { st: res.status });
  return res.json();
}
const fdErr = e => e.st === 401 ? 'La clau no és vàlida o ha caducat' : e.st === 403 ? 'La clau no té permís' : e.st === 404 ? 'No es troba el repositori climb-menjar' : e.st === 409 || e.st === 422 ? 'Havia canviat: torna-ho a provar' : 'No s\'ha pogut connectar';
const fdDec = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));
const fdEnc = t => { let s = ''; new TextEncoder().encode(t).forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
// El que escriu el xat no es dona mai per bo: noms curts i xifres dins d'uns límits
function fdParse(t) {
  const j = JSON.parse(t), l = Array.isArray(j) ? j : j && j.apats, n = (v, m) => Math.max(0, Math.min(m, Math.round(+v || 0)));
  if (!Array.isArray(l)) throw new Error('format');
  return l.filter(x => x && typeof x === 'object').slice(0, 40).map(x => ({ h: /^\d\d:\d\d$/.test(x.hora) ? x.hora : '', n: String(x.nom || 'Àpat').slice(0, 80), kcal: n(x.kcal, 9999), p: n(x.proteina, 999), c: n(x.hidrats, 999), g: n(x.greix, 999) }));
}
async function foodSync(manual) {
  const key = fdKey(); if (!key || fdBusy || fdEd || !navigator.onLine || (!manual && Date.now() - fdT < (fdFast > Date.now() ? 15e3 : 5 * 60e3))) return;
  fdBusy = true; fdT = Date.now(); if (manual) { fdMsg = 'Mirant…'; render(); }
  let n = 0, bad = 0, err = '';
  try {
    let dir; try { dir = await fdApi(key, '/contents/dies'); } catch (e) { if (e.st !== 404) throw e; await fdApi(key, ''); dir = []; }   // encara no hi ha cap dia, però el repositori hi és
    const F = food(), fs = dir.map(f => ({ d: (/^(\d{4}-\d\d-\d\d)\.json$/.exec(f.name) || [])[1], sha: f.sha })).filter(f => f.d), have = new Set(fs.map(f => f.d));
    Object.keys(F).forEach(d => { if (!have.has(d)) { delete F[d]; n++; } });
    const todo = fs.filter(f => !F[f.d] || F[f.d].sha !== f.sha);
    for (let i = 0; i < todo.length; i += 6) await Promise.all(todo.slice(i, i + 6).map(async f => {
      const r = await fdApi(key, `/contents/dies/${f.d}.json`); let l; try { l = fdParse(fdDec(r.content)); } catch { bad++; return; }
      F[f.d] = { sha: r.sha, l }; n++;
    }));
  } catch (e) { err = fdErr(e); }
  fdBusy = false; if (n) save();
  fdMsg = err || (bad ? `${bad} ${bad === 1 ? 'dia no es pot llegir' : 'dies no es poden llegir'}` : manual ? 'Al dia' : '');
  if (manual || (n && !itvRun && !mp && !wz && !almS && !testOpen && (tab === 'home' || tab === 'health'))) render();
}
async function foodConnect() {
  const key = $('fdkey').value.trim(); if (!key || fdBusy) return;
  if (!/^[\x21-\x7e]+$/.test(key)) { fdMsg = 'La clau no és vàlida'; return render(); }
  fdBusy = true; fdMsg = 'Connectant…'; render();
  try { await fdApi(key, ''); localStorage.setItem(FD_KEY, key); fdMsg = ''; } catch (e) { fdMsg = fdErr(e); }
  fdBusy = false; render(); if (fdKey()) foodSync(true);
}
function foodOff() { localStorage.removeItem(FD_KEY); fdMsg = ''; render(); }
const FD_TXT = () => `Porta el registre del que menjo. Quan et digui què he menjat, o te n'enviï una foto, estima'n les calories, la proteïna, els hidrats i el greix, i desa-ho amb el connector de GitHub.

On: repositori privat ${FD_REPO}, un fitxer per dia: dies/AAAA-MM-DD.json (dia i hora d'Espanya).
Si el fitxer del dia ja existeix, llegeix-lo abans i conserva tots els àpats que hi ha; si no, crea'l. No toquis cap altre fitxer ni cap altre repositori.

Format exacte, amb números enters (kcal, i grams per a la resta):
{"apats":[{"hora":"14:30","nom":"Arròs amb pollastre","kcal":650,"proteina":40,"hidrats":80,"greix":15}]}

Un element per àpat, amb el nom curt. Pregunta'm les quantitats només si canvien molt el resultat. Si et demano corregir o esborrar un àpat, canvia'l al fitxer. Respon en una línia: què has apuntat i el total del dia. Si no ho has pogut desar, digues-m'ho.`;
async function foodCopy() { try { await navigator.clipboard.writeText(FD_TXT()); toast('Instruccions copiades'); } catch { toast('No s\'ha pogut copiar'); } }
// Foto i text cap al xat de Claude: el menú de compartir del mòbil ho obre a la seva app, amb les instruccions al darrere
let fdNew = { t: '', f: null, u: '' }, fdFast = 0;   // fdFast: fins quan es mira sovint si ja ha arribat l'àpat
async function fdPic(file) {
  if (!file) return;
  try {   // es redueix i es torna a desar: així pesa poc i no porta la ubicació
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close();
    const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); if (!bl) throw new Error('foto');
    fdPicOff(true); fdNew.f = new File([bl], 'menjar.jpg', { type: 'image/jpeg' }); fdNew.u = URL.createObjectURL(bl); render();
  } catch { toast('No s\'ha pogut llegir la foto'); }
}
function fdPicOff(quiet) { if (fdNew.u) URL.revokeObjectURL(fdNew.u); fdNew.f = null; fdNew.u = ''; if (!quiet) render(); }
const fdMsgTxt = () => { const n = new Date(), t = fdNew.t.trim(); return `He menjat (${dmy(today())}, ${pad2(n.getHours())}:${pad2(n.getMinutes())}): ${t || 'el que surt a la foto'}\n\n${FD_TXT()}`; };
async function fdSend() {
  if (!fdNew.t.trim() && !fdNew.f) return toast('Fes una foto o escriu què has menjat');
  const text = fdMsgTxt(), data = fdNew.f ? { text, files: [fdNew.f] } : { text };
  const cp = navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, () => false) : Promise.resolve(false);   // per si l'app de Claude només agafa la foto
  if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
    try { await navigator.share(data); } catch (e) { if (e.name !== 'AbortError') toast('No s\'ha pogut compartir'); return; }
    if (fdNew.f && await cp) toast('Si el text no hi surt, enganxa\'l');
  } else {
    const w = window.open('https://claude.ai/new', '_blank'); if (w) w.opener = null;
    toast(!await cp ? 'No s\'ha pogut copiar el text' : fdNew.f ? 'Text copiat: enganxa\'l i afegeix-hi la foto' : 'Text copiat: enganxa\'l al xat'); if (fdNew.f) return;
  }
  fdFast = Date.now() + 15 * 60e3; fdPicOff(true); fdNew.t = ''; fdBack = 0; render();
}
function viewFoodNew() {
  return `<div class="card fdnew"><h2>Què has menjat?</h2>
    <textarea rows="2" maxlength="600" aria-label="Què has menjat" placeholder="Arròs amb pollastre, un plat gran" oninput="fdNew.t=this.value">${esc(fdNew.t)}</textarea>
    <div class="fdph">${fdNew.u ? `<img src="${fdNew.u}" alt="Foto del menjar"><button aria-label="Treure la foto" onclick="fdPicOff()">${ic('x')}</button>` : ''}</div>
    <div class="row"><button onclick="$('fdcam').click()">${ic('cam')}Foto</button><button onclick="$('fdgal').click()">${ic('img')}Galeria</button></div>
    <button class="primary" style="width:100%;margin-top:10px" onclick="fdSend()">Enviar a Claude</button>
    <input id="fdcam" type="file" accept="image/*" capture="environment" style="display:none" onchange="fdPic(this.files[0]);this.value=''"><input id="fdgal" type="file" accept="image/*" style="display:none" onchange="fdPic(this.files[0]);this.value=''"></div>`;
}
function viewFoodSet() {
  return `<div class="card"><h2>Menjar</h2>
    ${fdKey() ? `<div class="pf-row"><span>Automàtic</span><b><button class="small" onclick="foodSync(true)">Mira ara</button><button class="small" onclick="foodOff()">Desconnecta</button></b></div>
      <button style="width:100%;margin-top:10px" onclick="foodCopy()">Copiar instruccions per a Claude</button>`
      : `<label for="fdkey">Clau de GitHub</label><div class="icur"><input id="fdkey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="primary" onclick="foodConnect()">Connecta</button></div>`}
    ${fdMsg ? `<p class="imp">${fdMsg}</p>` : ''}</div>`;
}
// Targeta de l'inici: el total del dia i els àpats; en tocar-ne un, es pot corregir o esborrar
const fdDay = () => ymd(dayBack(fdBack));
function foodGo(n) { fdBack = Math.max(0, Math.min(60, fdBack + n)); fdEd = null; render(); }
function foodEdit(i) { const d = fdDay(); fdEd = fdEd && fdEd.i === i ? null : { d, i, v: { ...food()[d].l[i] } }; render(); }
async function foodSave(del) {
  const e = fdEd, o = e && food()[e.d]; if (!o || fdBusy) return;
  const key = fdKey(); if (!key || !navigator.onLine) return toast(key ? 'Cal connexió' : 'Connecta el menjar al perfil');
  const l = o.l.slice(), num = (v, m) => Math.max(0, Math.min(m, Math.round(+v || 0)));
  if (del) l.splice(e.i, 1); else l[e.i] = { ...e.v, n: String(e.v.n).trim().slice(0, 80) || 'Àpat', kcal: num(e.v.kcal, 9999), p: num(e.v.p, 999), c: num(e.v.c, 999), g: num(e.v.g, 999) };
  fdBusy = true; let err = null;
  try {
    const body = JSON.stringify({ apats: l.map(x => ({ hora: x.h, nom: x.n, kcal: x.kcal, proteina: x.p, hidrats: x.c, greix: x.g })) }, null, 1);
    const r = await fdApi(key, `/contents/dies/${e.d}.json`, { method: 'PUT', body: JSON.stringify({ message: `Climb: ${e.d}`, content: fdEnc(body), sha: o.sha }) });
    food()[e.d] = { sha: r.content.sha, l }; save();
  } catch (x) { err = x; }
  fdBusy = false; if (err) { toast(fdErr(err)); if (err.st === 409 || err.st === 422) { fdEd = null; foodSync(true); } return; }
  fdEd = null; render(); toast(del ? 'Àpat esborrat' : 'Àpat corregit');
}
function viewFood() {
  if (!fdKey() && !Object.keys(food()).length) return '';
  const wk = [...Array(7)].map((_, i) => ymd(dayBack(fdBack + 6 - i))), kc = wk.map(x => (foodSum(x) || {}).kcal || 0), mx = Math.max(1, ...kc);
  const d = fdDay(), l = (food()[d] || {}).l || [], s = foodSum(d), nm = fdBack === 0 ? 'Avui' : fdBack === 1 ? 'Ahir' : chDay(d);
  const ed = () => `<div class="fded"><input aria-label="Nom" maxlength="80" value="${esc(fdEd.v.n)}" oninput="fdEd.v.n=this.value"><div>${Object.entries(FD_N).map(([k, [n]]) => `<label>${n}<input type="number" inputmode="numeric" min="0" value="${fdEd.v[k]}" oninput="fdEd.v.${k}=this.value"></label>`).join('')}</div>
    <div class="row"><button onclick="foodSave(true)">Esborrar</button><button class="primary" onclick="foodSave()">Desar</button></div></div>`;
  return `<div class="card foodc"><div class="cardhead"><h2>Nutrició</h2><span class="fdnav"><button aria-label="Dia anterior" onclick="foodGo(1)">${ic('left')}</button><b>${nm}</b><button aria-label="Dia següent" ${fdBack ? '' : 'disabled'} onclick="foodGo(-1)">${ic('right')}</button></span></div>
    ${s || kc.some(Boolean) ? `<div class="wsl"><div><b>${s ? fmtN(s.kcal) : '—'}</b><span>kcal</span></div><div class="wnit" aria-hidden="true">${wk.map((x, i) => `<i class="${kc[i] ? '' : 'no'}" data-t="${chDay(x)}" data-v="${kc[i] ? fmtN(kc[i]) : '—'}"><u style="height:${kc[i] ? Math.max(10, kc[i] / mx * 78) : 6}%;background:#f2c14e"></u><small>${'dg dl dt dc dj dv ds'.split(' ')[new Date(x + 'T12:00').getDay()]}</small></i>`).join('')}</div></div>` : ''}
    ${s ? `<div class="wmt" style="--n:3">${['p', 'c', 'g'].map(k => `<div><b>${fmtN(s[k])}<small> g</small></b><span>${FD_N[k][0]}</span></div>`).join('')}</div>
    <div class="fdl">${l.map((x, i) => { const on = fdEd && fdEd.d === d && fdEd.i === i; return `<button aria-expanded="${!!on}" onclick="foodEdit(${i})"><small>${x.h}</small><span>${esc(x.n)}</span><em>${fmtN(x.kcal)}</em></button>${on ? ed() : ''}`; }).join('')}</div>` : '<p class="muted fdno">Res apuntat</p>'}</div>`;
}
// Gràfiques del menjar: la mitjana és dels dies apuntats, perquè un dia sense apuntar no compti com a zero
function chFood(B) {
  const D = Object.keys(food()).filter(d => foodSum(d) && ago(d) >= 0 && ago(d) < B.R); if (!D.length) return '';
  const T = Object.fromEntries(D.map(d => [d, foodSum(d)])), mean = (l, k) => l.length ? avg(l.map(d => T[d][k])) : 0, bs = [...Array(B.n)].map(() => []); D.forEach(d => { const i = B.idx(ago(d)); if (bs[i]) bs[i].push(d); });
  const col = (title, k, c, u) => { const v = bs.map(l => mean(l, k)); return chCard(title, chCols(v, v.map(() => ''), v.map((x, i) => `${B.lab(i)}: ${x ? `${fmtN(x)} ${u}` : 'sense apuntar'}`), () => c) + chAxis(B), `Mitjana: ${fmtN(mean(D, k))} ${u} al dia`).replace('class="card chc"', 'class="card chc fdch"'); };
  const g = [['Proteïna', 'p', 4, '#3fd1a4'], ['Hidrats', 'c', 4, '#f2c14e'], ['Greix', 'g', 9, '#a46ad6']].map(([n, k, f, c]) => [n, mean(D, k), mean(D, k) * f, c]), tot = g.reduce((a, x) => a + x[2], 0);
  const L = {}; acts(0, 15).forEach(a => { L[a.date] = (L[a.date] || 0) + a.load; });
  const X = [...Array(14)].map((_, i) => ymd(dayBack(13 - i))), kc = X.map(d => (foodSum(d) || {}).kcal || 0), ld = X.map(d => L[d] || 0), sl = X.map(d => (well()[d] || {}).sl || 0), hm = h => fmtH(h).replace(/<[^>]+>/g, '');
  const tip = i => [`${chDay(X[i])}: ${kc[i] ? fmtN(kc[i]) + ' kcal' : 'sense apuntar'}`, `${Math.round(ld[i])} d'esforç`, sl[i] ? `${hm(sl[i])} de son` : ''].filter(Boolean).join(', ');
  const r = (n, v, lab, c) => `<p class="efl">${n}</p>${chCols(v, X.map(lab), X.map((_, i) => tip(i)), () => c)}`, no = () => '';
  return col('Calories', 'kcal', '#f2c14e', 'kcal') + col('Proteïna', 'p', '#3fd1a4', 'g')
    + (tot ? chCard('Repartiment', `<div class="mbars">${g.map(([n, v, k, c]) => `<div class="chrow chh" style="--mc:${c}"><b>${n}</b><span><u style="width:${k / tot * 100}%"></u></span><em>${Math.round(k / tot * 100)} %</em></div>`).join('')}</div>`, `Al dia: ${g.map(x => `${Math.round(x[1])} g`).join(' · ')}`) : '')
    + (kc.filter(Boolean).length > 1 ? chCard('Menjar, esforç i son', r('Calories', kc, no, '#f2c14e') + r('Esforç', ld, sl.some(Boolean) ? no : (d => +d.slice(8)), 'var(--accent)') + (sl.some(Boolean) ? r('Son', sl, d => +d.slice(8), '#3fd1a4') : ''), 'Últims 14 dies').replace('class="card chc"', 'class="card chc ef2 fdch"') : '');
}
// ---------- Salut: primer la nutrició, després el son i la resta del rellotge ----------
function viewHealth() {
  const B = chBuckets(), g = chFood(B) + chEffect(B) + chWell(B) + chSleep();
  const seg = `<div class="seg chrange">${[[30, '30 dies'], [91, '3 mesos'], [366, '1 any']].map(([v, n]) => `<button class="${chR === v ? 'on' : ''}" aria-pressed="${chR === v}" onclick="chR=${v};render()">${n}</button>`).join('')}</div>`;
  const off = [[!fdKey(), 'Connecta el menjar'], [!icu(), 'Connecta el rellotge']].filter(x => x[0]);
  return viewFoodNew() + viewFood() + viewWell() + (off.length ? `<div class="card fdoff">${off.map(x => `<button onclick="go('profile');setTimeout(()=>{const e=$('${x[1].endsWith('menjar') ? 'fdkey' : 'icukey'}');if(e)e.scrollIntoView({block:'center'})},60)">${x[1]}${ic('right')}</button>`).join('')}</div>` : '') + (g ? seg + g : '');
}
// Fila de dades de Garmin a l'historial: pulsacions, calories, gràfica i esforç editable
const fmtPace = p => `${Math.floor(p / 60)}:${pad2(Math.round(p % 60))}`, fmtSec = s => s >= 60 ? `${Math.floor(s / 60)}:${pad2(Math.round(s % 60))}` : `${Math.round(s)} s`;
const Z_COL = COS_C.map(c => `rgb(${c})`);
// Resum de les dades del rellotge: xifres segons el tipus, zones de pols i la corba del pols
function wgStats(g, min) {
  const st = [], add = (v, n) => st.push(`<div class="stat"><b>${v}</b><span>${n}</span></div>`), h = g.hrs || [];
  if (g.km) add(`${String(g.km.toFixed(1)).replace('.', ',')}<small> km</small>`, 'distància'); if (g.pace) add(fmtPace(g.pace), 'min/km'); if (g.up) add(`${g.up}<small> m</small>`, 'desnivell');
  if (g.act) { const m = Math.max(1, Math.round(g.act / 60)); add(chMin(m), 'actiu'); add(chMin(Math.max(0, min - m)), 'descans'); add(`${Math.min(100, Math.round(g.act / 60 / min * 100))}<small> %</small>`, 'del temps'); }
  if (g.sets) add(g.sets, 'sèries'); if (g.reps) add(g.reps, 'repeticions'); if (g.kg) add(`${g.kg}<small> kg</small>`, 'pes mogut');
  if (g.avg) add(g.avg, 'pols mitjà'); if (g.max) add(g.max, 'pols màxim'); if (g.kcal) add(g.kcal, 'kcal'); if (g.tries) add(g.tries, g.tries === 1 ? 'intent' : 'intents');
  let spark = '';
  if (h.length > 1) { const lo = Math.min(...h), hi = Math.max(...h), vr = hi - lo || 1;
    const at = k => { const m = Math.round(k / (h.length - 1) * (min || 0)); return m >= 60 ? `${Math.floor(m / 60)} h ${pad2(m % 60)}` : `${m} min`; };
    spark = `<div class="scrw"><p class="chr" aria-live="polite">Pols durant la sessió</p><div class="scr"><svg class="hrchart" viewBox="0 0 300 46" preserveAspectRatio="none" role="img" aria-label="Pulsacions durant la sessió"><polyline points="${h.map((x, k) => `${(k / (h.length - 1) * 300).toFixed(1)},${(42 - (x - lo) / vr * 38).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--accent-soft)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>${h.map((x, k) => chDot(k / (h.length - 1), (42 - (x - lo) / vr * 38) / 46, `${at(k)}: ${Math.round(x)} ppm`)).join('')}</div></div>`; }
  const zt = (g.z || []).reduce((a, b) => a + b, 0);
  return `${st.length ? `<div class="stats wgst">${st.join('')}</div>` : ''}${spark}${zt ? `<div class="wgz" role="img" aria-label="Zones de pols: ${g.z.map((x, i) => `zona ${i + 1}, ${Math.round(x)} min`).join('; ')}">${g.z.map((x, i) => x ? `<i style="flex:${x};background:${Z_COL[i]}"></i>` : '').join('')}</div><div class="wkl"><span>pols suau</span><span>pols fort</span></div>` : ''}`;
}
function garminRow(s, i) {
  const l = partsOf(s).filter(p => p.garmin);
  return `${l.length === 1 ? wgStats(l[0].garmin, l[0].min) : l.map(p => `<details class="vdet pdet"><summary><b>${KN[p.k]}</b><small class="muted">${p.min} min${p.garmin.avg ? ` · ♥ ${p.garmin.avg}` : ''}</small>${ic('right')}</summary>${wgStats(p.garmin, p.min)}</details>`).join('')}
    <label style="margin-top:8px">Esforç</label>${slider('rpe-' + i, s.rpe || 5, `S.sessions[${i}].rpe=+this.value;save()`, 'render()')}`;
}
// Gràfiques del rellotge
const wgSegs = () => S.sessions.flatMap(s => segs(s).reverse());
const wgIn = (B, f) => wgSegs().filter(s => { const g = ago(s.date); return s.garmin && g >= 0 && g < B.R && f(s); });
const wgCols = (title, l, v, tip, read, col) => l.length ? chCard(title, chCols(l.slice(0, 14).reverse().map(v), l.slice(0, 14).reverse().map(s => +s.date.slice(8)), l.slice(0, 14).reverse().map(s => `${chDay(s.date)}: ${tip(s)}`), () => col), read) : '';
function chWatch(B) {
  const sum = (l, f) => l.reduce((a, s) => a + (f(s) || 0), 0), row = (c, n, w, t) => `<div class="chrow chh" style="--mc:${c}"><b>${n}</b><span><u style="width:${w}%"></u></span><em>${t}</em></div>`;
  const z = [0, 0, 0, 0, 0]; wgIn(B, s => s.garmin.z).forEach(s => s.garmin.z.forEach((x, i) => z[i] += x)); const zt = z.reduce((a, b) => a + b, 0), zm = Math.max(...z);
  const cl = wgIn(B, s => s.type === 'escalada' && s.garmin.act), run = wgIn(B, s => s.garmin.km), gy = wgIn(B, s => s.type === 'gym' && s.garmin.reps), kg = gy.filter(s => s.garmin.kg);
  const mn = l => sum(l, s => s.duration);
  const by = {}; S.sessions.filter(s => { const g = ago(s.date); return g >= 0 && g < B.R; }).forEach(s => (s.climbs || []).forEach(c => { if (c.sec) { const k = c.grade.split(' ')[0]; (by[k] = by[k] || []).push(c); } }));
  const ks = Object.keys(COLORS).filter(k => by[k]), av = (l, k) => { const v = l.filter(x => x[k]); return v.length ? v.reduce((a, x) => a + x[k], 0) / v.length : 0; }, sm = Math.max(1, ...ks.map(k => av(by[k], 'sec')));
  return (zt ? chCard('Zones de pols', `<div class="mbars">${['Molt suau', 'Suau', 'Mitjana', 'Forta', 'Màxima'].map((n, i) => row(Z_COL[i], n, z[i] / zm * 100, chMin(z[i]))).join('')}</div>`, `Fort o més: ${Math.round((z[3] + z[4]) / zt * 100)} % del temps`) : '')
    + wgCols('Temps escalant', cl, s => Math.round(s.garmin.act / 60 * 10) / 10, s => `${chMin(Math.round(s.garmin.act / 60))} escalant de ${chMin(s.duration)}`, cl.length ? `Escales el ${Math.round(sum(cl, s => s.garmin.act / 60) / sum(cl, s => s.duration) * 100)} % del temps` : '', 'var(--accent-soft)')
    + (ks.length ? chCard('Temps i pols per color', `<div class="mbars wgc">${ks.map(k => row(COLORS[k], k, av(by[k], 'sec') / sm * 100, `${fmtSec(av(by[k], 'sec'))}${av(by[k], 'hr') ? ` · ♥ ${Math.round(av(by[k], 'hr'))}` : ''}`)).join('')}</div>`, 'Mitjana de cada via feta') : '')
    + wgCols('Córrer', run, s => s.garmin.km, s => `${String(s.garmin.km).replace('.', ',')} km${s.garmin.pace ? ` a ${fmtPace(s.garmin.pace)} min/km` : ''}`, run.length ? `${sum(run, s => s.garmin.km).toFixed(1).replace('.', ',')} km · ${fmtPace(sum(run, s => s.duration * 60) / sum(run, s => s.garmin.km))} min/km de mitjana` : '', ACT_COL.correr)
    + (kg.length ? wgCols('Pes mogut al gym', kg, s => s.garmin.kg, s => `${s.garmin.kg} kg en ${s.garmin.sets} sèries`, `Total: ${sum(kg, s => s.garmin.kg)} kg`, ACT_COL.gym) : wgCols('Repeticions al gym', gy, s => s.garmin.reps, s => `${s.garmin.reps} en ${s.garmin.sets} sèries`, `Total: ${sum(gy, s => s.garmin.reps)}`, ACT_COL.gym));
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
  a.download = `escalada-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  S.lastExport = today(); save(); render();
}
function importData(f) {
  if (!f) return;
  f.text().then(t => {
    const d = JSON.parse(t); if (!validData(d)) throw 0;
    localStorage.setItem(KEY_PRE, JSON.stringify(S));   // per poder desfer la importació
    S = Object.assign(blank(), d); save(); go('home'); toast(`Dades importades · ${S.sessions.length} sessions`);
  }).catch(() => toast('Fitxer no vàlid: no s\'ha canviat res'));
  const i = $('imp'); if (i) i.value = '';
}
function undoImport() {
  const d = readData(KEY_PRE); if (!d) return;
  S = Object.assign(blank(), d); localStorage.removeItem(KEY_PRE); save(); go('home'); toast('Dades d\'abans recuperades');
}

// Actualització automàtica: busca una versió nova en obrir l'app, en tornar-hi i cada 30 min; quan n'hi ha, recarrega
// sola (però mai enmig d'una sessió o de l'escalfament: espera que acabis)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  let updatePending = false;
  const idle = () => !testOpen && !hurtNew && !fdNew.t && !fdNew.f && !fdEd && !S.active && !picking && !wz && !itvRun && !mp && !almS && !document.body.classList.contains('gopen');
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
// ---------- Sessió que arriba del rellotge (garmin/): el rellotge obre l'app amb #w=1.inici.segons.vies.pols mitjà.màxim.gràfica.control ----------
// Vies: 3 lletres cada una (grau en base 36, estil b/a, resultat f/s/n). S'obre la pantalla d'acabar perquè la revisis i la desis
function watchParse(t) {
  const p = t.split('.'), body = p.slice(0, 7).join('.'), sum = [...body].reduce((a, c) => a + c.charCodeAt(0), 0) % 9973;
  if (p.length !== 8 || p[0] !== '1' || +p[7] !== sum) return null;
  const st = +p[1], du = +p[2], now = Date.now() / 1000; if (!(st > 1.6e9 && st < now + 300 && du > 0 && du <= 86400)) return null;
  const climbs = (p[3].match(/.../g) || []).map(c => ({ grade: GRADES[parseInt(c[0], 36)], style: { b: 'bloc', a: 'autos' }[c[1]], result: { f: 'flash', s: 'semiflash', n: 'noflash' }[c[2]], first: false })).filter(c => c.grade && c.style && c.result);
  const hr = v => v > 29 && v < 241 ? v : null, hrs = (p[6].match(/../g) || []).slice(0, 120).map(x => parseInt(x, 16)).filter(hr);
  return { st: st * 1000, du, climbs, garmin: hr(+p[4]) ? { avg: hr(+p[4]), max: hr(+p[5]), kcal: null, hrs } : null };
}
function watchIn() {
  const m = /[#?&]w=([0-9a-z.]+)/i.exec(location.hash + location.search); if (!m) return false;
  history.replaceState(null, '', location.pathname);
  const w = watchParse(m[1]); if (!w) { toast('No s\'ha pogut llegir la sessió del rellotge'); return false; }
  if (S.sessions.some(s => s.id === w.st) || (S.active && S.active.id === w.st)) { toast('Aquesta sessió ja la tens'); return false; }
  if (S.active) {   // ja n'hi ha una en marxa al mòbil: la del rellotge es desa directament
    S.sessions.push({ id: w.st, date: ymd(new Date(w.st)), type: 'escalada', warmup: null, climbs: w.climbs, exercises: [], duration: Math.max(1, Math.round(w.du / 60)), rpe: 5, fatigue: 5, ...(w.garmin ? { garmin: w.garmin } : {}) });
    S.sessions.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.id - x.id)); save(); toast('Sessió del rellotge desada'); return false;
  }
  S.active = { id: w.st, date: ymd(new Date(w.st)), start: w.st, endAt: w.st + w.du * 1000, last: Date.now(), watch: true, fin: true, type: 'escalada', climbs: w.climbs, exercises: [], warmup: null, ...(w.garmin ? { garmin: w.garmin } : {}) };
  save(); toast('Sessió del rellotge rebuda'); return true;
}
window.addEventListener('hashchange', () => { if (watchIn()) go('session'); });
// Si l'app és oberta en dos llocs alhora (pestanya i icona), l'una agafa el que desa l'altra
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue && !itvRun && !mp) { S = load(); render(); } });

openMark(); document.addEventListener('visibilitychange', openMark);
idleCheck(); dailyCopy(); watchIn();
if (!S.testDay) { S.testDay = Math.min(26, new Date().getDate()); save(); }
go(S.active ? 'session' : 'home');
setInterval(() => { remindCheck(); homeRemind(); testRemind(); }, 30000); remindCheck(); testRemind(); testSync();
// Cerca en obrir l'app o tornar-hi; si en aquell moment no toca (sessió en marxa, alarma, un full obert), ho torna a provar al cap de pocs segons
icuSync(); document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (Date.now() - icuT > 20e3) icuT = 0; if (Date.now() - wellT > 60e3) wellT = 0; if (Date.now() - fdT > 20e3) fdT = 0; icuSync(); icuWell(); foodSync(); } }); setInterval(() => { if (!document.hidden) { icuSync(); icuWell(); foodSync(); } }, 4000); icuWell(); foodSync();
setTimeout(sumCheck, 1500);   // deixa temps a l'alarma: si està sonant, el resum espera
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(sumCheck, 1500); });
