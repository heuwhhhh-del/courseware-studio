// Self-training loop. Runs in the background after every material:
//  1. An AI judge (a different model than the writer when possible) scores the material on a fixed rubric.
//  2. The score is stored per model and per material type. "auto" then sends each material type to the model
//     that scored best for it (with a little exploration so new or improved models get a chance).
//  3. The judge's improvement tips become style lessons (through the same safety guard as all lessons).
//  4. The best-scoring materials are kept as style examples for the next run.
// Facts and safety values are never learned here: they only come from Track 1.
import { generateText, config, resting, PROVIDERS } from './providers.js';
import { getMemory, saveMemory, addLearnedLesson } from './memory.js';
import { MATERIALS } from './materials.js';

const RUBRIC = ['language', 'structure', 'safety', 'faithfulness', 'classroom'];

function judgePrompt(doc, material, language) {
  const m = MATERIALS[material];
  const text = typeof doc === 'string' ? doc : JSON.stringify(doc);
  return `You are a strict reviewer of vocational teaching material (MBO level 3, cobots). Score the material below.
Material type: ${m?.label}. Brief: ${m?.brief}
Output language must be ${language === 'nl' ? 'Dutch' : 'English'}.

Score each 1-5 (5 = excellent):
- language: short sentences, simple words, hard words explained, active voice, no AI phrases, right language
- structure: follows the brief and template, clear headings, steps with checks, student part then teacher part
- safety: safety steps present where needed and never weakened
- faithfulness: no invented robot values or menu names; unknowns marked [REVIEW: ...] instead of guessed
- classroom: a teacher can use it tomorrow without extra work (timings, answers, materials)

Be hard to please. 3 = usable but plain, 4 = good with small problems, 5 = nothing to improve (rare).
Before you score, find at least two real weak spots (a long sentence, a missing check, a vague step, a hard word not explained).
A material with any weak spot cannot get 5 on that point.

Then give up to 3 concrete style tips (max 25 words each, start with a verb) that would raise the lowest scores next time.
Tips must be about style, structure or level only. Never about robot values, settings or weaker safety.

Answer only JSON: {"scores":{"language":0,"structure":0,"safety":0,"faithfulness":0,"classroom":0},"tips":["..."],"verdict":"one sentence"}

MATERIAL:
${text.slice(0, 14000)}`;
}

// Pick a judge that is not the writer, so a model does not grade its own work.
function pickJudge(writer) {
  const c = config();
  const ready = PROVIDERS.filter((p) => c[p]?.key && !resting(p));
  return ready.find((p) => p !== writer) || ready[0] || 'auto';
}

export async function judge(result, opts) {
  const mem = getMemory();
  const writer = (result.log || []).filter((l) => l.stage === 'draft' && l.provider && l.provider !== 'auto').map((l) => l.provider).pop() || 'unknown';
  const judgeP = pickJudge(writer);
  const r = await generateText(judgeP, { system: 'You output only valid JSON.', user: judgePrompt(result.doc, result.material, result.language), json: true, temperature: 0.1 });
  let j;
  try { j = JSON.parse(r.text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')); } catch { return null; }
  const scores = Object.fromEntries(RUBRIC.map((k) => [k, Math.max(1, Math.min(5, Number(j.scores?.[k]) || 3))]));
  const total = Math.round((RUBRIC.reduce((a, k) => a + scores[k], 0) / RUBRIC.length) * 10) / 10;

  // 1. per model + material stats
  mem.models ||= {};
  const s = ((mem.models[writer] ||= {})[result.material] ||= { n: 0, avg: 0, ratings: 0, ratingAvg: 0 });
  s.n += 1; s.avg = Math.round(((s.avg * (s.n - 1) + total) / s.n) * 100) / 100;

  // 2. tips -> lessons (guarded)
  const added = [];
  for (const tip of (j.tips || []).slice(0, 3)) {
    const l = addLearnedLesson(String(tip), result.material, `judge ${judgeP}: ${String(j.verdict || '').slice(0, 120)}`);
    if (l) added.push(l.text);
  }

  // 3. keep the best examples (style reference only)
  if (total >= 4.3 && typeof result.doc === 'string') {
    mem.exemplars ||= {};
    const list = (mem.exemplars[result.material] ||= []);
    list.push({ score: total, t: new Date().toISOString(), text: result.doc.split('---DOCENT---')[0].slice(0, 1800) });
    list.sort((a, b) => b.score - a.score);
    mem.exemplars[result.material] = list.slice(0, 3);
  }

  // 4. attach to the history entry
  const h = mem.history.find((x) => x.id === result.historyId);
  if (h) Object.assign(h, { score: total, scores, judge: judgeP, writer, verdict: String(j.verdict || '').slice(0, 200) });
  saveMemory();
  return { total, scores, tips: j.tips || [], added, judge: judgeP, writer };
}

// A teacher's star rating counts more than the judge: it moves the model's score for that material too.
export function recordRating(historyId, rating) {
  const mem = getMemory();
  const h = mem.history.find((x) => x.id === historyId);
  if (!h?.writer) return;
  const s = mem.models?.[h.writer]?.[h.material];
  if (!s) return;
  s.ratings += 1; s.ratingAvg = Math.round(((s.ratingAvg * (s.ratings - 1) + Number(rating)) / s.ratings) * 100) / 100;
  saveMemory();
}

// Routing: best model for this material. Score = judge average, blended with teacher stars when there are any.
// Models with fewer than 2 runs get tried first now and then (exploration), so the ranking keeps learning.
export function bestWriter(material) {
  const c = config();
  const ready = PROVIDERS.filter((p) => c[p]?.key && !resting(p));
  if (!ready.length) return 'auto';
  const mem = getMemory();
  const fresh = ready.filter((p) => (mem.models?.[p]?.[material]?.n || 0) < 2);
  if (fresh.length && Math.random() < 0.25) return fresh[Math.floor(Math.random() * fresh.length)];
  const score = (p) => {
    const s = mem.models?.[p]?.[material];
    if (!s?.n) return 2.5;
    return s.ratings ? s.avg * 0.4 + s.ratingAvg * 0.6 : s.avg;
  };
  return [...ready].sort((a, b) => score(b) - score(a))[0];
}

export function modelBoard() {
  const mem = getMemory();
  return mem.models || {};
}
