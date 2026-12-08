// Calendar: month grid with lesson days, deadlines and custom events. Click a day to add, click an event to edit.
import { $, esc, getJson, api, toast } from './app.js';
import { jr } from './jr.js';

let cal = { events: [] };
let cursor = new Date(); cursor.setDate(1);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function upcoming(n = 5) {
  if (!cal.events.length) cal = await getJson('/api/calendar').catch(() => ({ events: [] }));
  const today = iso(new Date());
  return cal.events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, n);
}

function render() {
  $('#calTitle').textContent = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const first = new Date(cursor); const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const today = iso(new Date());
  let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = iso(d);
    const evs = cal.events.filter((e) => e.date === k);
    html += `<div class="cal-day${d.getMonth() !== cursor.getMonth() ? ' other' : ''}${k === today ? ' today' : ''}" data-date="${k}" role="button" tabindex="0" aria-label="${d.toDateString()}${evs.length ? `, ${evs.length} event(s)` : ''}"><span class="dn">${d.getDate()}</span>${evs.map((e) => `<button class="ev ${e.kind}" data-ev="${e.id}" title="${esc(e.title)}">${esc(e.title)}</button>`).join('')}</div>`;
  }
  $('#calGrid').innerHTML = html;
  $('#calList').innerHTML = [...cal.events].sort((a, b) => a.date.localeCompare(b.date)).map((e) => `<li class="${e.kind}"><time>${new Date(`${e.date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</time>${esc(e.title)}</li>`).join('');
  $('#calStart').value = cal.start || '';
}

function openDialog(ev) {
  const f = $('#evForm');
  f.reset();
  $('#evTitle').textContent = ev.id ? 'Edit event' : 'New event';
  for (const k of ['id', 'title', 'date', 'kind', 'notes']) f[k].value = ev[k] || (k === 'kind' ? 'custom' : '');
  $('#evDelete').hidden = !ev.id;
  $('#evDialog').showModal();
}

export async function initCalendar() {
  cal = await getJson('/api/calendar').catch(() => ({ events: [] }));
  // Open on the month of the next event so the course is visible right away.
  const next = (await upcoming(1))[0];
  if (next) { cursor = new Date(`${next.date}T12:00`); cursor.setDate(1); }
  render();
  $('#calPrev').addEventListener('click', () => { cursor.setMonth(cursor.getMonth() - 1); render(); });
  $('#calNext').addEventListener('click', () => { cursor.setMonth(cursor.getMonth() + 1); render(); });
  $('#calToday').addEventListener('click', () => { cursor = new Date(); cursor.setDate(1); render(); });
  $('#calAdd').addEventListener('click', () => openDialog({ date: iso(new Date()) }));
  $('#calGrid').addEventListener('click', (e) => {
    const evb = e.target.closest('[data-ev]');
    if (evb) { openDialog(cal.events.find((x) => x.id === evb.dataset.ev)); return; }
    const day = e.target.closest('[data-date]');
    if (day) openDialog({ date: day.dataset.date });
  });
  $('#calGrid').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.date) openDialog({ date: e.target.dataset.date }); });
  $('#evDialog').addEventListener('close', async () => {
    if ($('#evDialog').returnValue !== 'ok') return;
    const f = $('#evForm');
    try {
      cal = await getJson('/api/calendar', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f).entries())) });
      render(); toast('Event saved.'); jr.line('saved');
    } catch (err) { toast(err.message, true); }
  });
  $('#evDelete').addEventListener('click', async () => {
    const id = $('#evForm').id.value;
    $('#evDialog').close('cancel');
    cal = await getJson(`/api/calendar/${id}`, { method: 'DELETE' }); render(); toast('Event deleted.');
  });
  $('#calReseed').addEventListener('click', async () => {
    const start = $('#calStart').value;
    if (!start) { toast('Pick the date of week 1 first.', true); return; }
    cal = await getJson('/api/calendar/reseed', { method: 'POST', body: JSON.stringify({ start }) });
    cursor = new Date(`${start}T12:00`); cursor.setDate(1); render(); toast('All lesson days moved.');
  });
}
// keep api import used for tree-shaking-free clarity
void api;
