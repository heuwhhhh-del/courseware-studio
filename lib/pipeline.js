// The multi-AI pipeline: research (Gemini + Google Search) -> draft -> technical review -> humanizer -> images.
import { buildKnowledge, getCurriculum } from './knowledge.js';
import { MATERIALS } from './materials.js';
import { systemPrompt, draftPrompt, reviewPrompt, humanizePrompt, researchPrompt } from './prompts.js';
import { generateText, generateImage, imageAllowed, styledImagePrompt, config, resting } from './providers.js';
import { mergePrompt } from './prompts.js';
import { memoryBlock, exemplarBlock } from './memory.js';
import { bestWriter } from './judge.js';

function parseSlides(text) {
  const clean = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  return JSON.parse(clean.slice(start, end + 1));
}

export function findImagePrompts(doc, isSlides) {
  if (isSlides) {
    if (!doc.slides) return [];
    return doc.slides
      .map((s, i) => ({ key: `slide-${i}`, prompt: (s.visual || '').startsWith('AI_IMAGE:') ? s.visual.slice(9).trim() : '' }))
      .filter((x) => x.prompt);
  }
  return [...doc.matchAll(/\[AI_IMAGE:\s*([^\]]+)\]/g)].map((m, i) => ({ key: `img-${i}`, prompt: m[1].trim() }));
}

export async function runPipeline(opts, onStep = () => {}) {
  const log = [];
  const step = (s) => { log.push({ t: new Date().toISOString(), ...s }); onStep(s); };
  const material = MATERIALS[opts.material];
  if (!material) throw new Error('Pick a material type');
  const isSlides = ['slides', 'quiz'].includes(material.format);
  for (const k of ['drafter', 'reviewer', 'humanizer']) if (!opts[k]) opts[k] = 'auto';
  // Self-training: 'auto' writes with the model that scored best for this material so far.
  if (opts.drafter === 'auto') opts.drafter = bestWriter(opts.material);
  opts.memory = [memoryBlock(opts), exemplarBlock(opts.material)].filter(Boolean).join('\n\n');
  // The knowledge base is partly Dutch; repeat the output language in every step so it never drifts.
  const LANG = `

OUTPUT LANGUAGE: ${opts.language === 'nl' ? 'Dutch' : 'English (simple, MBO level 3)'}. Every title, question, option and sentence must be in this language.`;
  const kb = buildKnowledge(opts);
  const curriculum = getCurriculum();
  const system = systemPrompt(kb, opts);

  let research = '';
  let sources = [];
  if (opts.research) {
    step({ stage: 'research', provider: 'gemini', msg: 'Searching the web' });
    try {
      const r = await generateText(opts.researchProvider || 'gemini', { system: 'You are a careful researcher. Cite sources.', user: researchPrompt(curriculum, opts), search: true });
      research = r.text;
      sources = r.sources;
    } catch (e) {
      step({ stage: 'research', error: e.message });
    }
  }

  step({ stage: 'draft', provider: opts.drafter, msg: `Writing ${material.label}` });
  let d;
  // Team mode: up to three AIs write their own draft at the same time, then one editor merges the best of each.
  const team = opts.ensemble ? ['gemini', 'mistral', 'deepseek', 'claude', 'openai', 'glm', 'qwen'].filter((p) => config()[p]?.key && !resting(p)).slice(0, 3) : [];
  if (team.length >= 2) {
    step({ stage: 'draft', msg: `Writing ${team.length} versions at the same time` });
    const user = draftPrompt(curriculum, opts, research) + LANG;
    const drafts = (await Promise.allSettled(team.map((p) => generateText(p, { system, user, json: isSlides }, { strict: true }))))
      .map((x, i) => (x.status === 'fulfilled' ? { p: team[i], text: x.value.text } : (step({ stage: 'draft', error: `${team[i]}: ${x.reason.message.slice(0, 140)}` }), null))).filter(Boolean);
    if (drafts.length >= 2) {
      step({ stage: 'merge', provider: opts.drafter, msg: `Merging ${drafts.length} versions into one clear version` });
      d = await generateText(opts.drafter, { system, user: mergePrompt(drafts, opts.material) + LANG, json: isSlides, temperature: 0.2 });
    } else if (drafts.length === 1) d = { text: drafts[0].text, provider: drafts[0].p, model: '' };
  }
  if (!d) d = await generateText(opts.drafter, { system, user: draftPrompt(curriculum, opts, research) + LANG, json: isSlides });
  let { text } = d;
  step({ stage: 'draft', provider: d.provider, model: d.model, msg: 'First version written' });

  if (opts.reviewer && opts.reviewer !== 'none') {
    step({ stage: 'review', provider: opts.reviewer, msg: 'Checking facts against Track 1 and the week plan' });
    try {
      text = (await generateText(opts.reviewer, { system, user: reviewPrompt(text, opts.material) + LANG, json: isSlides, temperature: 0.1 })).text;
    } catch (e) { step({ stage: 'review', error: e.message }); }
  }

  if (opts.humanizer && opts.humanizer !== 'none') {
    step({ stage: 'humanize', provider: opts.humanizer, msg: 'Humanizer pass' });
    try {
      text = (await generateText(opts.humanizer, { system, user: humanizePrompt(text, opts.material) + LANG, json: isSlides, temperature: 0.5 })).text;
    } catch (e) { step({ stage: 'humanize', error: e.message }); }
  }

  let doc = text;
  if (isSlides) {
    try { doc = parseSlides(text); } catch { throw new Error('The slide output was not valid JSON. Try again or pick another drafter.'); }
  } else {
    doc = text.replace(/^```(?:markdown)?\s*/i, '').replace(/```\s*$/, '');
    doc = doc.replace(/Move J\b/g, 'Move Joint').replace(/Move L\b/g, 'Move Line');
  }

  const images = {};
  if (opts.images && opts.imageProvider && opts.imageProvider !== 'none') {
    const wanted = findImagePrompts(doc, isSlides).slice(0, Number(opts.maxImages || 3));
    for (const w of wanted) {
      if (!imageAllowed(w.prompt)) { step({ stage: 'image', error: `Skipped (Track 3 rule): ${w.prompt}` }); continue; }
      step({ stage: 'image', provider: opts.imageProvider, msg: w.prompt });
      try {
        images[w.key] = { prompt: w.prompt, ...(await generateImage(opts.imageProvider, styledImagePrompt(w.prompt, kb.identity))) };
      } catch (e) { step({ stage: 'image', error: e.message }); }
    }
  }

  const reviewMarkers = (isSlides ? JSON.stringify(doc) : doc).match(/\[REVIEW:[^\]]*\]/g) || [];
  step({ stage: 'done', msg: `${reviewMarkers.length} review marker(s) for the teacher` });
  return { language: opts.language || 'en', format: material.format, material: opts.material, week: Number(opts.week), doc, images, research, sources, reviewMarkers, log };
}
