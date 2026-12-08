// SMEOT JR: a pixel cobot helper. Sits tucked in the corner and pops up with a random odd animation when you do something. Click it to chat via /api/helper.
import { $, esc, getJson } from './app.js';
import { kindFor, lineFor } from './jr-lines.js';

// 16x16 sprite. Palette: . empty, k outline, b SMEOT blue, d dark blue, w white, g grey, e eye, r cheek, y lamp, s screen
const PAL = { k: '#16223b', b: '#0093d0', d: '#006d9c', w: '#ffffff', g: '#adafb2', e: '#16223b', r: '#ff8fa3', y: '#ffd23f', s: '#bfe9fb', h: '#ffffff' };
const BASE = [
  '.......yy.......',
  '.......kk.......',
  '....kkkkkkkk....',
  '...kbbbbbbbbk...',
  '..kbsssssssssk..',
  '..kbsessssessk..',
  '..kbsessssessk..',
  '..kbsrsssssrsk..',
  '..kbssskksssbk..',
  '...kbbbbbbbbk...',
  '....kkkkkkkk....',
  '..kk.kggggk.kk..',
  '.kbk.kgwwgk.kbk.',
  '.kk..kggggk..kk.',
  '.....kk..kk.....',
  '....kdk..kdk....',
];
function frameRows({ blink = false, wave = 0, mood = 'happy' } = {}) {
  const rows = BASE.map((r) => r.split(''));
  if (blink) { rows[5][5] = 's'; rows[5][10] = 's'; rows[6][5] = 'k'; rows[6][10] = 'k'; }
  if (mood === 'wow') { rows[8][7] = 'k'; rows[8][8] = 'k'; rows[9][7] = 'k'; }
  if (wave) { // lift the right arm
    rows[12][13] = '.'; rows[12][14] = '.'; rows[12][15] = '.'; rows[13][13] = '.'; rows[13][14] = '.';
    rows[10][13] = 'k'; rows[10][14] = 'k'; rows[11][13] = 'k'; rows[11][14] = 'b'; rows[11][15] = 'k';
  }
  return rows;
}
export function drawJr(ctx, x, y, size, opts = {}) {
  const rows = frameRows(opts); const px = size / 16;
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
    const ch = rows[r][c]; if (ch === '.') continue;
    ctx.fillStyle = PAL[ch]; ctx.fillRect(Math.round(x + c * px), Math.round(y + r * px), Math.ceil(px), Math.ceil(px));
  }
  if (opts.lamp) { ctx.fillStyle = 'rgba(255,210,63,.35)'; ctx.fillRect(x + 6 * px, y - px, 4 * px, 2 * px); }
}

const TIPS = {
  home: ['Hi! I am SMEOT JR. Click me to chat.', 'Tip: the calendar shows every lesson day.', 'Want a lesson? Go to the Studio.'],
  studio: ['Pick a week, then a material.', 'Best of several writes more than one version and keeps the clearest.', 'Yellow markers = a teacher must check that fact.'],
  search: ['Ask me or search the web here.', 'Scholar finds real sources for APA 7.'],
  calendar: ['Click any day to add an event.', 'Move all lesson days with one date.'],
  games: ['Cobot Runner: switch lanes to the right answer!', 'Live quiz works great on the beamer.'],
  library: ['Everything you made lives here.'],
  memory: ['I learn style from your ratings. Never facts.'],
  ai: ['I score every material I make, so I get a bit better each time.'],
};

let el, bot, cvs, ctx, mini, mctx;
let talkTimer, hideTimer, idleTimer, lastPop = 0;
let blink = false, wave = 0, mood = 'happy', view = 'home';
const chat = [];

// Odd moves JR does when it pops up. Each one is a CSS animation on the canvas.
const MOVES = ['spin', 'flip', 'boing', 'jelly', 'glitch', 'rocket', 'moonwalk', 'dizzy', 'tiny', 'headbang'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Siuuu moments: now and then JR celebrates with a sound clip and a jump picture. Clips are in public/sound (claps cut out).
const CLIPS = [
  { src: '/sound/siuuu.mp3', text: 'SIUUUUUU!' },
  { src: '/sound/hehe_siuuu.mp3', text: 'Hehehe… SIUUUU!' },
  { src: '/sound/gracias.mp3', text: 'Muchas gracias, afición. Esto es para vosotros. SIUUU!' },
];
const BIG = ['generated', 'win', 'right', 'saved', 'libfix', 'notebook', 'export'];
let lastSiuuu = 0, audio;
const soundOn = () => { try { return localStorage.getItem('cs-jr-sound') !== 'off'; } catch { return true; } };
function siuuuChance(kind) {
  if (Date.now() - lastSiuuu < 20000) return false;        // never two in a row
  return Math.random() < (kind === 'win' ? 1 : BIG.includes(kind) ? 0.3 : 0.06);
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#0093d0', '#ffd23f', '#ff8fa3', '#bfe9fb', '#2e9e6a', '#ffffff'];
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('i');
    s.style.cssText = `--x:${(Math.random() * 2 - 1) * 46}vw;--y:${-30 - Math.random() * 55}vh;--r:${Math.random() * 720 - 360}deg;--d:${0.9 + Math.random() * 0.8}s;background:${pick(cols)}`;
    box.append(s);
  }
  document.body.append(box); setTimeout(() => box.remove(), 2200);
}
let clipIdx = -1;
function siuuu(big = false, which) {
  lastSiuuu = Date.now();
  // A chosen clip, or the next one in order, so all three come round (siuuu, hehehe siuuu, muchas gracias).
  clipIdx = typeof which === 'number' ? which : (clipIdx + 1) % CLIPS.length;
  const clip = CLIPS[clipIdx];
  if (big) confetti();
  const img = $('#jrSiuuu');
  if (soundOn()) { try { audio?.pause(); audio = new Audio(clip.src); audio.volume = 0.8; audio.play().catch(() => {}); } catch {} }
  if (img && img.naturalWidth) { img.hidden = false; img.classList.remove('go'); void img.offsetWidth; img.classList.add('go'); setTimeout(() => { img.hidden = true; img.classList.remove('go'); }, 2600); }
  jr.say(clip.text, 'rocket');
}

function paint() {
  ctx.clearRect(0, 0, 32, 32); drawJr(ctx, 0, 0, 32, { blink, wave, mood });
  if (mctx) { mctx.clearRect(0, 0, 32, 32); drawJr(mctx, 0, 0, 32, { blink, wave }); }
}
function anim(cls) {
  bot.classList.remove(...MOVES, 'hop');
  void bot.offsetWidth;
  bot.classList.add(cls);
  setTimeout(() => bot.classList.remove(cls), 1300);
}
// Pop up from the corner, do a move, then slide back down after a while.
function popUp(move = pick(MOVES), stay = 3200) {
  if (!el || el.hidden) return;
  el.classList.add('up');
  anim(move);
  mood = Math.random() < 0.4 ? 'wow' : 'happy';
  wave = 1; paint(); setTimeout(() => { wave = 0; mood = 'happy'; paint(); }, 900);
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { if ($('#jrBubble').hidden) el.classList.remove('up'); else hideTimer = setTimeout(() => el.classList.remove('up'), 2500); }, stay);
}

export const jr = {
  say(text, move) {
    if (!el) return;
    const b = $('#jrBubble'); b.textContent = text; b.hidden = false;
    popUp(move && MOVES.includes(move) ? move : pick(MOVES), Math.max(3500, text.length * 70));
    clearTimeout(talkTimer); talkTimer = setTimeout(() => { b.hidden = true; }, Math.max(3500, text.length * 70));
  },
  // A random line for this kind of moment (see jr-lines.js).
  line(kind, extra = '') { if (siuuuChance(kind)) return siuuu(); jr.say(`${lineFor(kind)}${extra ? ` ${extra}` : ''}`); },
  siuuu,
  context(v) { view = v; },
};

export function initJr() {
  el = $('#jr'); bot = $('#jrBot'); cvs = $('#jrCanvas'); ctx = cvs.getContext('2d'); mini = $('#jrMini'); mctx = mini.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paint();
  setInterval(() => { blink = true; paint(); setTimeout(() => { blink = false; paint(); }, 140); }, 3200);
  // React to what the user does: clicks on buttons, links, toggles and tabs, form submits, Enter.
  const react = (e) => {
    if (e.target.closest?.('#jr, #jrChat, canvas.runner-canvas')) return;
    const now = Date.now(); if (now - lastPop < 900) return; lastPop = now;
    resetIdle();
    const kind = e.type === 'keydown' ? 'enter' : e.type === 'submit' ? 'click' : kindFor(e.target);
    if (kind === 'none') return;
    // Specific moments almost always get a line; plain clicks only sometimes, so it stays funny.
    if (Math.random() < (kind === 'click' || kind === 'enter' ? 0.6 : 0.9)) jr.line(kind); else popUp();
  };
  addEventListener('click', (e) => { if (e.target.closest('button, a, [role=tab], label, select, summary, input[type=checkbox], input[type=radio]')) react(e); }, true);
  addEventListener('submit', react, true);
  addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.target.closest?.('#jrChat')) react(e); });
  bot.addEventListener('click', openChat);
  resetIdle();
  bot.addEventListener('dblclick', () => jr.say(pick(['Beep boop. Safety first!', 'I am 16 pixels of pure robot.', 'Move Line goes straight. Like me to the coffee.']), 'flip'));
  $('#jrClose').addEventListener('click', () => { $('#jrChat').hidden = true; el.hidden = false; });
  $('#jrForm').addEventListener('submit', send);
  dragChat();
  $('#celebrate')?.addEventListener('click', () => siuuu(true));
  $('#gracias')?.addEventListener('click', () => siuuu(true, 2));
  const sb = $('#jrSound');
  const showSnd = () => { sb.setAttribute('aria-pressed', String(soundOn())); sb.classList.toggle('muted', !soundOn()); };
  if (sb) { showSnd(); sb.addEventListener('click', () => { try { localStorage.setItem('cs-jr-sound', soundOn() ? 'off' : 'on'); } catch {} showSnd(); if (soundOn()) siuuu(); }); }
  setTimeout(() => jr.say('Hi! I am SMEOT JR. Click me to chat.', 'rocket'), 1200);
}

// After 2 minutes without any click, JR peeks up with an idle line or a tip for this page.
function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { const t = TIPS[view]; jr.say(t && Math.random() < 0.5 ? pick(t) : lineFor('idle')); resetIdle(); }, 120000);
}

function openChat() {
  $('#jrChat').hidden = false; el.hidden = true;
  if (!chat.length) addMsg('bot', 'Hello, I am **SMEOT JR**. Ask me a question about the course, the weeks, the app or cobot terms. I will answer clearly and explain the reason.');
  $('#jrInput').focus();
}
function addMsg(who, text) {
  const d = document.createElement('div'); d.className = `jr-msg ${who}`;
  d.innerHTML = who === 'bot' ? window.marked.parse(text) : esc(text);
  $('#jrLog').append(d); $('#jrLog').scrollTop = 1e9;
  if (who !== 'typing') chat.push({ role: who === 'me' ? 'user' : 'assistant', content: text });
  return d;
}
async function send(e) {
  e.preventDefault();
  const text = $('#jrInput').value.trim(); if (!text) return;
  $('#jrInput').value = '';
  addMsg('me', text);
  const typing = document.createElement('div'); typing.className = 'jr-msg bot typing'; typing.textContent = 'Writing an answer…'; $('#jrLog').append(typing);
  try {
    const r = await getJson('/api/helper', { method: 'POST', body: JSON.stringify({ messages: chat.slice(-12), context: view }) });
    typing.remove(); addMsg('bot', r.text);
    $('#jrModel').textContent = 'helper';
  } catch (err) {
    typing.remove(); addMsg('bot', `I cannot answer right now (${err.message}). Please try again in a minute.`);
  }
}
function dragChat() {
  const box = $('#jrChat'); const head = $('#jrDrag'); let s = null;
  head.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = box.getBoundingClientRect(); s = { x: e.clientX - r.left, y: e.clientY - r.top }; head.setPointerCapture(e.pointerId); });
  head.addEventListener('pointermove', (e) => { if (!s) return; box.style.left = `${Math.max(0, Math.min(innerWidth - 120, e.clientX - s.x))}px`; box.style.top = `${Math.max(0, Math.min(innerHeight - 60, e.clientY - s.y))}px`; box.style.right = 'auto'; box.style.bottom = 'auto'; });
  head.addEventListener('pointerup', () => { s = null; });
}
