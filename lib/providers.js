// AI providers: Gemini (Google AI Studio), OpenAI (GPT), Mistral, Claude (Anthropic), Qwen (Qwen Cloud), GLM (Z.AI), plus an offline mock.
// Keys live only in .env on this computer and never go to the browser.
//
// "auto" = try the chosen provider first, and when it hits a rate limit, a quota, a server error or has no key,
// switch to the next ready provider. A provider that returned 429 rests for a while (cooldown) before it is tried again.
import { mockText, mockImage } from './mock.js';
import { bestModel } from './models.js';

const env = (k, d = '') => process.env[k] || d;

// OpenAI-compatible chat endpoints. GLM: https://docs.z.ai/guides/develop/http/introduction
const CHAT_URL = {
  openai: 'https://api.openai.com/v1/chat/completions',
  mistral: 'https://api.mistral.ai/v1/chat/completions',
  glm: `${env('GLM_BASE_URL', 'https://api.z.ai/api/paas/v4').replace(/\/$/, '')}/chat/completions`,
  deepseek: `${env('DEEPSEEK_BASE_URL', 'https://api.deepseek.com').replace(/\/$/, '')}/chat/completions`,
  qwen: `${env('QWEN_BASE_URL', 'https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1').replace(/\/$/, '')}/chat/completions`,
};

export const PROVIDERS = ['gemini', 'mistral', 'deepseek', 'glm', 'openai', 'claude', 'qwen'];

// Model choice: a model pinned in .env always wins. Otherwise the newest model found by the daily model check
// (lib/models.js), otherwise a safe default.
export function config() {
  const pick = (p, key, fallback) => env(key) || bestModel(p, 'text') || fallback;
  return {
    gemini: { key: env('GEMINI_API_KEY'), model: pick('gemini', 'GEMINI_MODEL', 'gemini-4-hydrogen'), imageModel: env('GEMINI_IMAGE_MODEL') || bestModel('gemini', 'image') || 'gemini-nano-banana-2.1' },
    openai: { key: env('OPENAI_API_KEY'), model: pick('openai', 'OPENAI_MODEL', 'gpt-5.5'), imageModel: env('OPENAI_IMAGE_MODEL') || bestModel('openai', 'image') || 'gpt-image-2.5-flare' },
    mistral: { key: env('MISTRAL_API_KEY'), model: pick('mistral', 'MISTRAL_MODEL', 'mistral-large-latest') },
    glm: { key: env('GLM_API_KEY'), model: pick('glm', 'GLM_MODEL', 'glm-5.3') },
    deepseek: { key: env('DEEPSEEK_API_KEY'), model: pick('deepseek', 'DEEPSEEK_MODEL', 'deepseek-chat') },
    qwen: { key: env('DASHSCOPE_API_KEY') || env('QWEN_API_KEY'), model: env('QWEN_MODEL', 'qwen4-max') },
    claude: { key: env('ANTHROPIC_API_KEY'), model: env('CLAUDE_MODEL', 'claude-sonnet-5-5') },
  };
}

// ---------- cooldown after rate limits ----------
const cooldown = {}; // provider -> timestamp until which it rests
const COOLDOWN_MS = Number(env('COOLDOWN_SECONDS', '90')) * 1000;
export function resting(p) { return (cooldown[p] || 0) > Date.now(); }
function rest(p, ms = COOLDOWN_MS) { cooldown[p] = Date.now() + ms; }

export function fallbackOrder() {
  const order = env('FALLBACK_ORDER', 'gemini,mistral,deepseek,glm,openai,claude,qwen').split(',').map((s) => s.trim()).filter((p) => PROVIDERS.includes(p));
  return [...new Set([...order, ...PROVIDERS])];
}

export function status() {
  const c = config();
  const s = {};
  for (const p of PROVIDERS) {
    s[p] = {
      ready: !!c[p].key,
      model: c[p].model,
      imageModel: c[p].imageModel,
      search: p === 'gemini',
      images: p === 'gemini' || p === 'openai',
      resting: resting(p),
      restingUntil: resting(p) ? new Date(cooldown[p]).toISOString() : null,
    };
  }
  s.mock = { ready: true, model: 'offline test', search: false, images: true, resting: false };
  s.auto = { ready: PROVIDERS.some((p) => c[p].key), order: fallbackOrder() };
  return s;
}

class ProviderError extends Error {
  constructor(provider, status, message, retryAfter) {
    super(message);
    this.provider = provider;
    this.status = status;
    this.retryAfter = retryAfter;
  }
  get switchable() {
    // Worth trying another provider: no key, rate limit / quota, overloaded or down.
    return this.status === 0 || this.status === 401 || this.status === 402 || this.status === 403 || this.status === 404 || this.status === 408 || this.status === 429 || this.status >= 500
      || /quota|rate.?limit|resource.?exhausted|overloaded|insufficient|balance|high demand/i.test(this.message);
  }
}

async function post(provider, url, headers, body, tries = 2) {
  for (let i = 0; i < tries; i++) {
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(180000) });
    } catch (e) {
      if (i < tries - 1) continue;
      throw new ProviderError(provider, 0, `${provider}: network error (${e.message})`);
    }
    if (res.ok) return res.json();
    const text = await res.text();
    const retryAfter = Number(res.headers.get('retry-after')) || 0;
    // One quick retry on a server error. A 429 goes straight to the next provider instead of waiting.
    if (res.status >= 500 && i < tries - 1) { await new Promise((r) => setTimeout(r, 1500)); continue; }
    throw new ProviderError(provider, res.status, `${provider} ${res.status}: ${text.slice(0, 300)}`, retryAfter);
  }
}

// ---------- text, one provider ----------
async function textFrom(provider, { system, user, messages, search = false, json = false, temperature = 0.4 }) {
  // messages: optional chat history [{role:'user'|'assistant', content}] for the helper; else one user turn.
  const turns = messages?.length ? messages : [{ role: 'user', content: user }];
  const c = config();
  if (provider === 'mock') return { ...mockText(user), provider: 'mock', model: 'offline test' };
  const p = c[provider];
  if (!p) throw new Error(`Unknown provider: ${provider}`);
  if (!p.key) throw new ProviderError(provider, 0, `${provider.toUpperCase()}_API_KEY missing in .env`);

  if (provider === 'gemini') {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { temperature },
    };
    // Search grounding and forced JSON do not mix reliably: search runs as a separate plain-text step.
    if (search) body.tools = [{ google_search: {} }];
    else if (json) body.generationConfig.responseMimeType = 'application/json';
    // The best model can be over quota or busy on a free key. Then try the lighter backup models before leaving Gemini.
    const models = [...new Set([p.model, ...env('GEMINI_BACKUP_MODELS', 'gemini-flash-lite-latest,gemini-flash-latest').split(',').map((x) => x.trim()).filter(Boolean)])];
    let r; let used = p.model; let lastErr;
    for (const m of models) {
      try { r = await post('gemini', `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { 'x-goog-api-key': p.key }, body, 1); used = m; break; } catch (e) {
        lastErr = e;
        if (!(e instanceof ProviderError) || !(e.status === 429 || e.status === 503 || e.status === 404)) throw e;
      }
    }
    if (!r) throw lastErr;
    const cand = r.candidates?.[0];
    const text = (cand?.content?.parts || []).map((x) => x.text || '').join('');
    const sources = (cand?.groundingMetadata?.groundingChunks || []).map((g) => g.web).filter(Boolean).map((w) => ({ title: w.title, uri: w.uri }));
    if (!text) throw new ProviderError('gemini', 502, `Gemini returned no text (${cand?.finishReason || 'unknown reason'})`);
    return { text, sources, provider, model: used };
  }

  if (provider === 'claude') {
    const r = await post('claude', 'https://api.anthropic.com/v1/messages', { 'x-api-key': p.key, 'anthropic-version': '2023-06-01' }, {
      model: p.model, max_tokens: 16000, temperature, messages: turns,
      system: json ? `${system}\n\nAnswer with valid JSON only.` : system,
    });
    const text = (r.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    if (!text) throw new ProviderError('claude', 502, 'Claude returned no text');
    return { text, sources: [], provider, model: p.model };
  }

  // OpenAI, Mistral, DeepSeek, GLM and Qwen share the OpenAI chat format.
  const body = { model: p.model, messages: [{ role: 'system', content: system }, ...turns] };
  if (provider !== 'openai') body.temperature = temperature;
  if (json) body.response_format = { type: 'json_object' };
  const r = await post(provider, CHAT_URL[provider], { Authorization: `Bearer ${p.key}` }, body);
  // Some models (Mistral reasoning, Qwen thinking) return a list of parts; keep only the text parts.
  const raw = r.choices?.[0]?.message?.content;
  const text = Array.isArray(raw) ? raw.filter((x) => x.type === 'text').map((x) => x.text).join('') : (raw || '');
  if (!text) throw new ProviderError(provider, 502, `${provider} returned no text`);
  return { text, sources: [], provider, model: p.model };
}

// ---------- text with automatic fallback ----------
// provider: 'auto' | 'gemini' | 'openai' | 'mistral' | 'glm' | 'mock'
// With a named provider, fallback still happens unless opts.strict is true.
export async function generateText(provider, args, { strict = false, onSwitch = () => {} } = {}) {
  if (provider === 'mock') return textFrom('mock', args);
  const c = config();
  const first = provider === 'auto' || !provider ? null : provider;
  let chain = first ? [first, ...fallbackOrder().filter((p) => p !== first)] : fallbackOrder();
  if (strict && first) chain = [first];
  chain = chain.filter((p) => c[p]?.key);
  if (!chain.length) throw new Error('No AI provider has a key. Add GEMINI_API_KEY, MISTRAL_API_KEY, DEEPSEEK_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, DASHSCOPE_API_KEY or GLM_API_KEY to .env, or pick "mock".');
  // Resting providers go to the back of the line, they are not skipped.
  chain = [...chain.filter((p) => !resting(p)), ...chain.filter((p) => resting(p))];

  const errors = [];
  for (const p of chain) {
    // Only Gemini does live Google Search. Other providers answer without live search and say so.
    const a = args.search && p !== 'gemini' ? { ...args, search: false, user: `${args.user}\n\n(No live web search is available here. Use general knowledge only, give no URLs, and say the notes are unverified.)` } : args;
    try {
      const r = await textFrom(p, a);
      if (errors.length) onSwitch({ from: errors.map((e) => e.provider), to: p });
      return { ...r, fallbackFrom: errors.map((e) => `${e.provider}: ${e.message.slice(0, 120)}`) };
    } catch (e) {
      if (e.status === 402 || /insufficient.?balance|recharge|no resource package/i.test(e.message)) rest(p, 60 * 60 * 1000);
      else if (e.status === 429 || /quota|resource.?exhausted|rate.?limit/i.test(e.message)) rest(p, (e.retryAfter || 0) * 1000 || COOLDOWN_MS);
      errors.push(e);
      if (!(e instanceof ProviderError) || !e.switchable) break;
    }
  }
  throw new Error(`All AI providers failed: ${errors.map((e) => e.message.slice(0, 160)).join(' | ')}`);
}

// ---------- images (concept illustrations only) ----------
const BLOCKED = /(screen|scherm|menu|teach ?pendant|interface|button layout|knoppen|wiring|bedrading|cable|kabel|connector|aansluit|schematic|schema|controller box|emergency stop|noodstop|dr\.? ?dart|safety (part|component))/i;

export function imageAllowed(prompt) {
  return !BLOCKED.test(prompt);
}

export function styledImagePrompt(prompt, identity) {
  const c = identity.colors;
  return `${prompt}. Style: crisp minimalist technical line drawing on a clean white background (#${c.base}), primary lines in dark blue (#${c.primary}), supporting fills in light gray (#${c.surface}), motion or warning accents only in red (#${c.safety}). No text inside the image, no shadows, no clutter. Simple concept illustration for vocational education.`;
}

async function imageFrom(provider, prompt) {
  const c = config();
  if (provider === 'mock') return mockImage();
  if (provider === 'gemini') {
    if (!c.gemini.key) throw new ProviderError('gemini', 0, 'GEMINI_API_KEY missing in .env');
    const r = await post('gemini', `https://generativelanguage.googleapis.com/v1beta/models/${c.gemini.imageModel}:generateContent`, { 'x-goog-api-key': c.gemini.key }, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '16:9' } },
    });
    const part = (r.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData?.data);
    if (!part) throw new ProviderError('gemini', 502, 'Gemini returned no image');
    return { mime: part.inlineData.mimeType || 'image/png', base64: part.inlineData.data };
  }
  if (provider === 'openai') {
    if (!c.openai.key) throw new ProviderError('openai', 0, 'OPENAI_API_KEY missing in .env');
    const r = await post('openai', 'https://api.openai.com/v1/images/generations', { Authorization: `Bearer ${c.openai.key}` }, { model: c.openai.imageModel, prompt, n: 1, size: '1536x1024' });
    const b64 = r.data?.[0]?.b64_json;
    if (!b64) throw new ProviderError('openai', 502, 'OpenAI returned no image');
    return { mime: 'image/png', base64: b64 };
  }
  throw new ProviderError(provider, 0, `${provider} cannot make images here`);
}

export async function generateImage(provider, prompt) {
  if (!imageAllowed(String(prompt).split('. Style:')[0])) throw new Error('Blocked by Track 3, 3.5: real screens, buttons, wiring and safety parts need a verified photo, not an AI image.');
  if (provider === 'mock') return mockImage();
  const chain = provider === 'auto' || !provider ? ['gemini', 'openai'] : [provider, ...['gemini', 'openai'].filter((p) => p !== provider)];
  const errors = [];
  for (const p of chain) {
    if (resting(p) && chain.length > 1 && p !== chain[chain.length - 1]) { errors.push(new Error(`${p} resting`)); continue; }
    try { return { ...(await imageFrom(p, prompt)), provider: p }; } catch (e) {
      if (e.status === 429) rest(p);
      errors.push(e);
      if (!(e instanceof ProviderError) || !e.switchable) break;
    }
  }
  throw new Error(`No image made: ${errors.map((e) => e.message.slice(0, 140)).join(' | ')}`);
}
