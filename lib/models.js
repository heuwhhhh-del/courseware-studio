// Model auto-update: once a day (and on demand) ask every provider which models it offers,
// then pick the newest stable text and image model per provider. The result is cached in data/models.json.
// A model pinned in .env (GEMINI_MODEL, OPENAI_MODEL, ...) always wins over the automatic pick.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DIR, 'models.json');
const DAY = 24 * 60 * 60 * 1000;

let cache = load();
function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { checkedAt: null, providers: {} }; }
}
function save() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(cache, null, 2));
}

export function modelInfo() { return cache; }
export function bestModel(provider, kind = 'text') { return cache.providers?.[provider]?.[kind] || ''; }

// ---------- ranking ----------
const SKIP = /(embed|tts|audio|speech|whisper|transcri|moderation|realtime|search-preview|vision-only|ocr|rerank|guard|davinci|babbage|codestral-embed|aqa|learnlm|robotics|live|native-audio|computer-use|legal|code|coder|devstral|ft:|thinking-exp)/i;
const UNSTABLE = /(preview|-exp\b|experimental|alpha|beta|(^|-)test(-|$)|dated|\d{4}-\d{2}-\d{2}|-\d{4}$|-\d{6,8})/i;

// Turns "gpt-5.5-mini" into [5,5] and a size penalty, so newer and bigger general models rank first.
function score(id) {
  const nums = (id.match(/\d+(\.\d+)?/g) || []).map(Number);
  const version = nums.length ? nums[0] * 1000 + (nums[1] || 0) : 0;
  let s = version;
  if (/latest/.test(id)) s += 0.5;
  if (/(mini|nano|lite|flash|small|tiny|air|turbo)/i.test(id)) s -= 0.3; // cheaper variants rank just below the full model
  if (UNSTABLE.test(id)) s -= 100000;
  return s;
}
function pickBest(ids, filter) {
  const list = ids.filter((id) => !SKIP.test(id)).filter(filter);
  return list.sort((a, b) => score(b) - score(a))[0] || '';
}

async function getJson(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

const FETCHERS = {
  async gemini(key) {
    const r = await getJson('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { 'x-goog-api-key': key });
    const models = (r.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
    return {
      all: models,
      text: pickBest(models, (id) => /^gemini/.test(id) && !/image|banana/.test(id)),
      image: pickBest(models, (id) => /(image|banana)/.test(id)),
    };
  },
  async openai(key) {
    const r = await getJson('https://api.openai.com/v1/models', { Authorization: `Bearer ${key}` });
    const models = (r.data || []).map((m) => m.id);
    return {
      all: models,
      text: pickBest(models, (id) => /^gpt-\d/.test(id) && !/image|instruct/.test(id)),
      image: pickBest(models, (id) => /^gpt-image/.test(id)),
    };
  },
  async mistral(key) {
    const r = await getJson('https://api.mistral.ai/v1/models', { Authorization: `Bearer ${key}` });
    const models = (r.data || []).map((m) => m.id);
    // Mistral keeps "-latest" aliases up to date itself, so prefer mistral-medium-latest (large is a slow reasoning model now).
    const text = models.includes('mistral-medium-latest') ? 'mistral-medium-latest' : pickBest(models, (id) => /^mistral-(large|medium)/.test(id));
    return { all: models, text };
  },
  async deepseek(key) {
    const r = await getJson(`${(process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '')}/models`, { Authorization: `Bearer ${key}` });
    const models = (r.data || []).map((m) => m.id);
    // "deepseek-chat" is DeepSeek's alias for its newest chat model; the reasoner is slower and kept out of drafting.
    return { all: models, text: models.includes('deepseek-chat') ? 'deepseek-chat' : pickBest(models, (id) => /^deepseek/.test(id) && !/reason/.test(id)) };
  },
  async glm(key) {
    const base = (process.env.GLM_BASE_URL || 'https://api.z.ai/api/paas/v4').replace(/\/$/, '');
    const r = await getJson(`${base}/models`, { Authorization: `Bearer ${key}` });
    const models = (r.data || []).map((m) => m.id);
    return { all: models, text: pickBest(models, (id) => /^glm-\d/i.test(id) && !/(image|v$|\dv)/i.test(id)) };
  },
};

export async function refreshModels({ force = false } = {}) {
  if (!force && cache.checkedAt && Date.now() - Date.parse(cache.checkedAt) < DAY) return cache;
  const keys = { gemini: process.env.GEMINI_API_KEY, openai: process.env.OPENAI_API_KEY, mistral: process.env.MISTRAL_API_KEY, glm: process.env.GLM_API_KEY, deepseek: process.env.DEEPSEEK_API_KEY };
  const next = { checkedAt: new Date().toISOString(), providers: { ...cache.providers } };
  for (const [p, fn] of Object.entries(FETCHERS)) {
    if (!keys[p]) { next.providers[p] = { ...(next.providers[p] || {}), note: 'no key' }; continue; }
    try {
      const found = await fn(keys[p]);
      const prev = cache.providers?.[p] || {};
      next.providers[p] = {
        text: found.text || prev.text || '',
        image: found.image || prev.image || '',
        count: found.all.length,
        changed: (found.text && prev.text && found.text !== prev.text) ? `${prev.text} -> ${found.text}` : '',
        note: '',
      };
    } catch (e) {
      next.providers[p] = { ...(cache.providers?.[p] || {}), note: `check failed (${e.message})` };
    }
  }
  cache = next;
  save();
  return cache;
}

// Call once at startup: checks now if the cache is older than a day, then every 24 hours.
export function startModelAutoUpdate(log = console.log) {
  const run = () => refreshModels().then((c) => {
    const changed = Object.entries(c.providers).filter(([, v]) => v.changed).map(([p, v]) => `${p}: ${v.changed}`);
    if (changed.length) log(`Model update: ${changed.join(', ')}`);
  }).catch((e) => log(`Model check failed: ${e.message}`));
  run();
  const t = setInterval(run, DAY);
  t.unref?.();
}
