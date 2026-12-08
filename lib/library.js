// Library actions: open, save a teacher edit, delete, and "fix with AI" for a saved material.
// Files live in output/<saved>.md (documents) or output/<saved>.json (slides, quizzes).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getMemory, saveMemory, addFeedback } from './memory.js';
import { generateText } from './providers.js';
import { buildKnowledge } from './knowledge.js';
import { systemPrompt, HUMANIZER_RULES } from './prompts.js';
import { MATERIALS } from './materials.js';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'output');

function entry(id) {
  const h = getMemory().history.find((x) => x.id === id);
  if (!h) throw Object.assign(new Error('This material is not in the library any more.'), { status: 404 });
  return h;
}
// Only plain file names inside output/, never a path from the request.
function fileOf(h) {
  const base = path.basename(String(h.saved || ''));
  for (const ext of ['md', 'json']) { const f = path.join(OUT, `${base}.${ext}`); if (fs.existsSync(f)) return { f, ext }; }
  return null;
}
const markers = (doc) => (JSON.stringify(doc).match(/\[REVIEW:[^\]]*\]/g) || []);

export function openMaterial(id) {
  const h = entry(id); const file = fileOf(h);
  if (!file) throw Object.assign(new Error('The file for this material was moved or deleted.'), { status: 404 });
  const raw = fs.readFileSync(file.f, 'utf8');
  const doc = file.ext === 'md' ? raw : JSON.parse(raw);
  return { ...h, historyId: h.id, doc, images: {}, reviewMarkers: markers(doc), format: file.ext === 'md' ? 'markdown' : (MATERIALS[h.material]?.format || (doc.questions ? 'quiz' : 'slides')) };
}

export function saveMaterial(id, doc, { learnFrom = true } = {}) {
  const h = entry(id); const file = fileOf(h);
  if (!file) throw Object.assign(new Error('The file for this material was moved or deleted.'), { status: 404 });
  if (file.ext === 'md' && typeof doc !== 'string') throw new Error('This material is a text document.');
  if (file.ext === 'json' && (typeof doc !== 'object' || !doc)) throw new Error('This material needs valid JSON.');
  const before = fs.readFileSync(file.f, 'utf8');
  const after = file.ext === 'md' ? doc : JSON.stringify(doc, null, 2);
  fs.writeFileSync(file.f, after);
  Object.assign(h, { edited: new Date().toISOString(), title: file.ext === 'md' ? ((doc.match(/^#\s+(.+)$/m) || [])[1] || h.title) : (doc.title || h.title), reviewMarkers: markers(doc).length });
  saveMemory();
  // A teacher's correction is the best training signal: it goes into feedback so the style learner sees it.
  if (learnFrom && before !== after) addFeedback({ historyId: h.id, week: h.week, material: h.material, language: h.language, rating: 3, comment: 'Teacher edited this material in the library.', original: before, edited: after });
  return openMaterial(id);
}

export function deleteMaterial(id) {
  const mem = getMemory(); const h = entry(id);
  const base = path.basename(String(h.saved || ''));
  let removed = 0;
  if (base) for (const ext of ['md', 'json']) { const f = path.join(OUT, `${base}.${ext}`); if (fs.existsSync(f)) { fs.unlinkSync(f); removed++; } }
  mem.history = mem.history.filter((x) => x.id !== id);
  saveMemory();
  return { ok: true, removed };
}

// AI fix: rewrite the material following the teacher's instruction. Returns a proposal; nothing is saved until the teacher saves it.
export async function fixMaterial(id, instruction) {
  const m = openMaterial(id);
  const ask = String(instruction || '').trim().slice(0, 600);
  if (!ask) throw new Error('Say what should change, for example "make the steps shorter".');
  const opts = { week: m.week, material: m.material, language: m.language || 'en', level: m.level || 3 };
  const system = systemPrompt(buildKnowledge({}), opts);
  const isJson = typeof m.doc !== 'string';
  const user = `A teacher wants this ${MATERIALS[m.material]?.label || 'material'} (week ${m.week}) changed.

TEACHER'S REQUEST: ${ask}

RULES:
- Change only what the request asks for. Keep everything else the same: structure, headings, order, the teacher part (after ---DOCENT---).
- Never invent robot values, menu names or safety values. Keep every [REVIEW: ...], [VERIFIED_ASSET: ...] and [AI_IMAGE: ...] marker unless the request is about it.
- Never remove or weaken a safety step, even if asked. If the request would do that, keep the safety step and do the rest.
- Output language: ${opts.language === 'nl' ? 'Dutch' : 'English (simple, MBO level 3)'}.
${HUMANIZER_RULES || ''}
${isJson ? 'Return ONLY the full updated JSON, same shape as the input.' : 'Return ONLY the full updated Markdown document, no comments before or after.'}

CURRENT MATERIAL:
${isJson ? JSON.stringify(m.doc) : m.doc}`;
  const r = await generateText('auto', { system, user, json: isJson, temperature: 0.3 });
  let doc = r.text.trim().replace(/^```(?:json|markdown|md)?\s*/i, '').replace(/```\s*$/, '');
  if (isJson) { try { doc = JSON.parse(doc); } catch { throw new Error('The AI fix came back broken. Try again or say it differently.'); } }
  return { doc, reviewMarkers: markers(doc).length };
}
