// Games: Cobot Runner (3-lane endless runner with answer gates) and a live classroom quiz.
import { $, esc, getJson, toast } from './app.js';
import { jr, drawJr } from './jr.js';
import { lineFor } from './jr-lines.js';

let bank = [];
// Game art: 3D renders made in Blender (tools/blender_game_art.py).
// Every sprite has a drawn fallback, so the games still work if a file is missing.
const ART = {};
for (const [k, f] of Object.entries({ bg: 'workshop_bg.jpg', crate: 'crate.png', bolt: 'bolt.png', hero: 'cobot_hero.png', think: 'cobot_think.png', cheer: 'cobot_cheer.png' })) {
  const im = new Image(); im.onload = () => { ART[k] = im; }; im.src = `/img/game/${f}`;
}
const has = (k) => ART[k]?.complete && ART[k].naturalWidth > 0;
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export async function initGames() {
  bank = await getJson('/api/games/questions').catch(() => []);
  $('#gamesPick').addEventListener('click', (e) => {
    const c = e.target.closest('[data-game]'); if (!c) return;
    if (!bank.length) { toast('No questions yet. Make a quiz in the Studio first.', true); return; }
    if (c.dataset.game === 'runner') startRunner(); else playQuiz(bank);
  });
}
function stage(html) { const s = $('#gameStage'); s.hidden = false; $('#gamesPick').hidden = true; s.innerHTML = html; s.scrollIntoView({ behavior: 'smooth', block: 'start' }); return s; }
function closeStage() { stopRunner?.(); $('#gameStage').hidden = true; $('#gamesPick').hidden = false; }

// ================= COBOT RUNNER =================
let stopRunner = null;
function startRunner() {
  const s = stage(`<div class="game-bar"><span class="kq-score" id="rScore">Score 0</span><span class="kq-score" id="rLives">♥♥♥</span><span class="muted small" style="color:#9fb0c8">← → switch lane · ↑ / space jump · swipe on touch</span><button class="btn btn-ghost" id="rQuit">Stop</button></div>
    <div class="runner-wrap"><canvas class="runner-canvas" id="rc" width="960" height="540"></canvas><div class="runner-q" id="rq"></div><div class="runner-over" id="rOver"><div><img class="over-bot" src="/img/game/cobot_hero.png" alt=""><h2>Cobot Runner</h2><p>Run through the gate with the right answer. Jump over boxes. Grab bolts for points.</p><button class="btn btn-primary btn-lg" id="rStart">Start</button></div></div></div>`);
  const cv = $('#rc', s); const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true;
  const W = 960, H = 540, HY = 150, CX = W / 2;
  const qs = shuffle(bank.filter((q) => q.type === 'mc' && q.options.length >= 3));
  let g, raf, last;

  const reset = () => { g = { lane: 1, laneX: 1, jump: 0, vy: 0, speed: 9, dist: 0, score: 0, lives: 3, objs: [], qi: 0, q: null, gateAt: 0, run: true, t: 0, flash: 0, right: 0 }; nextQuestion(); };
  function nextQuestion() {
    const q = qs[g.qi++ % qs.length];
    const wrong = shuffle(q.options.map((o, i) => i).filter((i) => i !== q.answer)).slice(0, 2);
    const lanes = shuffle([q.answer, ...wrong]);
    g.q = { ...q, lanes, correctLane: lanes.indexOf(q.answer) };
    $('#rq').innerHTML = `${esc(q.q)}<div class="lanes">${lanes.map((i) => `<span>${esc(q.options[i])}</span>`).join('')}</div>`;
    g.objs.push({ kind: 'gate', z: 95 });
    for (let z = 30; z < 85; z += 14 + Math.random() * 10) g.objs.push(Math.random() < 0.45 ? { kind: 'box', z, lane: Math.floor(Math.random() * 3) } : { kind: 'bolt', z, lane: Math.floor(Math.random() * 3) });
  }
  const proj = (z) => 1 / (1 + z / 9);
  const laneX = (lane, p) => CX + (lane - 1) * 260 * p;
  const yAt = (p) => HY + (H - HY) * p;

  function drawWorld() {
    // sky + far wall with SMEOT stripe
    if (has('bg')) {
      // Blender workshop wall with cobots on tables, scrolling slowly (parallax)
      const bh = HY + 30, bw = ART.bg.naturalWidth * (bh / ART.bg.naturalHeight), off = -((g.dist * 6) % bw);
      for (let x = off; x < W; x += bw) ctx.drawImage(ART.bg, x, HY - bh + 8, bw, bh);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, HY); sky.addColorStop(0, '#0e2240'); sky.addColorStop(1, '#2a5d8a');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HY);
      ctx.fillStyle = '#0093d0'; ctx.fillRect(0, HY - 18, W, 6);
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#1b2a4a' : '#22365c'; ctx.fillRect(i * 80, HY - 60 + (i % 3) * 8, 60, 42 - (i % 3) * 8); }
    }
    // floor (perforated aluminium)
    ctx.fillStyle = '#8f99a6'; ctx.fillRect(0, HY, W, H - HY);
    ctx.fillStyle = '#7b8592';
    for (let z = (g.dist % 3); z < 80; z += 3) { const p = proj(z); const y = yAt(p); ctx.fillRect(0, y, W, Math.max(1, 3 * p)); }
    // road
    ctx.fillStyle = '#5c6774';
    ctx.beginPath(); ctx.moveTo(laneX(-0.5, proj(90)), yAt(proj(90))); ctx.lineTo(laneX(2.5, proj(90)), yAt(proj(90))); ctx.lineTo(laneX(2.5, 1.1), H); ctx.lineTo(laneX(-0.5, 1.1), H); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    for (const l of [0.5, 1.5]) for (let z = (-g.dist % 6) + 6; z < 90; z += 6) {
      const p1 = proj(z), p2 = proj(z + 2.5);
      ctx.beginPath(); ctx.moveTo(laneX(l, p1), yAt(p1)); ctx.lineTo(laneX(l, p2), yAt(p2)); ctx.stroke();
    }
  }
  function drawObj(o) {
    const p = proj(o.z); const y = yAt(p);
    if (o.kind === 'gate') {
      const cols = ['#c0392b', '#0077b0', '#23845a'];
      for (let l = 0; l < 3; l++) {
        const x = laneX(l, p), w = 230 * p, h = 170 * p;
        ctx.fillStyle = cols[l]; ctx.globalAlpha = 0.8; ctx.fillRect(x - w / 2, y - h, w, h * 0.22); ctx.globalAlpha = 1;
        ctx.fillRect(x - w / 2, y - h, 10 * p, h); ctx.fillRect(x + w / 2 - 10 * p, y - h, 10 * p, h);
        if (p > 0.18) { ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(26 * p)}px Atkinson Hyperlegible, Arial`; ctx.textAlign = 'center'; ctx.fillText(['A', 'B', 'C'][l], x, y - h + h * 0.17); }
      }
    } else if (o.kind === 'box') {
      const x = laneX(o.lane, p), s = 90 * p;
      if (has('crate')) { ctx.drawImage(ART.crate, x - s * 0.62, y - s * 1.18, s * 1.24, s * 1.24); return; }
      ctx.fillStyle = '#c8935a'; ctx.fillRect(x - s / 2, y - s, s, s);
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = Math.max(1, 4 * p); ctx.strokeRect(x - s / 2, y - s, s, s);
      ctx.beginPath(); ctx.moveTo(x - s / 2, y - s); ctx.lineTo(x + s / 2, y); ctx.stroke();
    } else if (o.kind === 'bolt') {
      const x = laneX(o.lane, p), r = 20 * p, bob = Math.sin(g.t / 8 + o.z) * 8 * p;
      if (has('bolt')) {
        ctx.save(); ctx.translate(x, y - 60 * p + bob); ctx.scale(Math.cos(g.t / 10 + o.z), 1);
        ctx.drawImage(ART.bolt, -r * 1.8, -r * 1.8, r * 3.6, r * 3.6); ctx.restore(); return;
      }
      ctx.fillStyle = '#ffd23f'; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i + g.t / 20; ctx.lineTo(x + Math.cos(a) * r, y - 60 * p + bob + Math.sin(a) * r); }
      ctx.fill(); ctx.fillStyle = '#16223b'; ctx.beginPath(); ctx.arc(x, y - 60 * p + bob, r * 0.4, 0, 7); ctx.fill();
    }
  }
  function step(now) {
    const dt = Math.min(2, (now - (last || now)) / 16.7); last = now; g.t += dt;
    if (g.run) {
      g.dist += g.speed * 0.02 * dt; g.speed = Math.min(20, g.speed + 0.002 * dt);
      g.laneX += (g.lane - g.laneX) * Math.min(1, 0.3 * dt);
      if (g.jump > 0 || g.vy > 0) { g.jump += g.vy * dt; g.vy -= 1.1 * dt; if (g.jump <= 0) { g.jump = 0; g.vy = 0; } }
      for (const o of g.objs) o.z -= g.speed * 0.06 * dt;
      for (const o of g.objs) {
        if (o.hit || o.z > 1.2 || o.z < -2) continue;
        const sameLane = Math.round(g.laneX) === o.lane;
        if (o.kind === 'gate') {
          o.hit = true;
          if (Math.round(g.laneX) === g.q.correctLane) { g.score += 500; g.right++; g.flash = 40; jr.line('right', '+500'); }
          else { g.lives--; g.flash = -40; jr.say(`${lineFor('wrong')} Right answer: ${g.q.options[g.q.answer]}`); }
          if (g.lives <= 0) { gameOver(); break; }
          setTimeout(() => g.run && nextQuestion(), 300);
        } else if (o.kind === 'box' && sameLane && g.jump < 30) { o.hit = true; g.lives--; g.flash = -20; if (g.lives <= 0) { gameOver(); break; } }
        else if (o.kind === 'bolt' && sameLane) { o.hit = true; g.score += 50; }
      }
      g.objs = g.objs.filter((o) => o.z > -3 && !(o.hit && o.kind !== 'gate'));
      g.score += Math.round(dt);
    }
    drawWorld();
    [...g.objs].sort((a, b) => b.z - a.z).forEach(drawObj);
    // player
    const px = laneX(g.laneX, 1) - 48, py = H - 110 - g.jump * 3;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px + 48, H - 14, 40 - g.jump / 3, 10, 0, 0, 7); ctx.fill();
    drawJr(ctx, px, py + Math.sin(g.t / 3) * 3, 96, { wave: g.flash > 0 ? 1 : 0, blink: g.flash < 0, lamp: true });
    if (g.flash && has(g.flash > 0 ? 'cheer' : 'think')) { const im = ART[g.flash > 0 ? 'cheer' : 'think'], k = Math.min(1, Math.abs(g.flash) / 6); ctx.globalAlpha = k; ctx.drawImage(im, W - 190, H - 230 + (1 - k) * 40, 175, 200); ctx.globalAlpha = 1; }
    if (g.flash) { ctx.fillStyle = g.flash > 0 ? 'rgba(46,158,106,.18)' : 'rgba(192,57,43,.22)'; ctx.fillRect(0, 0, W, H); g.flash += g.flash > 0 ? -1 : 1; }
    $('#rScore').textContent = `Score ${g.score}`; $('#rLives').textContent = '♥'.repeat(Math.max(0, g.lives)) + '♡'.repeat(3 - Math.max(0, g.lives));
    raf = requestAnimationFrame(step);
  }
  function gameOver() {
    g.run = false;
    let best = 0; try { best = Math.max(Number(localStorage.getItem('cs-runner-best') || 0), g.score); localStorage.setItem('cs-runner-best', best); } catch { /* ignore */ }
    $('#rOver').hidden = false;
    $('#rOver').innerHTML = `<div><h2>Game over</h2><p>Score <b>${g.score}</b> · ${g.right} right answer(s) · best ${best}</p><button class="btn btn-primary btn-lg" id="rStart">Run again</button></div>`;
    $('#rStart').onclick = begin;
  }
  function begin() { reset(); $('#rOver').hidden = true; last = 0; }
  const key = (e) => {
    if (!g?.run) return;
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) { g.lane = Math.max(0, g.lane - 1); e.preventDefault(); }
    if (['ArrowRight', 'd', 'D'].includes(e.key)) { g.lane = Math.min(2, g.lane + 1); e.preventDefault(); }
    if (['ArrowUp', ' ', 'w', 'W'].includes(e.key) && g.jump === 0) { g.vy = 14; g.jump = 0.1; e.preventDefault(); }
  };
  let tx = null;
  cv.addEventListener('pointerdown', (e) => { tx = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', (e) => {
    if (!tx || !g?.run) return; const dx = e.clientX - tx.x, dy = e.clientY - tx.y; tx = null;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 25) g.lane = Math.max(0, Math.min(2, g.lane + Math.sign(dx)));
    else if (dy < -25 && g.jump === 0) { g.vy = 14; g.jump = 0.1; }
  });
  addEventListener('keydown', key);
  reset(); g.run = false; $('#rq').innerHTML = '';
  $('#rStart').onclick = begin;
  raf = requestAnimationFrame(step);
  stopRunner = () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); stopRunner = null; };
  $('#rQuit').onclick = closeStage;
}

// ================= LIVE QUIZ =================
export function playQuiz(questions) {
  const qs = shuffle(questions.filter((q) => q.type === 'mc' || q.type === 'truefalse')).slice(0, 12).map((q) => (q.type === 'truefalse' ? { ...q, options: ['True', 'False'], answer: q.answer ? 0 : 1 } : q));
  if (!qs.length) { toast('No multiple choice questions found.', true); return; }
  const LIMIT = 20; const SHAPES = ['▲', '◆', '●', '■'];
  let i = 0, score = 0, right = 0, timer, t0;
  const s = stage('<div class="game-bar"><span class="kq-score" id="kScore">0 points</span><span class="muted small" style="color:#9fb0c8">Live quiz · show this on the beamer</span><button class="btn btn-ghost" id="kQuit">Stop</button></div><div class="kq" id="kq"></div>');
  $('#kQuit', s).onclick = () => { clearInterval(timer); closeStage(); };
  function show() {
    const q = qs[i]; t0 = performance.now();
    $('#kq').innerHTML = `<div class="kq-top"><span class="kq-score">Question ${i + 1} / ${qs.length}</span><div class="kq-timer" id="kT">${LIMIT}</div></div><div class="kq-qrow"><img class="kq-bot" id="kBot" src="/img/game/cobot_think.png" alt=""><div class="kq-q">${esc(q.q)}</div></div><div class="kq-opts">${q.options.map((o, j) => `<button data-a="${j}"><span class="shape">${SHAPES[j]}</span>${esc(o)}</button>`).join('')}</div><div id="kEx"></div>`;
    $('#kq').querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => answer(Number(b.dataset.a)); });
    clearInterval(timer);
    timer = setInterval(() => {
      const left = Math.max(0, LIMIT - (performance.now() - t0) / 1000);
      const T = $('#kT'); if (!T) return;
      T.textContent = Math.ceil(left); T.style.setProperty('--p', `${(left / LIMIT) * 100}%`);
      if (left <= 0) answer(-1);
    }, 100);
  }
  function answer(a) {
    clearInterval(timer);
    const q = qs[i]; const ok = a === q.answer;
    const secs = (performance.now() - t0) / 1000;
    if (ok) { const pts = Math.round(1000 * (1 - secs / LIMIT / 2)); score += pts; right++; jr.line('right', `+${pts}`); } else jr.say(a < 0 ? `Time is up! ${lineFor('wrong')}` : lineFor('wrong'));
    $('#kScore').textContent = `${score} points`;
    const bot = $('#kBot'); if (bot) { bot.src = ok ? '/img/game/cobot_cheer.png' : '/img/game/cobot_think.png'; bot.classList.toggle('happy', ok); bot.classList.toggle('sad', !ok); }
    $('#kq').querySelectorAll('[data-a]').forEach((b) => { const j = Number(b.dataset.a); b.disabled = true; b.classList.add(j === q.answer ? 'right' : 'dim'); });
    const why = q.why_wrong?.[a];
    $('#kEx').innerHTML = `<div class="kq-explain"><b>${ok ? 'Correct.' : a < 0 ? 'Time is up.' : 'Not quite.'}</b> ${esc(why || '')} ${esc(q.explain || '')}${q.source ? ` <small style="opacity:.6">(${esc(q.source)})</small>` : ''}</div><p style="text-align:right;margin-top:12px"><button class="btn btn-primary btn-lg" id="kNext">${i + 1 < qs.length ? 'Next question' : 'See the result'}</button></p>`;
    $('#kNext').onclick = () => { i++; if (i < qs.length) show(); else end(); };
  }
  function end() {
    $('#kq').innerHTML = `<div class="podium"><div class="podium-bots"><img src="/img/game/cobot_cheer.png" alt=""><img src="/img/game/cobot_hero.png" alt=""><img src="/img/game/cobot_cheer.png" alt=""></div><h2>${right} / ${qs.length} right</h2><p class="kq-score">${score} points</p><p>${right / qs.length >= 0.8 ? 'Exam ready!' : right / qs.length >= 0.55 ? 'Good. Practise the red ones again.' : 'Keep going. Check the weeks again.'}</p><button class="btn btn-primary btn-lg" id="kAgain">Play again</button></div>`;
    $('#kAgain').onclick = () => playQuiz(questions);
    jr.say(`${right} out of ${qs.length}! ${lineFor(right / qs.length >= 0.8 ? 'win' : 'over')}`);
  }
  show();
}
