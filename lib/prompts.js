// Prompt builder: combines the three tracks, the week plan and the chosen material.
import { MATERIALS } from './materials.js';

export const OUTPUT_RULES = `
OUTPUT FORMAT (Markdown, strict):
- "# " for the document title, "## " for sections. No numbered headings.
- Tip box: a line starting with "> [!TIP] ". Safety box: a line starting with "> [!SAFETY] ". Use SAFETY only for real safety points.
- Real photo / screenshot / wiring / teach pendant / safety part needed: write [VERIFIED_ASSET: short_file_name | Caption: caption]. Never describe these as AI images.
- Concept diagram that may be AI-drawn (Move Joint vs Move Line path, blending, stacking layers, zones, pictograms): write [AI_IMAGE: one-line English drawing prompt].
- Any technical value, step or setting that is NOT in Track 1: write [REVIEW: what must be checked] instead of guessing.
- Writing space for students: "Write: ______" in English, "Noteer: ______" in Dutch.
- Put the student part first. Then a line with exactly "---DOCENT---" (same marker in every language), then the instructor part (intent, coaching points, expected mistakes, safety limits, answer key).
- Tables in Markdown pipe format.`;

export const SLIDE_RULES = `
OUTPUT FORMAT: only valid JSON, no Markdown fences:
{"title": "...", "subtitle": "...", "slides": [{"title": "...", "bullets": ["..."], "notes": "speaker notes for the instructor", "visual": "", "safety": ""}]}
- "visual": "" or "AI_IMAGE: English drawing prompt" (concept diagrams only) or "VERIFIED_ASSET: file_name | caption" (real robot, screens, wiring, safety parts).
- "safety": "" or one short safety warning for that slide.
- Max 5 bullets per slide, max 12 words per bullet. Unknown technical facts: write "[REVIEW: ...]".`;

export const QUIZ_RULES = `
OUTPUT FORMAT: only valid JSON, no Markdown fences:
{"title": "...", "intro": "one sentence for the student", "questions": [
  {"type": "mc", "q": "question", "options": ["A", "B", "C", "D"], "answer": 0, "explain": "why the right answer is right", "why_wrong": ["", "the real student mistake behind option B", "...", "..."]},
  {"type": "truefalse", "q": "statement", "answer": true, "explain": "..."},
  {"type": "order", "q": "Put the steps in the right order", "items": ["step in correct order", "..."], "explain": "..."}
]}
- 8 to 12 questions, only about this week and earlier weeks. Mix the types, mostly "mc".
- Every wrong option comes from a real student mistake (a step missed, two things mixed up, a fix that works but is unsafe, true but not the answer).
- Spread the right answers over A-D. Facts only from Track 1; if a fact is missing, leave that question out.`;

export function extrasBlock(opts) {
  const parts = [];
  if (opts.differentiate) {
    parts.push(`DIFFERENTIATION: after the main student part add two sections before ---DOCENT---:
"## Extra support" (for students who struggle: a worked hint per hard step, a checklist, simpler words, same facts) and
"## Challenge" (for fast students: one NLQF 4 style extension task that uses only this week's and earlier topics). Keep the same facts and safety steps in all versions.`);
  }
  if (opts.glossary) {
    parts.push(`GLOSSARY: end the student part (before ---DOCENT---) with "## Word list": a table | English term | Dutch | Meaning in simple words | for the 6-12 technical words used in this document. Keep robot terms (TCP, Move Joint, Move Line, Servo On) in English in both columns.`);
  }
  return parts.join('\n\n');
}

export const HUMANIZER_RULES = `
WRITING RULES (humanizer, based on Wikipedia "Signs of AI writing"; apply in the output language):
- No "not X but Y" / "niet X maar Y" contrasts that only add weight. State the point.
- No one-line closers that repeat the paragraph. No dramatic fragments.
- No staged openers ("Let's dive in", "Laten we...", "Hier is wat je moet weten").
- No forced lists of three. Use the real number of items.
- No dashes as connectors between clauses. Use a full stop or comma.
- No inflated words (cruciaal, essentieel, naadloos, robuust, krachtig, game-changer, revolutionair) unless literally true.
- No bold labels at the start of every bullet. No title case in headings.
- No filler and no chat leftovers ("Natuurlijk!", "Ik hoop dat dit helpt").
- Short sentences. Vary length a little. Active voice. Start instructions with the verb.
- Every sentence must add something the reader does not have yet.`;

function weekBlock(curriculum, weekNo) {
  const w = curriculum.weeks.find((x) => x.week === Number(weekNo));
  if (!w) return 'No week selected.';
  const sched = w.schedule.map((s) => `  - ${s.min} min: ${s.part}`).join('\n');
  return [
    `COURSE: ${curriculum.title}. ${curriculum.weeks_total} weeks, ${curriculum.minutes_per_day} minutes per day.`,
    `WEEK ${w.week}: ${w.title}`,
    `Week goals:\n${w.goals.map((g) => `  - ${g}`).join('\n')}`,
    `Track 1 sections this week: ${w.track1_refs.join('; ')}`,
    `Practice bank items this week: ${w.practice_bank.join('; ') || 'none (exam week)'}`,
    `Exam theory domains touched: ${w.theory_domains.join(', ')}`,
    `Day schedule:\n${sched}`,
    curriculum.notes ? `Course notes: ${curriculum.notes}` : '',
    w.notes ? `Week notes: ${w.notes}` : '',
    `Only use content up to and including week ${w.week}. Do not teach topics planned for later weeks. Earlier weeks: ${curriculum.weeks.filter((x) => x.week < w.week).map((x) => `W${x.week} ${x.title}`).join(' | ') || 'none'}.`,
    `Later weeks (do NOT cover yet): ${curriculum.weeks.filter((x) => x.week > w.week).map((x) => `W${x.week} ${x.title}`).join(' | ') || 'none'}.`,
  ].join('\n');
}

export function systemPrompt(kb, opts) {
  const lang = opts.language === 'en'
    ? 'Write in simple English at MBO level 3 (short sentences, explain each hard word the first time). Keep robot terms like TCP, Move Joint, Move Line in English.'
    : 'Write in clear natural Dutch following Track 3, 3.4 (je-vorm, active voice, English robot terms kept and explained once).';
  return [
    'You are the content engine of a courseware app for vocational cobot education. You follow the knowledge base below and nothing else for technical facts.',
    'HIERARCHY: Track 1 (technical truth and safety) overrides everything. Track 2 sets level, structure and assessment. Track 3 sets language, layout and image rules.',
    'Never invent parameters, menu names, button labels or steps. If Track 1 does not contain a detail, insert a [REVIEW: ...] marker.',
    'Always write "Move Joint" and "Move Line" (and "Move Circle"). Never write "Move J" or "Move L" in student text.',
    lang,
    HUMANIZER_RULES,
    opts.memory ? `\n${opts.memory}` : '',
    '\n===== KNOWLEDGE BASE =====',
    kb.orchestration,
    kb.track1,
    kb.track2,
    kb.track3,
    '===== END KNOWLEDGE BASE =====',
  ].join('\n\n');
}

export function draftPrompt(curriculum, opts, research) {
  const m = MATERIALS[opts.material];
  if (!m) throw new Error(`Unknown material type: ${opts.material}`);
  return [
    weekBlock(curriculum, opts.week),
    `\nTARGET LEVEL: NLQF ${opts.level || 3}.`,
    `SMEOT context: ${opts.smeotContext ? 'ON (you may use the SMEOT local configuration)' : 'OFF (brand-neutral workshop, do not mention SMEOT setup)'}.`,
    `\nMAKE: ${m.label} (template ${m.template}).\n${m.brief}`,
    opts.topic ? `\nEXTRA WISH FROM THE TEACHER: ${opts.topic}` : '',
    research ? `\nBACKGROUND RESEARCH (unverified web notes; use only for realistic industrial context, NEVER for machine parameters or safety values):\n${research}` : '',
    m.format === 'markdown' ? extrasBlock(opts) : '',
    opts.detail === 'deep' ? DEEP_RULES : '',
    m.format === 'slides' ? SLIDE_RULES : m.format === 'quiz' ? QUIZ_RULES : OUTPUT_RULES,
  ].join('\n');
}

export function mergePrompt(drafts, material) {
  const isJson = ['slides', 'quiz'].includes(MATERIALS[material]?.format);
  return `You are the lead editor. Several AI writers made a draft of the same material. Merge them into ONE final version:
- Keep the clearest structure and the most concrete, student-friendly steps, examples and checks from any draft.
- Be complete and detailed, but keep every sentence simple (MBO level 3). One action per step.
- If drafts disagree on a technical fact, use Track 1. If Track 1 does not say it, write a [REVIEW: ...] marker.
- Keep all safety steps that appear in any draft. Never drop a SAFETY box.
- Do not mention the writers or that this was merged.
${isJson ? 'Output only valid JSON in the same schema.' : 'Output Markdown with the same markers and the ---DOCENT--- split.'}

${drafts.map((d, i) => `===== DRAFT ${i + 1} =====\n${d.text}`).join('\n\n')}`;
}

export const DEEP_RULES = `
DETAIL LEVEL: deep. Make the material complete enough that a substitute teacher can run it without help:
- Every step: the action, what the student should see (Check: ...), and the most common mistake at that step.
- Add a short worked example before the student does it alone.
- Timings per block in minutes, and what to do when a student is done early.
- Explain every hard word the first time in brackets. Keep sentences short.`;

export function reviewPrompt(draft, material) {
  const isSlides = ['slides', 'quiz'].includes(MATERIALS[material]?.format);
  return `You are the technical and didactic reviewer. Check the draft below against the knowledge base.
Fix in place:
- Any technical value, step, menu or term that contradicts or is missing from Track 1: correct it from Track 1, or replace it with a [REVIEW: ...] marker.
- Weakened or missing safety steps (startup check, emergency stop test before Servo On, safe shutdown): add them.
- Topics that belong to later weeks: remove them.
- "Move J"/"Move L" in student text: write "Move Joint"/"Move Line".
- AI_IMAGE used for real screens, buttons, wiring or safety parts: change to VERIFIED_ASSET.
Keep the same format${isSlides ? ' (valid JSON only)' : ' (Markdown with the same markers and the ---DOCENT--- split)'}. Return only the corrected document.

DRAFT:
${draft}`;
}

export function humanizePrompt(text, material) {
  const isSlides = ['slides', 'quiz'].includes(MATERIALS[material]?.format);
  return `Edit the text below so it reads like an experienced vocational teacher wrote it. Apply the WRITING RULES strictly.
Do not add or drop any fact, number, step, marker ([TIP], [SAFETY], [VERIFIED_ASSET], [AI_IMAGE], [REVIEW]) or table row. Keep headings, the ---DOCENT--- split and the language.
${isSlides ? 'Keep it valid JSON with the same keys. Only edit string values.' : ''}
Return only the final text.

TEXT:
${text}`;
}

export function researchPrompt(curriculum, opts) {
  const w = curriculum.weeks.find((x) => x.week === Number(opts.week));
  return `Search the web for short, real, current examples of how SMEs in the Netherlands or Europe use collaborative robots for: ${w?.title}. ${opts.topic || ''}
Give 3-6 bullet points with a concrete company type, task, and why a cobot fits, plus the source URL for each. No machine specs. Max 200 words.`;
}
