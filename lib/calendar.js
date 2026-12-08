// Course calendar: lesson days for every week, project deadlines and custom events. Stored in data/calendar.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getCurriculum } from './knowledge.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'calendar.json');
const id = () => crypto.randomBytes(5).toString('hex');

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return null; }
}
function save(c) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(c, null, 2));
}

// First lesson day (a Monday) can be changed in the app; lesson weeks follow weekly.
function seed(start = '2027-02-01') {
  const cur = getCurriculum();
  const events = cur.weeks.map((w, i) => {
    const d = new Date(`${start}T09:00:00`);
    d.setDate(d.getDate() + i * 7);
    return { id: id(), date: d.toISOString().slice(0, 10), title: `Week ${w.week}: ${w.title}`, kind: 'lesson', week: w.week, notes: (w.goals || []).join(' · ') };
  });
  events.push(
    { id: id(), date: '2026-11-27', title: 'Midterm upload (17:00)', kind: 'deadline', notes: 'Project deliverables upload' },
    { id: id(), date: '2026-12-02', title: 'Midterm presentation', kind: 'deadline', notes: '' },
    { id: id(), date: '2027-01-19', title: 'Individual assignment (IA) due', kind: 'deadline', notes: '' },
  );
  return { start, events };
}

export function getCalendar() {
  let c = load();
  if (!c) { c = seed(); save(c); }
  return c;
}
export function saveEvent(ev) {
  const c = getCalendar();
  const clean = { date: String(ev.date).slice(0, 10), title: String(ev.title || '').slice(0, 140), kind: ['lesson', 'deadline', 'exam', 'custom'].includes(ev.kind) ? ev.kind : 'custom', notes: String(ev.notes || '').slice(0, 600), week: ev.week ? Number(ev.week) : undefined, color: ev.color || undefined };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean.date) || !clean.title) throw new Error('Event needs a date and a title');
  if (ev.id) {
    const e = c.events.find((x) => x.id === ev.id);
    if (!e) throw new Error('Event not found');
    Object.assign(e, clean);
  } else c.events.push({ id: id(), ...clean });
  save(c);
  return c;
}
export function deleteEvent(eid) {
  const c = getCalendar();
  c.events = c.events.filter((e) => e.id !== eid);
  save(c);
  return c;
}
// Move all lesson days so week 1 starts on a new date.
export function reseed(start) {
  const old = getCalendar();
  const fresh = seed(start);
  fresh.events = [...fresh.events.filter((e) => e.kind === 'lesson'), ...old.events.filter((e) => e.kind !== 'lesson')];
  save(fresh);
  return fresh;
}
