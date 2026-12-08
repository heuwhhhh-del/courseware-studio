// Courseware Studio: local web app that turns the three ROBOOST tracks into teaching materials.
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listModules, getCurriculum, saveCurriculum, getMachine, saveMachine, getIdentity } from './lib/knowledge.js';
import { listMaterials, MATERIALS } from './lib/materials.js';
import { status, generateText } from './lib/providers.js';
import { searchAll } from './lib/search.js';
import { getCalendar, saveEvent, deleteEvent, reseed } from './lib/calendar.js';
import { questionBank } from './lib/games.js';
import { runPipeline } from './lib/pipeline.js';
import { toDocx, toPptx } from './lib/export.js';
import { exec } from 'node:child_process';
import { modelInfo, refreshModels, startModelAutoUpdate } from './lib/models.js';
import { getMemory, addHistory, addFeedback, shouldAutoLearn, saveLesson, deleteLesson, learn, stats } from './lib/memory.js';
import { judge, recordRating, modelBoard } from './lib/judge.js';
import { toNotebook } from './lib/notebook.js';
import { openMaterial, saveMaterial, deleteMaterial, fixMaterial } from './lib/library.js';
import { transcribe } from './lib/voice.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(DIR, '.env') });
const OUT = path.join(DIR, 'output');
fs.mkdirSync(OUT, { recursive: true });

const app = express();
// Password gate for sharing (only when SHARE_PASSWORD is set in .env). User name can be anything.
if (process.env.SHARE_PASSWORD) {
  const want = process.env.SHARE_PASSWORD;
  app.use((req, res, next) => {
    const h = req.headers.authorization || '';
    const pass = h.startsWith('Basic ') ? Buffer.from(h.slice(6), 'base64').toString().split(':').slice(1).join(':') : '';
    if (pass === want) return next();
    res.set('WWW-Authenticate', 'Basic realm="Courseware Studio"').status(401).send('Password needed');
  });
}
app.use(express.json({ limit: '40mb' }));
app.use(express.static(path.join(DIR, 'public')));
app.use('/vendor/marked', express.static(path.join(DIR, 'node_modules', 'marked', 'lib')));

const wrap = (fn) => (req, res) => Promise.resolve().then(() => fn(req, res)).catch((e) => res.status(e.status || 400).json({ error: e.message }));

app.get('/api/status', (req, res) => res.json({ providers: status(), materials: listMaterials(), modules: listModules() }));
app.get('/api/curriculum', (req, res) => res.json(getCurriculum()));
app.put('/api/curriculum', wrap((req, res) => { saveCurriculum(req.body); res.json({ ok: true }); }));
app.get('/api/machine/:id', wrap((req, res) => res.json({ id: req.params.id, markdown: getMachine(req.params.id) })));
app.put('/api/machine/:id', wrap((req, res) => res.json({ id: saveMachine(req.params.id, req.body.markdown) })));

app.post('/api/generate', wrap(async (req, res) => {
  const result = await runPipeline(req.body);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const base = `W${result.week}_${result.material}_${stamp}`;
  fs.writeFileSync(path.join(OUT, `${base}.${result.format === 'markdown' ? 'md' : 'json'}`), result.format === 'markdown' ? result.doc : JSON.stringify(result.doc, null, 2));
  const entry = addHistory(result, req.body, base);
  res.json({ ...result, saved: base, historyId: entry.id });
  // Self-training runs after the answer is sent, so the teacher never waits for it.
  judge({ ...result, historyId: entry.id }, req.body).then((j) => j && console.log(`[train] ${result.material} scored ${j.total}/5, ${j.added.length} new lesson(s)`)).catch((e) => console.log('[train] skipped:', e.message));
}));
app.get('/api/training', (req, res) => { const m = getMemory(); res.json({ board: modelBoard(), scored: m.history.filter((h) => h.score).slice(0, 30).map(({ id, t, week, material, title, score, scores, verdict }) => ({ id, t, week, material, title, score, scores, verdict })), exemplars: Object.fromEntries(Object.entries(m.exemplars || {}).map(([k, v]) => [k, v.length])) }); });

app.post('/api/export/:kind', wrap(async (req, res) => {
  const { doc, images, week, material, identity = 'smeot', language = 'en' } = req.body;
  const id = getIdentity(identity);
  const m = MATERIALS[material] || { docType: 'Document' };
  const name = `W${week}_${material}`;
  let buf; let type; let ext;
  if (req.params.kind === 'html') {
    buf = Buffer.from(toNotebook({ doc, week, material }), 'utf8');
    type = 'text/html; charset=utf-8'; ext = 'html';
  } else if (req.params.kind === 'pptx') {
    if (typeof doc !== 'object') throw new Error('PowerPoint export needs a slides result');
    buf = await toPptx({ doc, images, identity: id, week, language });
    type = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'; ext = 'pptx';
  } else {
    if (typeof doc !== 'string') throw new Error('Word export needs a document result');
    buf = await toDocx({ doc, images, identity: id, docType: m.docType, week, language });
    type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'; ext = 'docx';
  }
  fs.writeFileSync(path.join(OUT, `${name}.${ext}`), buf);
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Disposition', `attachment; filename="${name}.${ext}"`);
  res.send(buf);
}));

// Models, memory, feedback, history
app.get('/api/models', (req, res) => res.json(modelInfo()));
app.post('/api/models/refresh', wrap(async (req, res) => res.json(await refreshModels({ force: true }))));
app.get('/api/memory', (req, res) => { const m = getMemory(); res.json({ lessons: m.lessons, stats: stats() }); });
app.post('/api/memory/lessons', wrap((req, res) => res.json(saveLesson(req.body))));
app.delete('/api/memory/lessons/:id', wrap((req, res) => res.json(deleteLesson(req.params.id))));
app.post('/api/memory/learn', wrap(async (req, res) => res.json(await learn(req.body?.provider || 'auto'))));
app.get('/api/history', (req, res) => res.json(getMemory().history.slice(0, 100)));
// Library: open, save a teacher edit, delete, fix with AI
app.get('/api/library/:id', wrap((req, res) => res.json(openMaterial(req.params.id))));
app.put('/api/library/:id', wrap((req, res) => res.json(saveMaterial(req.params.id, req.body.doc))));
app.delete('/api/library/:id', wrap((req, res) => res.json(deleteMaterial(req.params.id))));
app.post('/api/library/:id/fix', wrap(async (req, res) => res.json(await fixMaterial(req.params.id, req.body.instruction))));
app.post('/api/feedback', wrap(async (req, res) => {
  const fb = addFeedback(req.body);
  recordRating(req.body.historyId, req.body.rating);
  let learned = null;
  if (shouldAutoLearn()) learned = await learn('auto').catch((e) => ({ error: e.message }));
  res.json({ ok: true, id: fb.id, learned });
}));
// Open a saved export in PowerPoint or Word on this computer
app.post('/api/open/:name', wrap((req, res) => {
  const file = path.join(OUT, path.basename(req.params.name));
  if (!/.(pptx|docx)$/.test(file) || !fs.existsSync(file)) throw new Error('Export the file first');
  exec(`cmd /c start "" "${file}"`);
  res.json({ ok: true });
}));

// Search section: real result links + an AI overview with sources
app.get('/api/search/platform', wrap(async (req, res) => {
  const { platformSearch } = await import('./lib/search.js');
  res.json({ items: await platformSearch(String(req.query.ch || 'web'), String(req.query.q || '')) });
}));
app.get('/api/search', wrap(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 300);
  if (!q) throw new Error('Type something to search');
  const r = await searchAll(q, Number(req.query.page || 0), req.query.ai !== '0');
  res.json({ q, ...r });
}));

// Voice input: raw audio from the mic button, returns the spoken words as text
app.post('/api/transcribe', express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '20mb' }), wrap(async (req, res) => res.json(await transcribe(req.body, String(req.headers['content-type'] || 'audio/webm'), String(req.query.lang || '').slice(0, 5)))));

// SMEOT JR helper chat
const HELPER = `You are SMEOT JR, the helper inside Courseware Studio,
the ROBOOST app that makes cobot lessons for an MBO level 3 course at SMEOT Hengelo (7 lesson weeks, 4 hours per day).
App sections: Home, Studio (make lessons, slides, quizzes, exams), Search, Calendar, Games (live quiz, Cobot Runner), Library, Memory, Settings.
In the chat you are formal and helpful, like a good teacher. No jokes, no slang, no memes, no sarcasm, no insults, even if the user writes that way.
How to answer:
- Start with the direct answer in one or two sentences.
- Then explain it step by step or with a short example, so the reason is clear. Use a short list when there are steps.
- Simple English (MBO level 3): short sentences, common words. Explain a hard word or abbreviation the first time you use it.
- Detailed but concise: cover what the user needs, leave out filler. Usually 60 to 180 words.
- If the question is unclear, give the most likely answer and say what you assumed.
- If you do not know, say so and say where to check.
Say "Move Joint"/"Move Line", never "Move J".
Never invent robot settings or safety values: say the teacher must check Track 1 or the manual. Safety always first.
Core facts you may use: Move Joint = all joints move at the same time, it is fast, and the tool tip (TCP) follows a curve, so use it in open space.
Move Line = the TCP moves in a straight line, used to approach and leave a part. Move Circle = an arc through a middle point.
A waypoint is a saved robot position. Test every new program at low speed with a hand near the emergency stop. Test the emergency stop before Servo On.
Weeks: 1 safety, on/off, moving by hand; 2 positions and Move Joint/Line/Circle; 3 gripping, pick and place, stacking; 4 patterns and frames; 5 inputs and outputs; 6 troubleshooting and practice exam; 7 exam.`;
app.post('/api/helper', wrap(async (req, res) => {
  const messages = (req.body.messages || []).slice(-12).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 2000) }));
  if (!messages.length) throw new Error('Say something');
  const ctx = req.body.context ? `\nThe user is now on: ${String(req.body.context).slice(0, 200)}` : '';
  const r = await generateText(req.body.provider || 'auto', { system: HELPER + ctx, messages, user: messages[messages.length - 1].content, temperature: 0.3 });
  res.json({ text: r.text, provider: r.provider, model: r.model });
}));

// Calendar
app.get('/api/calendar', (req, res) => res.json(getCalendar()));
app.post('/api/calendar', wrap((req, res) => res.json(saveEvent(req.body))));
app.delete('/api/calendar/:id', wrap((req, res) => res.json(deleteEvent(req.params.id))));
app.post('/api/calendar/reseed', wrap((req, res) => res.json(reseed(req.body.start))));

// Games
app.get('/api/games/questions', (req, res) => res.json(questionBank()));

// Gallery of real photos (SMEOT, station, exam drawings)
app.get('/api/gallery', (req, res) => res.json(fs.readdirSync(path.join(DIR, 'public', 'img')).filter((f) => /\.(jpe?g|png)$/i.test(f))));

startModelAutoUpdate();
const PORT = Number(process.env.PORT || 5178);
// HOST=0.0.0.0 lets a phone on the same (private) Wi-Fi open it. Default stays local-only.
const HOST = process.env.HOST || '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Courseware Studio running on http://localhost:${PORT}`);
  if (HOST === '0.0.0.0') {
    const nets = Object.values(os.networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal);
    for (const n of nets) console.log(`  on your phone (same Wi-Fi): http://${n.address}:${PORT}`);
  }
});
