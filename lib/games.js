// Question bank for the games (live quiz + runner).
// Built-in: the 22 checked written-exam questions of the cobot module, plus quizzes the app made earlier.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAM = path.join(ROOT, '..', '02_cobot_module', 'exam_page', 'written_exam_questions.json');
const OUT = path.join(ROOT, 'output');

function examBank() {
  let parts = [];
  try { parts = JSON.parse(fs.readFileSync(EXAM, 'utf8')); } catch { return []; }
  const out = [];
  for (const p of parts) {
    for (const q of p.questions || []) {
      const opts = (q.lines || []).filter((l) => /^[A-D]\.\s/.test(l)).map((l) => l.slice(3).trim());
      const letter = String(q.answer || '').trim().charAt(0);
      const answer = 'ABCD'.indexOf(letter);
      if (opts.length < 2 || answer < 0 || answer >= opts.length) continue;
      out.push({ type: 'mc', q: q.question, options: opts, answer, explain: String(q.answer).slice(2).trim(), source: `Exam Q${q.no}`, goal: q.kind_goal || '' });
    }
  }
  return out;
}

function madeQuizzes() {
  const out = [];
  let files = [];
  try { files = fs.readdirSync(OUT).filter((f) => /_quiz_.*\.json$/.test(f)); } catch { return out; }
  for (const f of files.slice(-20)) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'));
      for (const q of j.questions || []) if (q.type === 'mc' || q.type === 'truefalse') out.push({ ...q, source: f.replace(/\.json$/, '') });
    } catch { /* skip */ }
  }
  return out;
}

export function questionBank() {
  return [...examBank(), ...madeQuizzes()];
}
