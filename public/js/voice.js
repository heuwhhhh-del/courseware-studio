// Voice input: a mic button next to every text box marked with data-mic.
// Click the mic, talk, and click again (or just stop talking for 2 seconds). The words appear in the box.
// data-mic="send" also submits the form after the words arrive (chat, search).
// Shortcut: Alt+M starts or stops the mic for the text box that has focus.
import { toast } from './app.js';

const SILENCE_MS = 2000;   // stop after this much quiet, once you have said something
const MAX_MS = 90000;      // hard stop
let active = null;         // { field, btn, rec, stream, ctx, timer, raf }

const supported = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
const mimeType = () => ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';

function insert(field, text) {
  text = text.trim();
  if (!text) return false;
  const v = field.value;
  const s = field.selectionStart ?? v.length;
  const e = field.selectionEnd ?? v.length;
  const before = v.slice(0, s); const after = v.slice(e);
  const pad = before && !/\s$/.test(before) ? ' ' : '';
  field.value = before + pad + text + (after && !/^\s/.test(after) ? ' ' : '') + after;
  const pos = (before + pad + text).length;
  try { field.setSelectionRange(pos, pos); } catch {}
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.focus();
  return true;
}

function setState(btn, st, label) {
  btn.dataset.state = st;
  btn.setAttribute('aria-pressed', st === 'rec' ? 'true' : 'false');
  btn.title = label;
  btn.setAttribute('aria-label', label);
}

async function start(field, btn) {
  if (active) await stop();
  if (!supported()) { toast('This browser cannot use the microphone. Try Chrome or Edge.', true); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) {
    toast(e.name === 'NotAllowedError' ? 'Microphone blocked. Allow the mic in the browser (lock icon next to the address) and try again.' : 'No microphone found.', true);
    return;
  }
  const type = mimeType();
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const a = active = { field, btn, rec, stream, chunks, started: Date.now(), heard: false, quietSince: Date.now() };

  // Level meter + silence detection
  try {
    a.ctx = new AudioContext();
    const an = a.ctx.createAnalyser(); an.fftSize = 512;
    a.ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    const loop = () => {
      if (active !== a) return;
      an.getByteTimeDomainData(buf);
      let sum = 0; for (const x of buf) sum += (x - 128) ** 2;
      const lvl = Math.min(1, Math.sqrt(sum / buf.length) / 30);
      btn.style.setProperty('--lvl', lvl.toFixed(2));
      const now = Date.now();
      if (lvl > 0.12) { a.heard = true; a.quietSince = now; }
      if ((a.heard && now - a.quietSince > SILENCE_MS) || now - a.started > MAX_MS) { stop(); return; }
      a.raf = requestAnimationFrame(loop);
    };
    loop();
  } catch {}

  rec.onstop = () => finish(a, new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' }));
  rec.start(250);
  setState(btn, 'rec', 'Listening… click to stop');
  field.classList.add('mic-live');
}

async function stop() {
  const a = active; if (!a) return;
  active = null;
  cancelAnimationFrame(a.raf);
  try { a.rec.state !== 'inactive' && a.rec.stop(); } catch {}
  a.stream.getTracks().forEach((t) => t.stop());
  a.ctx?.close().catch(() => {});
  a.field.classList.remove('mic-live');
}

async function finish(a, blob) {
  const { field, btn } = a;
  if (blob.size < 1500 || !a.heard) { setState(btn, 'idle', 'Speak instead of typing'); toast('I did not hear anything. Click the mic and talk.'); return; }
  setState(btn, 'busy', 'Turning speech into text…');
  try {
    const r = await fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': blob.type.split(';')[0] || 'audio/webm' }, body: blob });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Speech to text failed');
    if (!insert(field, j.text)) { toast('I did not catch any words. Try again a bit closer to the mic.'); return; }
    if (field.dataset.mic === 'send') field.form?.requestSubmit();
  } catch (e) { toast(e.message, true); } finally { setState(btn, 'idle', 'Speak instead of typing'); }
}

function attach(field) {
  if (field.dataset.micReady) return;
  field.dataset.micReady = '1';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mic-btn';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>';
  setState(btn, 'idle', 'Speak instead of typing');
  btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (btn.dataset.state === 'busy') return; active?.btn === btn ? stop() : start(field, btn); });
  if (field.tagName === 'TEXTAREA') { field.parentElement.classList.add('mic-host'); btn.classList.add('mic-in'); }
  field.after(btn);
}

export function initVoice() {
  document.querySelectorAll('[data-mic]').forEach(attach);
  document.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 'm' || e.key === 'M')) {
      const f = document.activeElement;
      if (f?.dataset?.micReady) { e.preventDefault(); f.nextElementSibling?.click(); }
      else if (active) { e.preventDefault(); stop(); }
    } else if (e.key === 'Escape' && active) stop();
  });
}
