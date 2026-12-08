// Digital notebook: turns a material into one interactive HTML file a student can open on any laptop or tablet.
// No internet needed. Ticks, notes and answers are saved in the browser (localStorage) of that device.
// Features: three themes, progress bar, tick-off steps, a notes box under every section, reveal-answer
// cards for the quiz, a "print / save as PDF" button. The teacher part (after ---DOCENT---) is left out.
import { marked } from 'marked';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function slidesToMd(doc) {
  const s = doc.slides || [];
  return `# ${doc.title || 'Slides'}\n\n${s.map((x) => `## ${x.title || ''}\n\n${(x.bullets || x.points || []).map((b) => `- ${b}`).join('\n')}\n${x.notes ? `\n> [!TIP] ${x.notes}\n` : ''}`).join('\n')}`;
}
function quizToHtml(doc) {
  return (doc.questions || []).map((q, i) => {
    const opts = q.type === 'truefalse' ? ['True', 'False'] : q.options || [];
    const right = q.type === 'truefalse' ? (q.answer ? 0 : 1) : q.answer;
    return `<section class="nb-sec"><h2>Question ${i + 1}</h2><p class="q">${esc(q.q)}</p><div class="opts" data-right="${right}">${opts.map((o, j) => `<button type="button" data-o="${j}">${esc(o)}</button>`).join('')}</div>${q.explain ? `<p class="explain" hidden>${esc(q.explain)}</p>` : ''}</section>`;
  }).join('');
}

export function toNotebook({ doc, week, title, material }) {
  let body;
  let name = title;
  if (doc && typeof doc === 'object' && Array.isArray(doc.questions)) { body = quizToHtml(doc); name ||= doc.title || 'Quiz'; } else {
    let md = typeof doc === 'string' ? doc : slidesToMd(doc || {});
    md = md.split('---DOCENT---')[0];
    name ||= (md.match(/^#\s+(.+)$/m) || [])[1] || 'Lesson';
    md = md.split('\n').map((l) => {
      const t = l.match(/^>\s*\[!TIP\]\s*(.*)/i); if (t) return `<div class="box tip"><b>Tip</b> ${esc(t[1])}</div>`;
      const s = l.match(/^>\s*\[!SAFETY\]\s*(.*)/i); if (s) return `<div class="box safety"><b>Safety</b> ${esc(s[1])}</div>`;
      return l;
    }).join('\n').replace(/\[(IMAGE|REVIEW)[^\]]*\]/g, '');
    const html = marked.parse(md.replace(/^#\s+.+$/m, ''));
    // Each h2 starts a section with its own notes box.
    body = html.split(/(?=<h2)/).map((part, i) => `<section class="nb-sec">${part.replace(/<li>(?!<input)/g, '<li><label><input type="checkbox" class="tick"> <span>').replace(/<\/li>/g, '</span></label></li>')}<label class="notes"><span>My notes</span><textarea rows="3" data-k="n${i}" placeholder="Write here. It is saved on this device."></textarea></label></section>`).join('');
  }
  const key = `nb-W${week}-${material}-${String(name).slice(0, 40)}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} · notebook</title>
<style>
:root{--bg:#f5f7fa;--paper:#fff;--ink:#1b2a4a;--ink2:#4a5a78;--acc:#0093d0;--line:#dfe5ee;--tip:#eae7e6;--safe:#c0392b;--ok:#2e9e6a}
[data-theme=dark]{--bg:#0e1626;--paper:#16213a;--ink:#eef3fa;--ink2:#a9b6cc;--acc:#3db6ec;--line:#2a3856;--tip:#2a3346}
[data-theme=blueprint]{--bg:#0b3a66;--paper:#0f4a80;--ink:#f4fbff;--ink2:#c9e6fb;--acc:#ffd23f;--line:rgba(255,255,255,.25);--tip:rgba(255,255,255,.12)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 Arial,Helvetica,sans-serif;transition:background .4s,color .4s}
[data-theme=blueprint] body,[data-theme=blueprint]{background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:24px 24px}
header{position:sticky;top:0;z-index:2;background:var(--paper);border-bottom:1px solid var(--line);padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
header h1{font-size:1.05rem;margin:0;flex:1;min-width:180px}header small{color:var(--ink2);display:block;font-weight:400}
.bar{position:absolute;left:0;bottom:-1px;height:4px;background:var(--acc);width:0;transition:width .5s}
button,select{font:inherit;border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:8px;padding:6px 10px;cursor:pointer}
main{max-width:760px;margin:0 auto;padding:20px 16px 80px}
.nb-sec{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin:16px 0;opacity:0;transform:translateY(14px);transition:opacity .5s,transform .5s}
.nb-sec.in{opacity:1;transform:none}
h2{font-size:1.25rem;margin:.2em 0 .6em;color:var(--ink)}h3{font-size:1.05rem}
ul,ol{padding-left:0;list-style:none}li label{display:flex;gap:10px;align-items:flex-start;padding:4px 0;cursor:pointer}
input.tick{width:20px;height:20px;margin-top:3px;accent-color:var(--ok);flex:none}input.tick:checked+span{color:var(--ink2);text-decoration:line-through}
table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid var(--line);padding:6px 8px;text-align:left}th{background:var(--ink);color:var(--paper)}
.box{border-radius:10px;padding:10px 14px;margin:12px 0}.tip{background:var(--tip)}.safety{border:2px solid var(--safe);background:rgba(192,57,43,.08)}.safety b{color:var(--safe)}
.notes{display:block;margin-top:14px}.notes span{font-size:.85rem;color:var(--ink2);font-weight:700}
textarea{width:100%;border:1px dashed var(--line);border-radius:8px;background:transparent;color:var(--ink);font:inherit;padding:8px;resize:vertical}
.q{font-weight:700}.opts{display:grid;gap:8px}.opts button{text-align:left;padding:10px 12px}
.opts button.right{background:var(--ok);color:#fff;border-color:var(--ok)}.opts button.wrong{background:var(--safe);color:#fff;border-color:var(--safe);animation:shake .3s}
.done{text-align:center;padding:30px 0;color:var(--ink2)}
@keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
@media (prefers-reduced-motion:reduce){.nb-sec{opacity:1;transform:none;transition:none}}
@media print{header{position:static}header button,header select{display:none}.nb-sec{opacity:1;transform:none;break-inside:avoid}}
</style></head><body>
<header><h1>${esc(name)}<small>Week ${esc(week)} · SMEOT cobot course · digital notebook</small></h1>
<select id="theme" aria-label="Theme"><option value="light">Light</option><option value="dark">Dark</option><option value="blueprint">Blueprint</option></select>
<button id="print" type="button">Print / PDF</button><button id="reset" type="button">Clear my work</button><div class="bar" id="bar"></div></header>
<main>${body}<p class="done" id="done">Tick every step to finish this notebook.</p></main>
<script>
(function(){var K=${JSON.stringify(key)};var st={};try{st=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
function save(){try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}}
var root=document.documentElement,sel=document.getElementById('theme');root.dataset.theme=st.theme||'light';sel.value=root.dataset.theme;
sel.onchange=function(){root.dataset.theme=st.theme=sel.value;save()};
document.getElementById('print').onclick=function(){window.print()};
document.getElementById('reset').onclick=function(){if(confirm('Clear all ticks, notes and answers on this device?')){st={theme:st.theme};save();location.reload()}};
var ticks=[].slice.call(document.querySelectorAll('input.tick'));st.t=st.t||{};st.n=st.n||{};st.a=st.a||{};
function prog(){var total=ticks.length+document.querySelectorAll('.opts').length,d=ticks.filter(function(t){return t.checked}).length+Object.keys(st.a).length;var p=total?d/total:0;document.getElementById('bar').style.width=(p*100)+'%';document.getElementById('done').textContent=p>=1?'Finished. Show this to your teacher.':'Done: '+Math.round(p*100)+'%'}
ticks.forEach(function(t,i){t.checked=!!st.t[i];t.onchange=function(){st.t[i]=t.checked;save();prog()}});
[].slice.call(document.querySelectorAll('textarea[data-k]')).forEach(function(a){a.value=st.n[a.dataset.k]||'';a.oninput=function(){st.n[a.dataset.k]=a.value;save()}});
[].slice.call(document.querySelectorAll('.opts')).forEach(function(o,qi){var r=+o.dataset.right;function mark(j){[].forEach.call(o.children,function(b,k){b.disabled=true;if(k===r)b.classList.add('right');else if(k===j)b.classList.add('wrong')});var ex=o.parentNode.querySelector('.explain');if(ex)ex.hidden=false}
if(st.a[qi]!=null)mark(st.a[qi]);o.onclick=function(e){var b=e.target.closest('button');if(!b||b.disabled)return;st.a[qi]=+b.dataset.o;save();mark(+b.dataset.o);prog()}});
var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08}):null;
[].forEach.call(document.querySelectorAll('.nb-sec'),function(s){io?io.observe(s):s.classList.add('in')});prog()})();
</script></body></html>`;
}
