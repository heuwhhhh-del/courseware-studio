// Memory core: the app remembers what it made, what teachers thought of it, and learns style lessons from that.
//
// What it learns: style, structure, level and classroom preferences ("shorter steps", "add a check after
// every step", "students like a mini quiz at the end").
// What it never learns: technical facts, values or safety rules. Those only come from Track 1. Every learned
// lesson passes a guard that drops anything with numbers + units, robot settings or weakened safety.
//
// Stored on this computer in data/memory.json. Nothing personal: no student names, only teacher feedback text.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { generateText } from './providers.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DIR, 'memory.json');
const LEARN_EVERY = 5; // learn automatically after this many new feedback items
const MAX_LEARNED = 15;

const empty = () => ({ lessons: [], feedback: [], history: [], meta: { lastLearnAt: null, feedbackSinceLearn: 0 } });
let mem = load();
function load() {
  try { return { ...empty(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch { return empty(); }
}
function save() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(mem, null, 2));
}
const id = () => crypto.randomBytes(5).toString('hex');

export function getMemory() { return mem; }

// ---------- history ----------
export function titleOf(doc) {
  if (doc && typeof doc === 'object') return doc.title || 'Slides';
  const m = String(doc || '').match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : 'Untitled';
}
export function addHistory(result, opts, saved) {
  const entry = {
    id: id(),
    t: new Date().toISOString(),
    week: result.week,
    material: result.material,
    language: result.language,
    level: Number(opts.level || 3),
    title: titleOf(result.doc),
    saved,
    format: result.format,
    providers: [...new Set((result.log || []).map((l) => l.provider).filter(Boolean))],
    reviewMarkers: result.reviewMarkers?.length || 0,
  };
  mem.history.unshift(entry);
  mem.history = mem.history.slice(0, 500);
  save();
  return entry;
}

// ---------- feedback ----------
export function addFeedback({ historyId, week, material, language, rating, comment = '', original = '', edited = '' }) {
  const fb = {
    id: id(),
    t: new Date().toISOString(),
    historyId, week: Number(week), material, language,
    rating: Math.max(1, Math.min(5, Number(rating) || 3)),
    comment: String(comment).slice(0, 1500),
    // When the teacher corrected the text, keep both versions (shortened) so the learner can see what changed.
    original: String(original || '').slice(0, 3000),
    edited: String(edited || '').slice(0, 3000),
  };
  mem.feedback.unshift(fb);
  mem.feedback = mem.feedback.slice(0, 300);
  mem.meta.feedbackSinceLearn += 1;
  save();
  return fb;
}
export function shouldAutoLearn() { return mem.meta.feedbackSinceLearn >= LEARN_EVERY; }

// ---------- lessons ----------
// Guard: a lesson may change style, never facts. Drop anything that looks like a value, a setting or weaker safety.
const FACTUAL = /(\d+\s?(n|kg|mm|cm|m\/s|°|deg|%|v|a|ms|s)\b)|\b(force limit|payload|speed limit|safety zone|tcp offset|servo|torque|voltage)\b.*\d/i;
const UNSAFE = /(skip|remove|leave out|drop|shorten|no need for|without)\b[^.]{0,40}\b(safety|emergency stop|e-stop|noodstop|shutdown|risk check|ppe)/i;
export function lessonAllowed(text) {
  const t = String(text || '').trim();
  return t.length >= 8 && t.length <= 300 && !FACTUAL.test(t) && !UNSAFE.test(t);
}

export function saveLesson({ id: lid, text, scope = 'all', active = true }) {
  if (!lessonAllowed(text)) throw new Error('This lesson looks like a technical value or weakens safety. Facts and safety only come from Track 1.');
  if (lid) {
    const l = mem.lessons.find((x) => x.id === lid);
    if (!l) throw new Error('Lesson not found');
    Object.assign(l, { text: text.trim(), scope, active: !!active, edited: new Date().toISOString() });
  } else {
    mem.lessons.push({ id: id(), text: text.trim(), scope, active: !!active, source: 'teacher', created: new Date().toISOString() });
  }
  save();
  return mem.lessons;
}
export function saveMemory() { save(); }

// Used by the self-training judge: adds one guarded style lesson, skips duplicates, keeps the list short.
export function addLearnedLesson(text, scope = 'all', why = '') {
  const t = String(text || '').trim();
  if (!lessonAllowed(t)) return null;
  if (mem.lessons.some((x) => x.text.toLowerCase() === t.toLowerCase())) return null;
  const l = { id: id(), text: t, scope, active: true, source: 'learned', why: String(why).slice(0, 200), created: new Date().toISOString(), by: 'judge' };
  mem.lessons.push(l);
  const learned = mem.lessons.filter((x) => x.source === 'learned' && x.active);
  if (learned.length > MAX_LEARNED) for (const x of learned.slice(0, learned.length - MAX_LEARNED)) x.active = false;
  return l;
}

// Best earlier materials of this type, as a style reference (never as a fact source).
export function exemplarBlock(material) {
  const ex = mem.exemplars?.[material]?.[0];
  if (!ex) return '';
  return `STYLE EXAMPLE (a past version that scored ${ex.score}/5 with reviewers). Copy its tone, level and layout only. Do NOT copy its facts or values; facts come from Track 1:\n"""\n${ex.text}\n"""`;
}

export function deleteLesson(lid) {
  mem.lessons = mem.lessons.filter((l) => l.id !== lid);
  save();
  return mem.lessons;
}

// Self-learning: an AI reads recent feedback and teacher edits and writes short style lessons.
export async function learn(provider = 'auto') {
  const recent = mem.feedback.slice(0, 40);
  if (!recent.length) return { added: 0, lessons: mem.lessons, note: 'No feedback yet.' };
  const current = mem.lessons.filter((l) => l.active).map((l) => `- (${l.scope}) ${l.text}`).join('\n') || '(none yet)';
  const items = recent.map((f) => [
    `[${f.material}, week ${f.week}, ${f.language}] rating ${f.rating}/5. ${f.comment}`,
    f.edited ? `  ORIGINAL (start): ${f.original.slice(0, 600)}\n  TEACHER VERSION (start): ${f.edited.slice(0, 600)}` : '',
  ].join('\n')).join('\n\n');
  const user = `You improve a courseware generator for Dutch MBO cobot classes. Read the teacher feedback below and write
short, concrete style lessons the generator should follow next time.

RULES:
- Only style, structure, length, level, tone, layout and classroom-use lessons.
- NEVER technical facts, numbers, settings, menu names or safety values. NEVER weaken a safety step.
- Max 8 lessons. Each lesson max 25 words, starting with a verb. Merge with or replace the current lessons; do not repeat them.
- scope = "all" or one material id (${[...new Set(recent.map((f) => f.material))].join(', ')}).

CURRENT LESSONS:
${current}

FEEDBACK:
${items}

Answer only JSON: {"lessons":[{"text":"...","scope":"all","why":"which feedback"}],"retire":["exact text of a current lesson that the feedback shows is wrong"]}`;
  const r = await generateText(provider, { system: 'You are a careful instructional design reviewer. Output only valid JSON.', user, json: true, temperature: 0.2 });
  let parsed;
  try { parsed = JSON.parse(r.text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')); } catch { throw new Error('The learning step did not return valid JSON. Try again.'); }

  const retire = new Set((parsed.retire || []).map((s) => String(s).trim()));
  for (const l of mem.lessons) if (l.source === 'learned' && retire.has(l.text)) l.active = false;

  let added = 0; const rejected = [];
  for (const l of parsed.lessons || []) {
    const text = String(l.text || '').trim();
    if (!lessonAllowed(text)) { rejected.push(text); continue; }
    if (mem.lessons.some((x) => x.text.toLowerCase() === text.toLowerCase())) continue;
    mem.lessons.push({ id: id(), text, scope: l.scope || 'all', active: true, source: 'learned', why: String(l.why || '').slice(0, 200), created: new Date().toISOString(), by: r.provider });
    added += 1;
  }
  // Keep the newest learned lessons only; teacher-written lessons are never removed automatically.
  const learned = mem.lessons.filter((l) => l.source === 'learned' && l.active);
  if (learned.length > MAX_LEARNED) for (const l of learned.slice(0, learned.length - MAX_LEARNED)) l.active = false;
  mem.meta.lastLearnAt = new Date().toISOString();
  mem.meta.feedbackSinceLearn = 0;
  save();
  return { added, rejected, lessons: mem.lessons, provider: r.provider };
}

// ---------- what goes into the prompt ----------
export function memoryBlock(opts) {
  const lessons = mem.lessons.filter((l) => l.active && (l.scope === 'all' || l.scope === opts.material));
  const made = mem.history.filter((h) => h.week === Number(opts.week) && h.material === opts.material).slice(0, 5);
  const parts = [];
  if (lessons.length) {
    parts.push(`TEACHER PREFERENCES (learned from feedback). Follow them, but they rank BELOW Tracks 1-3: they never change facts, values or safety steps.\n${lessons.map((l) => `- ${l.text}`).join('\n')}`);
  }
  if (made.length) {
    parts.push(`ALREADY MADE for this week and material (avoid repeating the same examples and titles):\n${made.map((h) => `- "${h.title}" (${h.t.slice(0, 10)})`).join('\n')}`);
  }
  return parts.join('\n\n');
}

export function stats() {
  const byMaterial = {};
  for (const f of mem.feedback) {
    const s = (byMaterial[f.material] ||= { n: 0, sum: 0 });
    s.n += 1; s.sum += f.rating;
  }
  return {
    generations: mem.history.length,
    feedback: mem.feedback.length,
    activeLessons: mem.lessons.filter((l) => l.active).length,
    lastLearnAt: mem.meta.lastLearnAt,
    feedbackSinceLearn: mem.meta.feedbackSinceLearn,
    avgRating: Object.fromEntries(Object.entries(byMaterial).map(([k, v]) => [k, Math.round((v.sum / v.n) * 10) / 10])),
  };
}
