// Courseware Studio front end. Plain ES modules, no build step.
import { initSearch } from './search.js';
import { initCalendar, upcoming } from './calendar.js';
import { initGames, playQuiz } from './games.js';
import { initJr, jr } from './jr.js';
import { lineFor } from './jr-lines.js';
import { initVoice } from './voice.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// iPad and phones (iPadOS says "Macintosh", so also check for touch)
const IS_TOUCH = /iPad|iPhone|Android/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
// "Open in Office" only works when the app runs on this Windows PC
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (!res.ok) {
    let msg = `${res.status}`;
    try { msg = (await res.json()).error || msg; } catch { /* keep */ }
    throw new Error(msg);
  }
  return res;
}
export const getJson = async (p, o) => (await api(p, o)).json();
export function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = `toast${err ? ' err' : ''}`; t.textContent = msg;
  $('#toasts').append(t); setTimeout(() => t.remove(), err ? 7000 : 3800);
}

export const state = { status: null, plan: null, result: null, history: [], rating: 0 };
const DATA_POOL = 'https://claude.ai/artifact/349iL8pYS7UjB6NuGRkph1';
const PROV_NAMES = { auto: 'Auto (best one)', gemini: 'Gemini', mistral: 'Mistral', deepseek: 'DeepSeek', openai: 'ChatGPT', claude: 'Claude', qwen: 'Qwen', glm: 'GLM', mock: 'Offline test' };

// ---------- theme ----------
$$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('cs-theme', t); } catch { /* private mode */ }
  jr.line(t === 'dark' ? 'dark' : 'light');
}));

// ---------- routing ----------
const VIEWS = ['home', 'studio', 'search', 'calendar', 'games', 'library', 'memory', 'ai'];
const onEnter = {};
export function go(view) {
  if (view === 'landing') { $('#landing').hidden = false; $('#app').hidden = true; history.replaceState(null, '', '#'); window.scrollTo(0, 0); return; }
  if (!VIEWS.includes(view)) view = 'home';
  $('#landing').hidden = true; $('#app').hidden = false;
  $$('.view').forEach((v) => { v.hidden = v.dataset.view !== view; });
  $$('.rail-nav a').forEach((a) => a.classList.toggle('on', a.dataset.go === view));
  if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
  $('#main').focus({ preventScroll: true }); window.scrollTo(0, 0);
  onEnter[view]?.();
  jr.context(view);
}
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go],[data-enter]');
  if (!g) return;
  e.preventDefault();
  go(g.dataset.go || g.dataset.enter);
});
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v) go(v); });

// ---------- landing ----------
function renderLanding() {
  $('#landWeeks').innerHTML = state.plan.weeks.map((w) => `<li class="${/exam/i.test(w.title) ? 'exam' : ''}"><span>${esc(w.title)}</span><b>${w.week}</b></li>`).join('');
  const pics = [
    ['12_smeot_workshop_students.png', 'Students at work'], ['03_onrobot_gripper.jpg', 'OnRobot gripper'], ['04_tablet_screen.jpg', 'Teach pendant'],
    ['station_1.jpg', 'The ball station'], ['05_pen_tool.jpg', 'Pen tool'], ['09_smeot_student_panel.jpg', 'I/O panel'],
    ['10_smeot_teacher_sensor.jpg', 'Sensor lesson'], ['station_3.jpg', 'Turntable'], ['11_smeot_building.png', 'SMEOT Hengelo'], ['station_5.jpg', 'Trays'],
  ];
  $('#landGallery').innerHTML = pics.map(([f, c]) => `<figure><img src="/img/${f}" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('');
}

// ---------- providers ----------
function provOptions() {
  const s = state.status.providers;
  const list = ['auto', 'gemini', 'mistral', 'deepseek', 'glm', 'openai', 'claude', 'qwen', 'mock'];
  $$('select.prov').forEach((sel) => {
    const img = sel.classList.contains('img');
    const opts = (img ? ['auto', 'gemini', 'openai', 'mock'] : list).map((p) => {
      const ready = p === 'auto' ? s.auto.ready : s[p]?.ready;
      return `<option value="${p}" ${ready || p === 'mock' ? '' : 'disabled'}>${PROV_NAMES[p]}${ready || p === 'mock' || p === 'auto' ? '' : ' (no key)'}</option>`;
    });
    if (sel.classList.contains('none') || img) opts.push('<option value="none">Skip this step</option>');
    sel.innerHTML = opts.join('');
    sel.value = s.auto.ready ? 'auto' : 'mock';
  });
  $('#provDot').classList.toggle('ok', s.auto.ready);
  $('#provDot').title = s.auto.ready ? `AI ready: ${s.auto.order.filter((p) => s[p]?.ready).join(', ')}` : 'No AI key yet';
}

// ---------- home ----------
const COLORS = ['#1b2a4a', '#0093d0', '#adafb2', '#2e9e6a', '#d99a1e', '#6f86b5', '#5a6b7f'];
function kindOf(part) {
  const p = part.toLowerCase();
  if (/break|pauze|lunch/.test(p)) return 'Break';
  if (/safety|veilig/.test(p)) return 'Safety';
  if (/exam|test|quiz|check|assess/.test(p)) return 'Check';
  if (/theory|explain|demo|intro|instruct/.test(p)) return 'Theory';
  return 'Practice';
}
function chartWeeks() {
  const kinds = ['Theory', 'Practice', 'Safety', 'Check', 'Break'];
  const col = { Theory: '#6f86b5', Practice: 'var(--blue)', Safety: '#c0392b', Check: '#2e9e6a', Break: 'var(--alu)' };
  const W = 640, H = 230, pad = 34, bw = (W - pad) / state.plan.weeks.length;
  const max = Math.max(...state.plan.weeks.map((w) => w.schedule.reduce((a, s) => a + Number(s.min || 0), 0)), 240);
  let bars = '';
  state.plan.weeks.forEach((w, i) => {
    let y = H - 24;
    for (const s of w.schedule) {
      const h = (Number(s.min || 0) / max) * (H - 40);
      y -= h;
      const k = kindOf(s.part);
      bars += `<rect class="bar" data-wk="${w.week}" x="${pad + i * bw + 8}" y="${y}" width="${bw - 16}" height="${Math.max(h - 1.5, 0)}" rx="3" fill="${col[k]}"><title>Week ${w.week} · ${s.min} min · ${esc(s.part)}</title><animate attributeName="height" from="0" to="${Math.max(h - 1.5, 0)}" dur=".7s" fill="freeze"/></rect>`;
    }
    bars += `<rect class="wk-hit" data-wk="${w.week}" x="${pad + i * bw + 2}" y="8" width="${bw - 4}" height="${H - 30}" rx="8"/><text class="axis" x="${pad + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">W${w.week}</text>`;
  });
  const grid = [0, 60, 120, 180, 240].map((m) => { const y = H - 24 - (m / max) * (H - 40); return `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/><text class="axis" x="0" y="${y + 4}">${m}</text>`; }).join('');
  $('#chartWeeks').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Minutes per block for each week">${grid}${bars}</svg><div class="legend">${kinds.map((k) => `<span><i style="background:${col[k]}"></i>${k}</span>`).join('')}</div>`;
  $('#weekSeg').innerHTML = state.plan.weeks.map((w) => `<button type="button" role="tab" data-wk="${w.week}">${w.week}</button>`).join('');
  const pickWeek = (n) => {
    const w = state.plan.weeks.find((x) => x.week === Number(n)); if (!w) return;
    state.homeWeek = w.week;
    $$('#chartWeeks [data-wk]').forEach((r) => r.classList.toggle('dim', r.dataset.wk !== String(w.week) && r.classList.contains('bar')));
    $$('#chartWeeks .wk-hit').forEach((r) => r.classList.toggle('on', r.dataset.wk === String(w.week)));
    $$('#weekSeg button').forEach((b) => b.setAttribute('aria-selected', b.dataset.wk === String(w.week)));
    const total = w.schedule.reduce((a, s) => a + Number(s.min || 0), 0);
    $('#weekDetail').innerHTML = `<h3>Week ${w.week}</h3><p class="wk-title">${esc(w.title)}</p><ol class="wk-blocks">${w.schedule.map((s) => `<li style="--w:${(Number(s.min || 0) / total) * 100}%" class="k-${kindOf(s.part).toLowerCase()}"><span>${esc(s.part)}</span><b>${s.min} min</b></li>`).join('')}</ol>${w.goals?.length ? `<p class="muted small"><b>Goals:</b> ${w.goals.map(esc).join(' · ')}</p>` : ''}<button class="btn btn-primary btn-sm" data-make-week="${w.week}">Make a lesson for week ${w.week}</button>`;
  };
  $('#chartWeeks').onclick = (e) => { const t = e.target.closest('[data-wk]'); if (t) pickWeek(t.dataset.wk); };
  $('#chartWeeks').onmouseover = (e) => { const t = e.target.closest('[data-wk]'); if (t) pickWeek(t.dataset.wk); };
  $('#weekSeg').onclick = (e) => { const t = e.target.closest('[data-wk]'); if (t) pickWeek(t.dataset.wk); };
  pickWeek(state.homeWeek || 1);
}
// Jump to the Studio with a week (and material) already picked.
function makeIn(week, mat) {
  go('studio');
  setTimeout(() => { $(`#weekPick [data-week="${week}"]`)?.click(); if (mat) $(`#matPick [data-mat="${mat}"]`)?.click(); $('#form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-make-week]'); if (b) makeIn(b.dataset.makeWeek, b.dataset.makeMat); });

const COV_MATS = [['lesson_plan', 'Lesson plan'], ['information_sheet', 'Info sheet'], ['worked_example', 'Example'], ['practical_assignment', 'Practical'], ['troubleshooting', 'Faults'], ['slides', 'Slides'], ['quiz', 'Quiz'], ['practice_exam', 'Practice exam']];
function coverage() {
  const count = {};
  for (const h of state.history) { const k = `${h.week}|${h.material}`; count[k] = (count[k] || 0) + 1; }
  const weeks = state.plan.weeks.map((w) => w.week);
  let filled = 0;
  const cells = weeks.map((wk) => `<div class="cov-row"><span class="cov-w">W${wk}</span>${COV_MATS.map(([m, label]) => { const n = count[`${wk}|${m}`] || 0; if (n) filled++; return `<button type="button" class="cov-cell c${Math.min(3, n)}" data-make-week="${wk}" data-make-mat="${m}" title="Week ${wk} · ${label}: ${n ? `${n} made` : 'nothing yet. Click to make it.'}" aria-label="Week ${wk} ${label}, ${n} made"><span>${n || ''}</span></button>`; }).join('')}</div>`).join('');
  $('#coverage').innerHTML = `<div class="cov-row cov-headrow"><span class="cov-w"></span>${COV_MATS.map(([, l]) => `<span class="cov-h">${l}</span>`).join('')}</div>${cells}`;
  const total = weeks.length * COV_MATS.length;
  $('#covStat').innerHTML = `<b>${Math.round((filled / total) * 100)}%</b> of the course has material (${filled} of ${total} cells).`;
}
function quality() {
  const pts = state.history.filter((h) => h.score).slice(0, 30).reverse();
  if (pts.length < 1) { $('#qualityChart').innerHTML = '<div class="empty-chart"><p class="muted small">No scores yet. Make a material in the Studio and the AI scores it in the background.</p><button class="btn btn-ghost btn-sm" data-go="studio">Make one</button></div>'; return; }
  const W = 640, H = 200, pl = 28, pr = 12, pt = 14, pb = 26;
  const x = (i) => pl + (pts.length === 1 ? (W - pl - pr) / 2 : (i / (pts.length - 1)) * (W - pl - pr));
  const y = (s) => pt + (1 - (s - 1) / 4) * (H - pt - pb);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.score).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts.length - 1)} ${H - pb} L${x(0)} ${H - pb} Z`;
  const avg = pts.reduce((a, p) => a + p.score, 0) / pts.length;
  const grid = [1, 2, 3, 4, 5].map((s) => `<line x1="${pl}" x2="${W - pr}" y1="${y(s)}" y2="${y(s)}" stroke="var(--line)"/><text class="axis" x="4" y="${y(s) + 4}">${s}</text>`).join('');
  const dots = pts.map((p, i) => `<g class="q-dot" tabindex="0"><circle cx="${x(i)}" cy="${y(p.score)}" r="6" fill="${p.score >= 4.3 ? 'var(--ok)' : p.score >= 3.5 ? 'var(--blue)' : '#d99a1e'}"/><title>${esc(p.title)} · week ${p.week} · ${p.score}/5</title></g>`).join('');
  $('#qualityChart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="AI quality scores over time">${grid}<line x1="${pl}" x2="${W - pr}" y1="${y(avg)}" y2="${y(avg)}" class="q-avg"/><text class="axis" x="${W - pr}" y="${y(avg) - 6}" text-anchor="end">average ${avg.toFixed(1)}</text><path d="${area}" class="q-area"/><path d="${line}" class="q-line" pathLength="1"/>${dots}</svg>`;
}
function countdown(ev) {
  if (!ev) { $('#countdown').innerHTML = '<p class="muted small">No deadlines coming up.</p>'; return; }
  const days = Math.max(0, Math.round((new Date(`${ev.date}T12:00`) - new Date()) / 86400000));
  const pct = Math.max(0.04, Math.min(1, 1 - days / 30));
  const R = 54, C = 2 * Math.PI * R;
  $('#countdown').innerHTML = `<svg viewBox="0 0 140 140" width="150" aria-hidden="true"><circle cx="70" cy="70" r="${R}" class="cd-track"/><circle cx="70" cy="70" r="${R}" class="cd-fill ${days <= 3 ? 'hot' : ''}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" style="--c:${C}"/><text x="70" y="70" text-anchor="middle" class="cd-n">${days}</text><text x="70" y="92" text-anchor="middle" class="axis">${days === 1 ? 'day' : 'days'} left</text></svg><p class="cd-title">${esc(ev.title)}</p><p class="muted small">${new Date(`${ev.date}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>`;
}
function chartMade() {
  const counts = {};
  for (const h of state.history) counts[h.material] = (counts[h.material] || 0) + 1;
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const total = entries.reduce((a, [, n]) => a + n, 0);
  if (!total) { $('#chartMade').innerHTML = '<p class="muted small">Nothing yet. Make your first material in the Studio.</p>'; return; }
  let a0 = -Math.PI / 2; const r = 70, c = 90;
  const arcs = entries.map(([k, n], i) => {
    const a1 = a0 + (n / total) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const d = `M${c + r * Math.cos(a0)} ${c + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${c + r * Math.cos(a1 - 0.001)} ${c + r * Math.sin(a1 - 0.001)}`;
    a0 = a1;
    return `<path class="arc" data-lib-mat="${k}" d="${d}" stroke="${COLORS[i]}" stroke-width="26" fill="none"><title>${esc(k)}: ${n}</title></path>`;
  }).join('');
  $('#chartMade').innerHTML = `<svg viewBox="0 0 180 180" width="180"><circle cx="90" cy="90" r="70" stroke="var(--surface-2)" stroke-width="26" fill="none"/>${arcs}<text x="90" y="88" text-anchor="middle" style="font:800 30px var(--f-display);fill:var(--ink)">${total}</text><text x="90" y="108" text-anchor="middle" class="axis">materials</text></svg><div class="legend">${entries.map(([k, n], i) => `<button type="button" class="lg-btn" data-lib-mat="${k}"><i style="background:${COLORS[i]}"></i>${esc(matLabel(k).split(' (')[0])} ${n}</button>`).join('')}</div>`;
}
function flowDiagram() {
  const nodes = [['Research', 'web search'], ['Draft', 'several versions'], ['Merge', 'one clear version'], ['Fact check', 'against Track 1'], ['Humanizer', 'MBO 3 words'], ['Export', 'Word · PPT · game']];
  const W = 720, w = 104, gap = (W - nodes.length * w) / (nodes.length - 1);
  let svg = '';
  nodes.forEach(([t, s], i) => {
    const x = i * (w + gap);
    if (i) svg += `<path class="fd-edge" d="M${x - gap} 40 L${x} 40"/>`;
    svg += `<g class="fd-node"><rect x="${x}" y="10" width="${w}" height="60" rx="10"/><text x="${x + w / 2}" y="36" text-anchor="middle">${t}</text><text class="sub" x="${x + w / 2}" y="54" text-anchor="middle">${s}</text></g>`;
  });
  svg += `<circle class="fd-pulse" r="5" cy="40"><animate attributeName="cx" from="0" to="${W}" dur="4s" repeatCount="indefinite"/></circle>`;
  $('#flowDiagram').innerHTML = `<svg viewBox="0 0 ${W} 80" role="img" aria-label="Pipeline: research, draft, merge, fact check, humanizer, export">${svg}</svg>`;
}
function homeProviders() {
  const s = state.status.providers;
  const list = ['gemini', 'mistral', 'deepseek', 'glm', 'openai', 'claude', 'qwen'].map((p) => s[p]);
  const ready = list.filter((v) => v.ready && !v.resting).length;
  const st = ready ? ['ok', 'ready'] : list.some((v) => v.ready) ? ['rest', 'busy, back soon'] : ['off', 'add a key in Settings'];
  $('#homeProviders').innerHTML = `<li><span>Writing</span><span class="st ${st[0]}">${st[1]}</span></li><li><span>Web search</span><span class="st ${st[0]}">${st[1]}</span></li><li><span>Self-training</span><span class="st ok">on</span></li>`;
}
async function renderHome() {
  state.history = await getJson('/api/history').catch(() => []);
  const h = new Date().getHours();
  $('#view-home-title') && 0;
  $('[data-view="home"] h1').textContent = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  chartWeeks(); chartMade(); coverage(); quality(); homeProviders();
  const next = await upcoming(40);
  countdown(next.find((e) => e.kind === 'deadline' || e.kind === 'exam'));
  $('#nextEvents').innerHTML = next.length ? next.slice(0, 4).map((e) => { const d = new Date(`${e.date}T12:00`); return `<li class="${e.kind}"><time>${d.toLocaleDateString('en-GB', { day: 'numeric' })}<br>${d.toLocaleDateString('en-GB', { month: 'short' })}</time><span>${esc(e.title)}</span></li>`; }).join('') : '<li><span class="muted">No events coming up.</span></li>';
}
onEnter.home = renderHome;
// Donut: click a slice or legend item to see those materials in the library.
document.addEventListener('click', async (e) => { const t = e.target.closest('[data-lib-mat]'); if (!t) return; go('library'); await onEnter.library(); $('#libMat').value = t.dataset.libMat; renderLib(); });
$('#shareWa').addEventListener('click', () => {
  const text = `ROBOOST data pool: everything we did so far (history, decisions, deliverables, deadlines, Courseware Studio). ${DATA_POOL}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  toast('WhatsApp opened. Pick the chat and press send.');
});

// ---------- studio ----------
export const matLabel = (id) => state.status?.materials.find((m) => m.id === id)?.label || id;
function renderStudioPickers() {
  $('#weekPick').innerHTML = state.plan.weeks.map((w) => `<button type="button" role="radio" aria-checked="${w.week === 1}" data-week="${w.week}" title="${esc(w.title)}">${w.week}</button>`).join('') + '<p class="week-note" id="weekNote" style="grid-column:1/-1"></p>';
  $('#matPick').innerHTML = state.status.materials.map((m) => `<button type="button" role="radio" aria-checked="${m.id === 'lesson_plan'}" data-mat="${m.id}">${esc(m.label.replace(/ \(.*\)/, ''))}</button>`).join('');
  $('#machine').innerHTML = state.status.modules.machines.map((m) => `<option value="${m.id}">${esc(m.label)}</option>`).join('');
  setWeek(1);
}
function setWeek(n) {
  $('#week').value = n;
  $$('#weekPick button').forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.week) === Number(n))));
  const w = state.plan.weeks.find((x) => x.week === Number(n));
  $('#weekNote').textContent = w ? w.title : '';
}
$('#weekPick').addEventListener('click', (e) => { const b = e.target.closest('[data-week]'); if (b) setWeek(b.dataset.week); });
$('#matPick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mat]'); if (!b) return;
  $('#material').value = b.dataset.mat;
  $$('#matPick button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
});

function formData() {
  const f = $('#form');
  const d = Object.fromEntries(new FormData(f).entries());
  ['smeotContext', 'research', 'images', 'ensemble', 'differentiate', 'glossary'].forEach((k) => { d[k] = f[k].checked; });
  return d;
}
function stepLine(text, cls = 'run') {
  $$('#steps li.run').forEach((l) => { l.className = 'done'; });
  const li = document.createElement('li'); li.className = cls; li.textContent = text; $('#steps').append(li);
}

$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = formData();
  $('#steps').innerHTML = '';
  $('#go').disabled = true; $('#go').textContent = 'Working… this can take a minute';
  stepLine(`Writing ${matLabel(body.material)} for week ${body.week}`);
  $('#preview').innerHTML = '<div class="shimmer" style="width:60%"></div><div class="shimmer"></div><div class="shimmer" style="width:80%"></div><div class="shimmer"></div><div class="shimmer" style="width:40%"></div>';
  jr.line('generate');
  try {
    const r = await getJson('/api/generate', { method: 'POST', body: JSON.stringify(body) });
    $('#steps').innerHTML = '';
    for (const l of r.log) { if (l.error) continue; stepLine(`${l.stage}: ${l.msg || 'done'}`, 'done'); }
    showResult(r);
    jr.say(r.reviewMarkers.length ? `${lineFor('generated')} ${r.reviewMarkers.length} yellow marker(s) to check.` : lineFor('generated'), 'spin');
  } catch (err) {
    stepLine(err.message, 'err');
    $('#preview').innerHTML = `<div class="empty-state"><p><b>That did not work.</b> ${esc(err.message)}</p><p>Try again in a minute.</p></div>`;
    toast(err.message, true);
    jr.line('failed');
  } finally {
    $('#go').disabled = false; $('#go').textContent = 'Create material';
  }
});

function inlineMarkers(html, images) {
  let n = 0;
  return html
    .replace(/\[REVIEW:\s*([^\]]+)\]/g, '<span class="marker review" title="A teacher must check this">Check: $1</span>')
    .replace(/\[VERIFIED_ASSET:\s*([^|\]]+)\|?\s*(?:Caption:)?\s*([^\]]*)\]/g, '<span class="marker asset">Real photo needed: $2 <small>($1)</small></span>')
    .replace(/\[AI_IMAGE:\s*([^\]]+)\]/g, (m, p) => { const img = images?.[`img-${n++}`]; return img ? `<img class="gen" alt="${esc(p)}" src="data:${img.mime};base64,${img.base64}">` : `<span class="marker asset">Drawing: ${p}</span>`; });
}
function mdToHtml(md, images) {
  const lines = md.split('\n').map((l) => {
    const t = l.match(/^>\s*\[!TIP\]\s*(.*)/i); if (t) return `<div class="box tip"><b>Tip</b> ${t[1]}</div>`;
    const s = l.match(/^>\s*\[!SAFETY\]\s*(.*)/i); if (s) return `<div class="box safety"><b>Safety</b> ${s[1]}</div>`;
    return l;
  }).join('\n');
  return inlineMarkers(window.marked.parse(lines), images);
}
function readability(text) {
  const plain = text.replace(/---DOCENT---[\s\S]*/, '').replace(/\[[^\]]+\]/g, '').replace(/[#>*|`_-]/g, ' ');
  const sentences = plain.split(/[.!?]+\s|\n{2,}/).filter((s) => s.trim().split(/\s+/).length > 2);
  const words = plain.split(/\s+/).filter((w) => /[a-z]/i.test(w));
  const syl = (w) => Math.max(1, (w.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) || []).length);
  const wps = words.length / Math.max(1, sentences.length);
  const longPct = (words.filter((w) => w.replace(/\W/g, '').length >= 10).length / Math.max(1, words.length)) * 100;
  const flesch = 206.835 - 1.015 * wps - 84.6 * (words.reduce((a, w) => a + syl(w), 0) / Math.max(1, words.length));
  return { wps, longPct, flesch: Math.max(0, Math.min(100, flesch)), words: words.length };
}
function renderMeters(text, markers) {
  const r = readability(text);
  const m = (label, value, sub, pct, good) => `<div class="meter"><small>${label}</small><b>${value}</b><small>${sub}</small><div class="track"><div class="fill" style="width:${Math.min(100, pct)}%;background:${good ? 'var(--ok)' : 'var(--warn)'}"></div></div></div>`;
  $('#meters').innerHTML = [
    m('Words per sentence', r.wps.toFixed(1), 'MBO 3 goal: under 15', (r.wps / 25) * 100, r.wps <= 15),
    m('Long words', `${r.longPct.toFixed(0)}%`, 'goal: under 10%', r.longPct * 4, r.longPct <= 10),
    m('Reading ease', r.flesch.toFixed(0), 'goal: 60 or more', r.flesch, r.flesch >= 60),
    m('Teacher checks', markers, `${r.words} words in total`, markers * 10, markers <= 5),
  ].join('');
  $('#meters').hidden = false;
}
function quizToMarkdown(q) {
  const L = 'ABCD';
  const student = q.questions.map((x, i) => {
    if (x.type === 'mc') return `**${i + 1}. ${x.q}**\n\n${x.options.map((o, j) => `${L[j]}. ${o}`).join('\n\n')}`;
    if (x.type === 'truefalse') return `**${i + 1}. ${x.q}**\n\nTrue / False`;
    return `**${i + 1}. ${x.q}**\n\n${[...x.items].sort(() => 0.5 - Math.random()).map((s) => `- ${s}`).join('\n')}\n\nWrite: ______`;
  }).join('\n\n');
  const key = q.questions.map((x, i) => `${i + 1}. ${x.type === 'mc' ? L[x.answer] : x.type === 'truefalse' ? (x.answer ? 'True' : 'False') : x.items.join(' > ')}. ${x.explain || ''}`).join('\n');
  return `# ${q.title}\n\n${q.intro || ''}\n\n${student}\n\n---DOCENT---\n\n## Answer key\n\n${key}`;
}
function showResult(r) {
  state.result = r; state.rating = 0;
  $('#docTitle').textContent = r.format === 'markdown' ? (r.doc.match(/^#\s+(.+)$/m)?.[1] || matLabel(r.material)) : r.doc.title || matLabel(r.material);
  $('#docSub').textContent = `Week ${r.week} · ${matLabel(r.material)} · saved as ${r.saved}`;
  $('#resultActions').hidden = false; $('#rate').hidden = false;
  $('[data-export="pptx"]').hidden = r.format !== 'slides';
  $('[data-export="docx"]').hidden = r.format === 'slides';
  $('#playQuiz').hidden = r.format !== 'quiz';
  if (r.format === 'markdown') {
    const [student, docent] = r.doc.split('---DOCENT---');
    $('#preview').innerHTML = mdToHtml(student, r.images) + (docent ? `<section class="docent"><span class="docent-tag">Teacher part</span>${mdToHtml(docent, r.images)}</section>` : '');
    renderMeters(r.doc, r.reviewMarkers.length);
  } else if (r.format === 'slides') {
    $('#preview').innerHTML = `<div class="slides">${r.doc.slides.map((s, i) => {
      const img = r.images?.[`slide-${i}`];
      return `<div><div class="slide"><h3>${esc(s.title)}</h3><ul>${(s.bullets || []).map((b) => `<li>${inlineMarkers(esc(b))}</li>`).join('')}</ul>${img ? `<img class="gen" style="max-height:40%;align-self:flex-end" src="data:${img.mime};base64,${img.base64}" alt="">` : s.visual ? inlineMarkers(esc(`[${s.visual.replace(/^(AI_IMAGE|VERIFIED_ASSET):/, (m, k) => `${k}:`)}]`)) : ''}${s.safety ? `<div class="box safety"><b>Safety</b> ${esc(s.safety)}</div>` : ''}<span class="sn">${i + 1}</span></div>${s.notes ? `<p class="slide-notes"><b>Notes:</b> ${esc(s.notes)}</p>` : ''}</div>`;
    }).join('')}</div>`;
    $('#meters').hidden = true;
  } else {
    const L = 'ABCD';
    $('#preview').innerHTML = `<div class="quiz-prev"><p>${esc(r.doc.intro || '')}</p><ol>${r.doc.questions.map((q) => `<li><b>${esc(q.q)}</b>${q.type === 'mc' ? `<div>${q.options.map((o, j) => `<div class="opt ${j === q.answer ? 'ok' : ''}">${L[j]}. ${esc(o)}</div>`).join('')}</div>` : q.type === 'truefalse' ? `<div class="opt ok">${q.answer ? 'True' : 'False'}</div>` : `<ol>${q.items.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`}<p class="muted small">${esc(q.explain || '')}</p></li>`).join('')}</ol></div>`;
    renderMeters(JSON.stringify(r.doc.questions.map((q) => q.q).join('. ')), r.reviewMarkers.length);
  }
  $('.stars').innerHTML = [1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('');
}
async function exportFile(kind, open = false) {
  const r = state.result; if (!r) return;
  const doc = r.format === 'quiz' && kind !== 'html' ? quizToMarkdown(r.doc) : r.doc;
  const res = await api(`/api/export/${kind}`, { method: 'POST', body: JSON.stringify({ doc, images: r.images, week: r.week, material: r.material, identity: 'smeot', language: r.language }) });
  const blob = await res.blob();
  const name = `W${r.week}_${r.material}.${kind}`;
  if (kind === 'html' && !open && !IS_TOUCH) { const w = window.open(URL.createObjectURL(blob), '_blank'); if (!w) toast('Allow pop-ups to preview the notebook.', true); }
  if (open) { await api(`/api/open/${name}`, { method: 'POST' }); toast(`Opening ${name} in ${kind === 'pptx' ? 'PowerPoint' : 'Word'}…`); return; }
  // iPad Safari needs the link in the page and alive for a while, or the download stops.
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name, rel: 'noopener' });
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
  toast(`Downloaded ${name}`);
}
$$('[data-export]').forEach((b) => b.addEventListener('click', () => exportFile(b.dataset.export).catch((e) => toast(e.message, true))));
if (!IS_LOCAL || IS_TOUCH) $('#openOffice').hidden = true;
$('#openOffice').addEventListener('click', () => exportFile(state.result?.format === 'slides' ? 'pptx' : 'docx', true).catch((e) => toast(e.message, true)));
$('#playQuiz').addEventListener('click', () => { go('games'); playQuiz(state.result.doc.questions.filter((q) => q.type !== 'order')); });
$('#rate').addEventListener('click', (e) => {
  const s = e.target.closest('[data-star]'); if (!s) return;
  state.rating = Number(s.dataset.star);
  $$('.stars button').forEach((b) => b.classList.toggle('on', Number(b.dataset.star) <= state.rating));
});
$('#rateSend').addEventListener('click', async () => {
  const r = state.result;
  if (!state.rating) { toast('Pick 1 to 5 stars first.', true); return; }
  const res = await getJson('/api/feedback', { method: 'POST', body: JSON.stringify({ historyId: r.historyId, week: r.week, material: r.material, language: r.language, rating: state.rating, comment: $('#rateComment').value }) }).catch((e) => toast(e.message, true));
  if (!res) return;
  $('#rateComment').value = '';
  toast(res.learned?.added ? `Thanks! I learned ${res.learned.added} new style lesson(s).` : 'Thanks! Feedback saved. I learn after every 5 ratings.');
  jr.line('rate');
});

// ---------- library ----------
let libAll = [];
function renderLib() {
  const q = $('#libSearch').value.trim().toLowerCase(), wk = $('#libWeek').value, mt = $('#libMat').value;
  const list = libAll.filter((h) => (!q || h.title.toLowerCase().includes(q)) && (!wk || String(h.week) === wk) && (!mt || h.material === mt));
  $('#libCount').textContent = `${list.length} of ${libAll.length}`;
  $('#libList').innerHTML = list.length ? list.map((h) => `<article class="lib-item" data-id="${h.id}"><div class="meta"><span class="tag wk">Week ${h.week}</span><span class="tag">${esc(matLabel(h.material).replace(/ \(.*\)/, ''))}</span><span class="tag">${esc(h.language)}</span>${h.reviewMarkers ? `<span class="tag warn">${h.reviewMarkers} to check</span>` : ''}${h.edited ? '<span class="tag ok">edited</span>' : ''}</div><h3>${esc(h.title)}</h3><p class="muted small">${new Date(h.edited || h.t).toLocaleString('en-GB')}${h.score ? ` · AI score ${h.score}/5` : ''}</p><div class="lib-actions"><button class="btn btn-ghost btn-sm" data-lib="open">Open</button><button class="btn btn-ghost btn-sm" data-lib="edit">Edit</button><button class="btn btn-ghost btn-sm" data-lib="fix">Fix with AI</button><button class="btn btn-ghost btn-sm danger" data-lib="del" aria-label="Delete ${esc(h.title)}">Delete</button></div></article>`).join('')
    : libAll.length ? '<p class="muted">Nothing matches. Change the filter.</p>' : '<div class="empty-state"><p>Nothing made yet. Your materials show up here.</p><button class="btn btn-primary" data-go="studio">Make a lesson</button></div>';
}
onEnter.library = async () => {
  libAll = await getJson('/api/history').catch(() => []);
  const weeks = [...new Set(libAll.map((h) => h.week))].sort((a, b) => a - b), mats = [...new Set(libAll.map((h) => h.material))];
  const keepW = $('#libWeek').value, keepM = $('#libMat').value;
  $('#libWeek').innerHTML = '<option value="">All weeks</option>' + weeks.map((w) => `<option value="${w}">Week ${w}</option>`).join('');
  $('#libMat').innerHTML = '<option value="">All materials</option>' + mats.map((m) => `<option value="${m}">${esc(matLabel(m).replace(/ \(.*\)/, ''))}</option>`).join('');
  $('#libWeek').value = keepW; $('#libMat').value = keepM;
  renderLib();
};
['#libSearch', '#libWeek', '#libMat'].forEach((s) => $(s).addEventListener('input', renderLib));

// ----- library actions -----
const lib = { id: null, item: null, original: '', beforeFix: null };
const isJsonDoc = (d) => typeof d !== 'string';
const docText = (d) => (isJsonDoc(d) ? JSON.stringify(d, null, 2) : d);
function libPreview() {
  const t = $('#libEditor').value;
  if (!isJsonDoc(lib.item.doc)) { const [s, d] = t.split('---DOCENT---'); $('#libPreview').innerHTML = mdToHtml(s, {}) + (d ? `<section class="docent"><span class="docent-tag">Teacher part</span>${mdToHtml(d, {})}</section>` : ''); return; }
  try { const j = JSON.parse(t); $('#libPreview').innerHTML = j.questions ? `<ol>${j.questions.map((q) => `<li><b>${esc(q.q)}</b>${q.options ? `<ul>${q.options.map((o, k) => `<li${k === q.answer ? ' class="ok"' : ''}>${esc(o)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>` : `<ol>${(j.slides || []).map((s) => `<li><b>${esc(s.title)}</b><ul>${(s.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}</ul></li>`).join('')}</ol>`; } catch { $('#libPreview').innerHTML = '<p class="muted">The JSON has an error. Check commas and quotes.</p>'; }
}
function libDirty() {
  const changed = $('#libEditor').value !== lib.original;
  $('#libSave').disabled = !changed;
  $('#libDlgState').textContent = changed ? 'Unsaved changes.' : 'No changes yet.';
}
async function libOpen(id, mode) {
  lib.id = id; lib.item = await getJson(`/api/library/${id}`); lib.original = docText(lib.item.doc); lib.beforeFix = null;
  $('#libDlgTitle').textContent = lib.item.title;
  $('#libDlgSub').textContent = `Week ${lib.item.week} · ${matLabel(lib.item.material)}`;
  $('#libEditor').value = lib.original; $('#libUndo').disabled = true; libPreview(); libDirty();
  $('#libFixChips').innerHTML = ['Make it simpler', 'Make it shorter', 'Add a check after every step', 'Add one real workshop example', 'Explain the hard words', 'Make the teacher part more detailed'].map((c) => `<button type="button">${c}</button>`).join('');
  $('#libDialog').showModal();
  (mode === 'fix' ? $('#libFixText') : $('#libEditor')).focus();
}
$('#libList').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-lib]'); if (!b) return;
  const id = b.closest('[data-id]').dataset.id; const act = b.dataset.lib;
  try {
    if (act === 'open') { const r = await getJson(`/api/library/${id}`); go('studio'); showResult(r); toast('Opened in the Studio. You can export or rate it there.'); }
    else if (act === 'edit' || act === 'fix') await libOpen(id, act);
    else if (act === 'del') {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Sure? Click again'; b.classList.add('armed'); setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Delete'; b.classList.remove('armed'); }, 3500); return; }
      const card = b.closest('.lib-item'); card.classList.add('leaving');
      await api(`/api/library/${id}`, { method: 'DELETE' });
      setTimeout(() => { libAll = libAll.filter((h) => h.id !== id); renderLib(); }, 280);
      toast('Deleted. The file is gone from the output folder.');
    }
  } catch (err) { toast(err.message, true); }
});
$('#libEditor').addEventListener('input', () => { libPreview(); libDirty(); });
$('#libFixChips').addEventListener('click', (e) => { const c = e.target.closest('button'); if (c) { $('#libFixText').value = c.textContent; $('#libFixGo').click(); } });
$('#libFixText').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#libFixGo').click(); } });
$('#libFixGo').addEventListener('click', async () => {
  const ins = $('#libFixText').value.trim(); if (!ins) { toast('Say what should change first.', true); return; }
  const btn = $('#libFixGo'); btn.disabled = true; btn.textContent = 'Fixing…'; $('#libDlgState').textContent = 'The AI is rewriting it. Facts and safety steps stay.';
  $('#libPreview').classList.add('busy');
  try {
    const r = await getJson(`/api/library/${lib.id}/fix`, { method: 'POST', body: JSON.stringify({ instruction: ins }) });
    lib.beforeFix = $('#libEditor').value; $('#libEditor').value = docText(r.doc); $('#libUndo').disabled = false;
    libPreview(); libDirty(); $('#libDlgState').textContent = 'AI fix ready. Read it, change it if you want, then save.';
  } catch (err) { toast(err.message, true); libDirty(); }
  finally { btn.disabled = false; btn.textContent = 'Fix'; $('#libPreview').classList.remove('busy'); }
});
$('#libUndo').addEventListener('click', () => { if (lib.beforeFix == null) return; $('#libEditor').value = lib.beforeFix; lib.beforeFix = null; $('#libUndo').disabled = true; libPreview(); libDirty(); });
$('#libSave').addEventListener('click', async () => {
  let doc = $('#libEditor').value;
  if (isJsonDoc(lib.item.doc)) { try { doc = JSON.parse(doc); } catch { toast('The JSON has an error. Fix it before saving.', true); return; } }
  try {
    lib.item = await getJson(`/api/library/${lib.id}`, { method: 'PUT', body: JSON.stringify({ doc }) });
    lib.original = docText(lib.item.doc); libDirty(); toast('Saved. The AI also learns style from your edit.');
    $('#libDialog').close(); onEnter.library();
  } catch (err) { toast(err.message, true); }
});
$('#libDlgClose').addEventListener('click', () => { if (!$('#libSave').disabled && !confirm('Close without saving your changes?')) return; $('#libDialog').close(); });

// ---------- memory ----------
async function renderMemory() {
  const m = await getJson('/api/memory');
  $('#lessonList').innerHTML = m.lessons.length ? m.lessons.map((l) => `<li class="${l.active ? '' : 'off'}"><span class="src ${l.source}">${l.source === 'learned' ? 'learned' : 'yours'}</span><p>${esc(l.text)}${l.scope !== 'all' ? ` <small class="muted">(${esc(matLabel(l.scope))})</small>` : ''}</p><button data-del="${l.id}" aria-label="Delete lesson">×</button></li>`).join('') : '<li><p class="muted">No lessons yet. Rate materials in the Studio, or add your own rule below.</p></li>';
  const s = m.stats;
  $('#memStats').innerHTML = [['Materials made', s.generations], ['Feedback given', s.feedback], ['Active lessons', s.activeLessons], ['Until next learning', Math.max(0, 5 - s.feedbackSinceLearn)], ['Last learned', s.lastLearnAt ? new Date(s.lastLearnAt).toLocaleDateString('en-GB') : 'never']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
}
onEnter.memory = renderMemory;
$('#lessonList').addEventListener('click', async (e) => { const b = e.target.closest('[data-del]'); if (!b) return; await api(`/api/memory/lessons/${b.dataset.del}`, { method: 'DELETE' }); renderMemory(); });
$('#lessonForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('/api/memory/lessons', { method: 'POST', body: JSON.stringify({ text: e.target.text.value }) }); e.target.reset(); renderMemory(); toast('Lesson saved.'); } catch (err) { toast(err.message, true); }
});
$('#learnNow').addEventListener('click', async (e) => {
  e.target.disabled = true;
  try { const r = await getJson('/api/memory/learn', { method: 'POST', body: '{}' }); toast(r.note || `Learned ${r.added} lesson(s)${r.rejected?.length ? `, blocked ${r.rejected.length} that touched facts or safety` : ''}.`); renderMemory(); } catch (err) { toast(err.message, true); }
  e.target.disabled = false;
});

// ---------- AI models ----------
async function renderAi() {
  state.status = await getJson('/api/status');
  const models = await getJson('/api/models').catch(() => ({}));
  const s = state.status.providers;
  $('#aiCards').innerHTML = ['gemini', 'mistral', 'deepseek', 'glm', 'openai', 'claude', 'qwen'].map((p) => {
    const v = s[p]; const st = v.resting ? ['rest', `resting until ${new Date(v.restingUntil).toLocaleTimeString()}`] : v.ready ? ['ok', 'ready'] : ['off', 'no key'];
    const m = models.providers?.[p];
    return `<article class="ai-card2"><header><h2>${PROV_NAMES[p]}</h2><span class="pill ${st[0]}">${st[1]}</span></header><dl><dt>Text</dt><dd>${esc(v.model)}</dd>${v.imageModel ? `<dt>Images</dt><dd>${esc(v.imageModel)}</dd>` : ''}<dt>Web search</dt><dd>${p === 'gemini' ? 'Google Search' : p === 'mistral' ? 'Mistral web search' : 'no'}</dd>${m?.changed ? `<dt>Updated</dt><dd>${esc(m.changed)}</dd>` : ''}${m?.note ? `<dt>Note</dt><dd>${esc(m.note)}</dd>` : ''}</dl></article>`;
  }).join('');
  const t = await getJson('/api/training').catch(() => ({ board: {}, scored: [] }));
  const anyReady = Object.values(s).some((v) => v && v.ready && !v.resting);
  $('#aiOverview').innerHTML = `<article class="tile"><h2>AI</h2><p><span class="pill ${anyReady ? 'ok' : 'rest'}">${anyReady ? 'ready' : 'busy, back soon'}</span></p><p class="muted small">Writing, checking, simple words and web search all run in the background.</p></article><article class="tile"><h2>Scored materials</h2><p class="big-n">${t.scored.length}</p><p class="muted small">Each new material gets a score from 1 to 5 on language, structure, safety, facts and classroom use.</p></article><article class="tile"><h2>Style examples kept</h2><p class="big-n">${Object.values(t.exemplars || {}).reduce((a, b) => a + b, 0)}</p><p class="muted small">The best materials (4.3 or more) become examples for tone and layout. Facts still only come from Track 1.</p></article>`;
  const byMat = {};
  for (const h of t.scored) (byMat[h.material] ||= []).push(h.score);
  $('#trainBoard').innerHTML = Object.keys(byMat).length ? Object.entries(byMat).map(([m, arr]) => { const avg = arr.reduce((a, b) => a + b, 0) / arr.length; const trend = arr.length > 1 ? arr[0] - arr[arr.length - 1] : 0; return `<div class="tb-row"><span>${esc(matLabel(m).split(' (')[0])}</span><span class="tb-bar"><i style="width:${(avg / 5) * 100}%"></i></span><b>${avg.toFixed(1)}</b><small class="muted">${arr.length} made${trend ? `, ${trend > 0 ? 'up' : 'down'} ${Math.abs(trend).toFixed(1)}` : ''}</small></div>`; }).join('') : '<p class="muted">No scores yet. Make a material in the Studio and the AI scores it in the background.</p>';
  $('#modelsChecked').textContent = `Order for "Auto": ${s.auto.order.map((p) => PROV_NAMES[p]).join(' → ')}. ${models.checkedAt ? `Last model check: ${new Date(models.checkedAt).toLocaleString('en-GB')}.` : ''}`;
}
onEnter.ai = renderAi;
$('#refreshModels').addEventListener('click', async (e) => { e.target.disabled = true; try { await api('/api/models/refresh', { method: 'POST' }); await renderAi(); toast('Model list checked.'); } catch (err) { toast(err.message, true); } e.target.disabled = false; });

// ---------- boot ----------
(async function boot() {
  try {
    [state.status, state.plan] = await Promise.all([getJson('/api/status'), getJson('/api/curriculum')]);
  } catch (e) { toast(`Server not reachable: ${e.message}`, true); return; }
  renderLanding(); renderStudioPickers(); provOptions();
  initSearch(); initCalendar(); initGames(); initJr(); initVoice();
  const v = location.hash.slice(1);
  if (v && VIEWS.includes(v)) go(v);
})();
