// Voice input: turns a short recording from the browser microphone into text.
// First try Mistral's speech model (Voxtral), then Gemini (it can listen to audio too).
// Keys stay in .env. The audio is not saved on disk.
const env = (k, d = '') => process.env[k] || d;

async function mistral(buf, mime, lang) {
  const key = env('MISTRAL_API_KEY');
  if (!key) throw new Error('no Mistral key');
  const fd = new FormData();
  fd.append('model', env('MISTRAL_STT_MODEL', 'voxtral-mini-latest'));
  fd.append('file', new Blob([buf], { type: mime }), `voice.${mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : 'webm'}`);
  if (lang) fd.append('language', lang);
  const r = await fetch('https://api.mistral.ai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`mistral ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return (await r.json()).text || '';
}

async function gemini(buf, mime, lang) {
  const key = env('GEMINI_API_KEY');
  if (!key) throw new Error('no Gemini key');
  const models = env('GEMINI_STT_MODELS', 'gemini-flash-lite-latest,gemini-flash-latest').split(',').map((s) => s.trim());
  let last;
  for (const m of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ contents: [{ role: 'user', parts: [
        { inlineData: { mimeType: mime.split(';')[0], data: buf.toString('base64') } },
        { text: `Write down exactly what is said in this recording${lang ? ` (language: ${lang})` : ''}. Return only the words, no comments. If nothing is said, return nothing.` },
      ] }], generationConfig: { temperature: 0 } }),
    });
    if (r.ok) { const j = await r.json(); return (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim(); }
    last = new Error(`gemini ${r.status}`);
  }
  throw last;
}

export async function transcribe(buf, mime = 'audio/webm', lang = '') {
  if (!buf?.length) throw new Error('The recording is empty. Hold the mic a bit longer.');
  if (buf.length > 20 * 1024 * 1024) throw new Error('The recording is too long. Keep it under a few minutes.');
  const errors = [];
  for (const fn of [mistral, gemini]) {
    try { const text = (await fn(buf, mime, lang)).trim(); return { text }; } catch (e) { errors.push(`${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ""}`); }
  }
  console.log('[voice] failed:', errors.join(' | '));
  const e = new Error('Speech to text is not available right now. Please type, or try again in a minute.');
  e.status = 503; throw e;
}
